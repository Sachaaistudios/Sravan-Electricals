// Local server: the site plus the same API that runs on Netlify.
// Data is kept in .data/ on this computer only.
const http = require("http");
const fs = require("fs");
const path = require("path");
const logic = import("../netlify/lib/handler.mjs");

const root = path.resolve(__dirname, "..", "public");
const data = path.resolve(__dirname, "..", ".data");
const port = process.env.PORT || 5173;
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp" };

const file = (key) => path.join(data, encodeURIComponent(key));
const read = (name) => { try { return fs.readFileSync(name); } catch { return null; } };
const write = (name, value) => { fs.mkdirSync(data, { recursive: true }); fs.writeFileSync(name, value); };
const store = {
  get: async (key) => { const raw = read(file(key)); return raw && JSON.parse(raw); },
  set: async (key, value) => write(file(key), JSON.stringify(value)),
  getFile: async (key) => { const raw = read(file(key)); return raw && { data: raw, type: String(read(file(key) + ".type")) }; },
  setFile: async (key, value, type) => { write(file(key), value); write(file(key) + ".type", type); },
  delete: async (key) => fs.rmSync(file(key), { force: true }),
  list: async (prefix) => (fs.existsSync(data) ? fs.readdirSync(data).map(decodeURIComponent).filter((k) => k.startsWith(prefix)) : [])
};

async function api(req, res) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2e6) { res.writeHead(413); return res.end(); }
    chunks.push(chunk);
  }
  const request = new Request(`http://localhost:${port}${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks)
  });
  const response = await (await logic).handle(request, store);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

http.createServer((req, res) => {
  if (/^\/(api|auth)\//.test(req.url)) return api(req, res).catch((e) => { console.error(e); res.writeHead(500); res.end(); });
  let rel;
  try { rel = decodeURIComponent(req.url.split("?")[0]); } catch { rel = "/"; }
  if (rel === "/admin") { res.writeHead(301, { Location: "/admin/" }); return res.end(); }
  const target = path.join(root, rel.endsWith("/") ? rel + "index.html" : rel);
  const inside = path.relative(root, target);
  if (inside.startsWith("..") || path.isAbsolute(inside)) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(target, (err, body) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": (types[path.extname(target)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-store" });
    res.end(body);
  });
}).listen(port, "127.0.0.1", () => console.log(`Store http://localhost:${port}  Admin http://localhost:${port}/admin/`));
