// All server logic. Storage is passed in, so the same code runs on Netlify and locally.
// store: get(key) -> object|null, set(key, object), getFile(key) -> {data, type}|null,
//        setFile(key, data, type), delete(key), list(prefix) -> keys[]
import crypto from "node:crypto";
import "../../public/js/data.js"; // sample catalogue, used until the first save

const SESSION_MS = 8 * 60 * 60 * 1000;
const ORDER_STATUS = ["new", "confirmed", "dispatched", "delivered", "cancelled"];
const QUOTE_STATUS = ["new", "replied", "closed"];
const DEFAULT_SETTINGS = { phone: "", whatsapp: "", email: "", address: "", hours: "", gstin: "", freeDeliveryAbove: 1999, deliveryFee: 79 };

class Fail extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

const text = (v, max, label, required = false) => {
  const s = String(v ?? "").trim();
  if (required && !s) throw new Fail(400, `${label} is required`);
  if (s.length > max) throw new Fail(400, `${label} is too long`);
  return s;
};
const whole = (v, label, min, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Fail(400, `${label} must be a whole number from ${min} to ${max}`);
  return n;
};
const phone = (v) => {
  const s = text(v, 10, "Mobile number", true);
  if (!/^[6-9]\d{9}$/.test(s)) throw new Fail(400, "Enter a 10 digit mobile number");
  return s;
};

async function body(req, max = 20000) {
  const raw = await req.text();
  if (raw.length > max) throw new Fail(413, "That is too large");
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object") return data;
  } catch { /* reported below */ }
  throw new Fail(400, "Invalid request");
}

/* ---------- sign in ---------- */
const adminPassword = () => {
  const p = process.env.ADMIN_PASSWORD || "";
  if (p.length < 10) throw new Fail(503, "Admin is not set up. Set ADMIN_PASSWORD (at least 10 characters).");
  return p;
};
const sha = (s) => crypto.createHash("sha256").update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const scrypt = (password, salt) => crypto.scryptSync(password, salt, 32).toString("base64url");

// A password changed on the admin page is stored (scrambled) and replaces ADMIN_PASSWORD.
// Giving ADMIN_PASSWORD a new value cancels it, which is the way back in if it is forgotten.
async function account(store) {
  const env = adminPassword();
  const saved = await store.get("auth");
  const changed = saved && same(saved.reset, scrypt(env, saved.salt)) ? saved : null;
  return {
    matches: (p) => (changed ? same(scrypt(p, changed.salt), changed.hash) : same(p, env)),
    sign: (value) => crypto.createHmac("sha256", sha(`session|${env}|${changed?.hash || ""}`)).update(value).digest("base64url")
  };
}

async function requireAdmin(req, store) {
  const { sign } = await account(store);
  const [expires, signature] = (req.headers.get("authorization") || "").replace(/^Bearer /, "").split(".");
  if (!expires || !signature || !same(signature, sign(expires)) || Number(expires) < Date.now())
    throw new Fail(401, "Please sign in again");
}

async function checkPassword(user, password) {
  if (user.matches(String(password ?? ""))) return;
  await new Promise((r) => setTimeout(r, 800)); // slows down guessing
  throw new Fail(401, "Wrong password");
}

async function login(req, store) {
  const { password } = await body(req, 1000);
  const user = await account(store);
  await checkPassword(user, password);
  const expires = String(Date.now() + SESSION_MS);
  return json({ token: `${expires}.${user.sign(expires)}` });
}

async function changePassword(req, store) {
  const d = await body(req, 1000);
  await checkPassword(await account(store), d.current);
  const next = String(d.password ?? "");
  if (next.length < 10 || next.length > 200) throw new Fail(400, "New password must be 10 to 200 characters");
  if (next === d.current) throw new Fail(400, "Choose a password different from the current one");
  const salt = crypto.randomBytes(16).toString("base64url");
  await store.set("auth", { salt, hash: scrypt(next, salt), reset: scrypt(adminPassword(), salt) });
  return json({ ok: true });
}

