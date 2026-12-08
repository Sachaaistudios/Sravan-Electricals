(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const root = $("#root");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const date = (iso) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const src = (image) => (image.startsWith("/") ? image : "../" + image);

  let token = sessionStorage.getItem("se_admin") || "";
  let data = null;
  let search = "";

  let timer;
  function toast(message, error = false) {
    const el = $("#toast");
    el.textContent = message;
    el.className = "toast show" + (error ? " error" : "");
    clearTimeout(timer);
    timer = setTimeout(() => (el.className = "toast"), 3200);
  }

  async function call(url, method = "GET", body) {
    let response;
    try {
      response = await fetch(url, {
        method,
        headers: { ...(token && { Authorization: "Bearer " + token }), ...(body && { "Content-Type": "application/json" }) },
        body: body && JSON.stringify(body)
      });
    } catch {
      throw new Error("Could not reach the server");
    }
    const result = await response.json().catch(() => ({}));
    if (response.status === 401 && !url.startsWith("/auth/")) signOut();
    if (!response.ok) throw new Error(result.error || (response.status === 429 ? "Too many attempts. Wait a minute." : "Request failed"));
    return result;
  }

  function signOut() {
    token = "";
    data = null;
    sessionStorage.removeItem("se_admin");
    loginView();
  }

  async function refresh() {
    data = await call("/api/admin/data");
    render();
  }

  function loginView() {
    root.innerHTML = `
      <div class="login">
        <form id="login">
          <div class="brand">Sravan<small>Electricals admin</small></div>
          <label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label>
          <label class="show"><input type="checkbox" data-show> Show password</label>
          <button class="btn">Sign in</button>
          <button type="button" class="link" data-action="change">Change password</button>
          <a class="muted" href="../">← Back to store</a>
        </form>
      </div>`;
  }

  function passwordView() {
    const field = (name, label, auto, extra = "") =>
      `<label>${label}<input type="password" name="${name}" autocomplete="${auto}" required ${extra}></label>`;
    const rule = 'minlength="10" maxlength="200"';
    root.innerHTML = `
      <div class="login">
        <form id="passwordForm">
          <div class="brand">Sravan<small>Change password</small></div>
          ${field("current", "Current password", "current-password", "autofocus")}
          ${field("password", "New password (10 or more characters)", "new-password", rule)}
          ${field("confirm", "Type the new password again", "new-password", rule)}
          <label class="show"><input type="checkbox" data-show> Show passwords</label>
          <button class="btn">Save new password</button>
          <button type="button" class="link" data-action="signin">← Back to sign in</button>
        </form>
      </div>`;
  }

  /* ---------- views ---------- */
  const head = (title, extra = "", back = true) => `
    ${back ? '<button class="back" data-action="back">← Back</button>' : ""}
    <div class="head"><h1>${title}</h1><div>${extra}</div></div>`;
  const options = (list, current) => list.map((s) => `<option value="${s}" ${s === current ? "selected" : ""}>${s[0].toUpperCase() + s.slice(1)}</option>`).join("");

  function dashboard() {
    const live = data.orders.filter((o) => o.status !== "cancelled");
    const stats = [
      [data.orders.filter((o) => o.status === "new").length, "New orders"],
      [live.length, "Total orders"],
      [money(live.reduce((t, o) => t + o.total, 0)), "Order value (not cancelled)"],
      [data.quotes.filter((q) => q.status === "new").length, "New quote requests"],
      [data.products.length, "Products"],
      [data.products.filter((p) => !p.stock).length, "Out of stock"]
    ];
    return `${head("Dashboard", "", false)}
      <div class="stats">${stats.map(([n, t]) => `<div class="stat"><b>${n}</b><span>${t}</span></div>`).join("")}</div>
      <h2>Latest orders</h2>
      ${data.orders.length ? `<div class="table"><table>
        <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>
        ${data.orders.slice(0, 5).map((o) => `<tr><td><a href="#orders">${esc(o.id)}</a><br><span class="muted">${date(o.created)}</span></td><td>${esc(o.name)}</td><td>${money(o.total)}</td><td>${esc(o.status)}</td></tr>`).join("")}
      </table></div>` : '<p class="muted">No orders yet.</p>'}`;
  }

  const productRows = () => {
    const term = search.toLowerCase();
    const list = data.products.filter((p) => p.name.toLowerCase().includes(term));
    return `<tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th></th></tr>` + (list.map((p) => `
      <tr>
        <td><img src="${esc(src(p.image))}" alt=""></td>
        <td>${esc(p.name)}<br><span class="muted">${esc(data.categories.find((c) => c.id === p.cat)?.name)}${p.featured ? " · Featured" : ""}</span></td>
        <td>${money(p.price)}<br><s class="muted">${money(p.mrp)}</s></td>
        <td class="${p.stock ? "in" : "out"}">${p.stock ? "In stock" : "Out"}</td>
        <td><div class="actions">
          <button class="btn ghost" data-action="stock" data-id="${esc(p.id)}">${p.stock ? "Mark out" : "Mark in"}</button>
          <a class="btn ghost" href="#product/${esc(p.id)}">Edit</a>
        </div></td>
      </tr>`).join("") || `<tr><td colspan="5" class="muted">No products match.</td></tr>`);
  };

  const productsView = () => `
    ${head("Products", `<input id="search" type="search" placeholder="Search products" value="${esc(search)}" aria-label="Search products"> <a class="btn" href="#product/new">Add product</a>`)}
    <div class="table"><table id="productTable">${productRows()}</table></div>`;

  function productForm(id) {
    const p = id === "new"
      ? { name: "", cat: data.categories[0].id, mrp: "", price: "", specs: {}, image: "", stock: true }
      : data.products.find((x) => x.id === id);
    if (!p) return head("Product not found");
    const check = (name, label) => `<label><input type="checkbox" name="${name}" ${p[name] ? "checked" : ""}> ${label}</label>`;
    return `${head(id === "new" ? "Add product" : "Edit product")}
      <form class="form box" id="productForm" data-id="${esc(id)}">
        <label class="wide">Name<input name="name" maxlength="150" required value="${esc(p.name)}"></label>
        <label class="wide">Category<select name="cat">${data.categories.map((c) => `<option value="${c.id}" ${c.id === p.cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
        <label>MRP (₹)<input name="mrp" type="number" min="1" step="1" required value="${esc(p.mrp)}"></label>
        <label>Selling price (₹)<input name="price" type="number" min="1" step="1" required value="${esc(p.price)}"></label>
        <div class="wide picture">
          <img id="preview" alt="" src="${p.image ? esc(src(p.image)) : "data:image/gif;base64,R0lGODlhAQABAAAAACw="}">
          <label>Photo (JPG, PNG or WebP)<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
          <input type="hidden" name="image" value="${esc(p.image)}">
        </div>
        <label class="wide">Specifications, one per line as “Name: value”<textarea name="specs" rows="5">${esc(Object.entries(p.specs).map(([k, v]) => `${k}: ${v}`).join("\n"))}</textarea></label>
        <div class="wide checks">${check("stock", "In stock")}${check("featured", "Show as featured")}${check("industrial", "Industrial range")}</div>
        <div class="wide actions spread">
          <button class="btn">Save product</button>
          ${id !== "new" ? `<button type="button" class="btn danger" data-action="delete" data-id="${esc(p.id)}">Delete product</button>` : ""}
        </div>
      </form>`;
  }

  const ordersView = () => `
    ${head("Orders", '<button class="btn ghost" data-action="reload">Refresh</button>')}
    ${data.orders.map((o) => `
      <article class="box">
        <div class="card-head">
          <div><h2>${esc(o.id)} · ${money(o.total)}</h2><span class="muted">${date(o.created)} · ${esc(o.pay)}</span></div>
          <label>Status<select data-status="orders" data-id="${esc(o.id)}">${options(["new", "confirmed", "dispatched", "delivered", "cancelled"], o.status)}</select></label>
        </div>
        <p><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.address)}, ${esc(o.city)} - ${esc(o.pin)}${o.notes ? `<br><span class="muted">Note: ${esc(o.notes)}</span>` : ""}</p>
        ${o.items.map((i) => `<div>${i.qty} × ${esc(i.name)} <span class="muted">${money(i.price * i.qty)}</span></div>`).join("")}
        <div class="muted">Delivery: ${o.delivery ? money(o.delivery) : "Free"}</div>
      </article>`).join("") || '<p class="muted">No orders yet.</p>'}`;

  const quotesView = () => `
    ${head("Quote requests", '<button class="btn ghost" data-action="reload">Refresh</button>')}
    ${data.quotes.map((q) => `
      <article class="box">
        <div class="card-head">
          <div><h2>${esc(q.name)}${q.company ? " · " + esc(q.company) : ""}</h2><span class="muted">${date(q.created)} · <a href="tel:${esc(q.phone)}">${esc(q.phone)}</a></span></div>
          <label>Status<select data-status="quotes" data-id="${esc(q.id)}">${options(["new", "replied", "closed"], q.status)}</select></label>
        </div>
        <pre>${esc(q.list)}</pre>
      </article>`).join("") || '<p class="muted">No quote requests yet.</p>'}`;

  function settingsView() {
    const s = data.settings;
    const field = (name, label, attrs = "", wide = "") => `<label class="${wide}">${label}<input name="${name}" value="${esc(s[name])}" ${attrs}></label>`;
    return `${head("Store settings")}
      <form class="form box" id="settingsForm">
        ${field("phone", "Phone", 'maxlength="20"')}
        ${field("whatsapp", "WhatsApp (digits with country code)", 'inputmode="numeric" pattern="[0-9]{10,15}"')}
        ${field("email", "Email", 'type="email"')}
        ${field("hours", "Opening hours")}
        ${field("address", "Address", "", "wide")}
        ${field("gstin", "GSTIN")}
        <span></span>
        ${field("freeDeliveryAbove", "Free delivery above (₹)", 'type="number" min="0" step="1" required')}
        ${field("deliveryFee", "Delivery fee (₹)", 'type="number" min="0" step="1" required')}
        <div class="wide"><button class="btn">Save settings</button></div>
      </form>`;
  }

  function render() {
    if (!data) return loginView();
    const [page, id] = (location.hash.slice(1) || "dashboard").split("/");
    const views = { dashboard, products: productsView, product: () => productForm(id), orders: ordersView, quotes: quotesView, settings: settingsView };
    const count = (list) => { const n = list.filter((x) => x.status === "new").length; return n ? `<span class="pill">${n}</span>` : ""; };
    const link = (key, label, extra = "") => `<a href="#${key}" class="${page === key || (key === "products" && page === "product") ? "active" : ""}">${label}${extra}</a>`;
    root.innerHTML = `
      <div class="shell">
        <nav class="side">
          <div class="brand">Sravan<small>Admin</small></div>
          ${link("dashboard", "Dashboard")}${link("products", "Products")}${link("orders", "Orders", count(data.orders))}${link("quotes", "Quotes", count(data.quotes))}${link("settings", "Settings")}
          <span class="spacer"></span>
          <a href="../" target="_blank" rel="noopener">View store</a>
          <button data-action="logout">Sign out</button>
        </nav>
        <main>${(views[page] || dashboard)()}</main>
      </div>`;
  }

  // Shrink photos in the browser so uploads stay small and pages load fast.
  async function shrink(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.82);
  }

  /* ---------- events ---------- */
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const button = $("button:not([type=button])", form);
    const values = Object.fromEntries(new FormData(form));
    button.disabled = true;
    try {
      if (form.id === "login") {
        token = (await call("/auth/login", "POST", { password: values.password })).token;
        sessionStorage.setItem("se_admin", token);
        await refresh();
      } else if (form.id === "passwordForm") {
        if (values.password !== values.confirm) throw new Error("The new passwords do not match");
        await call("/auth/password", "POST", { current: values.current, password: values.password });
        signOut();
        toast("Password changed. Sign in with the new one.");
      } else if (form.id === "productForm") {
        const id = form.dataset.id;
        const specs = Object.fromEntries(values.specs.split("\n").map((line) => {
          const i = line.indexOf(":");
          return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 1).trim()] : null;
        }).filter(Boolean));
        const product = { ...values, specs, stock: !!values.stock, featured: !!values.featured, industrial: !!values.industrial };
        await call("/api/admin/products" + (id === "new" ? "" : "/" + id), id === "new" ? "POST" : "PUT", product);
        data = await call("/api/admin/data");
        location.hash = "products";
        toast("Product saved");
      } else if (form.id === "settingsForm") {
        data.settings = await call("/api/admin/settings", "PUT", values);
        toast("Settings saved");
      }
    } catch (error) {
      toast(error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const { action, id } = el.dataset;
    try {
      if (action === "change") passwordView();
      else if (action === "signin") loginView();
      else if (action === "logout") signOut();
      else if (action === "back") { const page = location.hash.slice(1); location.hash = page.startsWith("product/") ? "products" : "dashboard"; }
      else if (action === "reload") { await refresh(); toast("Updated"); }
      else if (action === "stock") {
        const product = data.products.find((p) => p.id === id);
        await call("/api/admin/products/" + id, "PUT", { ...product, stock: !product.stock });
        await refresh();
      } else if (action === "delete") {
        const product = data.products.find((p) => p.id === id);
        if (!confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
        await call("/api/admin/products/" + id, "DELETE");
        data = await call("/api/admin/data");
        location.hash = "products";
        toast("Product deleted");
      }
    } catch (error) {
      toast(error.message, true);
    }
  });

  document.addEventListener("change", async (e) => {
    const el = e.target;
    try {
      if ("show" in el.dataset) {
        el.form.querySelectorAll("input:not([type=checkbox])").forEach((input) => (input.type = el.checked ? "text" : "password"));
      } else if (el.dataset.status) {
        await call(`/api/admin/${el.dataset.status}/${el.dataset.id}`, "PATCH", { status: el.value });
        await refresh();
        toast("Status updated");
      } else if (el.id === "photo" && el.files[0]) {
        const form = el.form;
        const save = $("button:not([type=button])", form);
        save.disabled = true;
        try {
          toast("Uploading photo…");
          const { url } = await call("/api/admin/images", "POST", { data: await shrink(el.files[0]) });
          form.elements.image.value = url;
          $("#preview").src = url;
          toast("Photo ready. Save the product to keep it.");
        } finally {
          save.disabled = false;
        }
      }
    } catch (error) {
      toast(error.message, true);
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id !== "search") return;
    search = e.target.value;
    $("#productTable").innerHTML = productRows();
  });

  addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

  if (token) refresh().catch((error) => { toast(error.message, true); loginView(); });
  else loginView();
})();