/* ---------- data ---------- */
const products = async (store) => (await store.get("products")) || globalThis.PRODUCTS;
const settings = async (store) => ({ ...DEFAULT_SETTINGS, ...(await store.get("settings")) });
const records = async (store, prefix) => {
  const keys = await store.list(prefix);
  const all = await Promise.all(keys.map((k) => store.get(k)));
  return all.filter(Boolean).sort((a, b) => b.created.localeCompare(a.created));
};
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`.toUpperCase();

function cleanProduct(d, id) {
  const cat = text(d.cat, 40, "Category", true);
  const category = globalThis.CATEGORIES.find((c) => c.id === cat);
  if (!category) throw new Fail(400, "Unknown category");
  const mrp = whole(d.mrp, "MRP", 1, 10000000);
  const price = whole(d.price, "Selling price", 1, 10000000);
  if (price > mrp) throw new Fail(400, "Selling price cannot be above MRP");
  const image = text(d.image, 200, "Picture");
  if (image && !/^(images\/[\w\-/]+\.(svg|jpe?g|png|webp)|\/api\/images\/[\w-]+)$/.test(image)) throw new Fail(400, "Invalid picture");
  const specs = {};
  Object.entries(d.specs || {}).slice(0, 20).forEach(([k, v]) => {
    const key = text(k, 60, "Specification name");
    if (key && !["__proto__", "constructor", "prototype"].includes(key)) specs[key] = text(v, 200, "Specification value");
  });
  return {
    id, cat, mrp, price, specs,
    name: text(d.name, 150, "Name", true),
    art: category.art,
    image: image || `images/${category.art === "cable" ? "cable" : category.art}.svg`,
    stock: !!d.stock, featured: !!d.featured, industrial: !!d.industrial
  };
}

async function createOrder(req, store) {
  const d = await body(req);
  const [list, config] = await Promise.all([products(store), settings(store)]);
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 100) throw new Fail(400, "Your cart is empty");
  // Prices always come from the catalogue, never from the browser.
  const items = d.items.map((line) => {
    const p = list.find((x) => x.id === line?.id);
    if (!p || !p.stock) throw new Fail(409, "An item in your cart is no longer available. Please refresh and check your cart.");
    return { id: p.id, name: p.name, price: p.price, qty: whole(line.qty, "Quantity", 1, 999) };
  });
  const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
  const delivery = subtotal >= config.freeDeliveryAbove ? 0 : config.deliveryFee;
  const pin = text(d.pin, 6, "PIN code", true);
  if (!/^[1-9]\d{5}$/.test(pin)) throw new Fail(400, "Enter a 6 digit PIN code");
  const order = {
    id: newId("SE"), created: new Date().toISOString(), status: "new", items, subtotal, delivery, total: subtotal + delivery,
    name: text(d.name, 80, "Name", true), phone: phone(d.phone), address: text(d.address, 300, "Address", true),
    city: text(d.city, 80, "City", true), pin, notes: text(d.notes, 500, "Notes"),
    pay: d.pay === "UPI after confirmation" ? d.pay : "Cash on delivery"
  };
  await store.set("order/" + order.id, order);
  return json({ id: order.id, items, delivery, total: order.total }, 201);
}

async function createQuote(req, store) {
  const d = await body(req);
  const quote = {
    id: newId("Q"), created: new Date().toISOString(), status: "new",
    name: text(d.name, 80, "Name", true), phone: phone(d.phone),
    company: text(d.company, 120, "Company"), list: text(d.list, 4000, "Material list", true)
  };
  await store.set("quote/" + quote.id, quote);
  return json({ id: quote.id }, 201);
}

/* ---------- product pictures ---------- */
const TYPES = [
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/png", (b) => b.subarray(0, 4).toString("hex") === "89504e47"],
  ["image/webp", (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP"]
];
async function uploadImage(req, store) {
  const { data } = await body(req, 1500000);
  const bytes = Buffer.from(String(data || "").replace(/^data:[^,]*,/, ""), "base64");
  const match = TYPES.find(([, test]) => bytes.length > 12 && test(bytes));
  if (!match) throw new Fail(400, "Use a JPG, PNG or WebP picture");
  const id = newId("IMG");
  await store.setFile("image/" + id, bytes, match[0]);
  return json({ url: "/api/images/" + id }, 201);
}

/* ---------- routes ---------- */
async function admin(req, store, path) {
  await requireAdmin(req, store);
  const [resource, id] = path;
  const method = req.method;

  if (method === "GET" && resource === "data") {
    const [list, config, orders, quotes] = await Promise.all([products(store), settings(store), records(store, "order/"), records(store, "quote/")]);
    return json({ products: list, settings: config, orders, quotes, categories: globalThis.CATEGORIES });
  }
  if (resource === "images" && method === "POST") return uploadImage(req, store);

  if (resource === "products") {
    const list = await products(store);
    const index = list.findIndex((p) => p.id === id);
    if (method === "POST" && !id) {
      const product = cleanProduct(await body(req), newId("P").toLowerCase());
      await store.set("products", [product, ...list]);
      return json(product, 201);
    }
    if (index < 0) throw new Fail(404, "Product not found");
    if (method === "PUT") {
      const product = cleanProduct(await body(req), id);
      await store.set("products", list.map((p, i) => (i === index ? product : p)));
      return json(product);
    }
    if (method === "DELETE") {
      await store.set("products", list.filter((p) => p.id !== id));
      return json({ ok: true });
    }
  }

  if ((resource === "orders" || resource === "quotes") && method === "PATCH" && /^[\w-]+$/.test(id || "")) {
    const key = (resource === "orders" ? "order/" : "quote/") + id;
    const record = await store.get(key);
    if (!record) throw new Fail(404, "Not found");
    const { status } = await body(req, 1000);
    if (!(resource === "orders" ? ORDER_STATUS : QUOTE_STATUS).includes(status)) throw new Fail(400, "Unknown status");
    await store.set(key, { ...record, status });
    return json({ ok: true });
  }

  if (resource === "settings" && method === "PUT") {
    const d = await body(req);
    const whatsapp = text(d.whatsapp, 15, "WhatsApp number");
    if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) throw new Fail(400, "WhatsApp number must be digits only, with country code");
    const next = {
      whatsapp,
      phone: text(d.phone, 20, "Phone"), email: text(d.email, 100, "Email"), address: text(d.address, 300, "Address"),
      hours: text(d.hours, 100, "Hours"), gstin: text(d.gstin, 20, "GSTIN"),
      freeDeliveryAbove: whole(d.freeDeliveryAbove, "Free delivery above", 0, 10000000),
      deliveryFee: whole(d.deliveryFee, "Delivery fee", 0, 100000)
    };
    await store.set("settings", next);
    return json(next);
  }
  throw new Fail(404, "Not found");
}

async function handle(req, store) {
  try {
    const path = new URL(req.url).pathname.split("/").filter(Boolean);
    if (path.join("/") === "auth/login" && req.method === "POST") return await login(req, store);
    if (path.join("/") === "auth/password" && req.method === "POST") return await changePassword(req, store);
    if (path[0] !== "api") throw new Fail(404, "Not found");
    const [, resource, id] = path;
    if (resource === "admin") return await admin(req, store, path.slice(2));
    if (resource === "catalog" && req.method === "GET") return json({ products: await products(store), settings: await settings(store) });
    if (resource === "orders" && req.method === "POST") return await createOrder(req, store);
    if (resource === "quotes" && req.method === "POST") return await createQuote(req, store);
    if (resource === "images" && req.method === "GET" && /^IMG-[\w]+$/.test(id || "")) {
      const file = await store.getFile("image/" + id);
      if (file) return new Response(file.data, { headers: { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
    }
    throw new Fail(404, "Not found");
  } catch (error) {
    if (error instanceof Fail) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

export { handle };
