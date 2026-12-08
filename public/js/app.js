(function () {
  "use strict";
  const { STORE, CATEGORIES, PRODUCTS, art, icons } = window;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "₹" + n.toLocaleString("en-IN");
  const off = (p) => Math.round((1 - p.price / p.mrp) * 100);
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const catById = (id) => CATEGORIES.find((c) => c.id === id);

  /* ---------- state ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
  let cart = load("se_cart", {});
  let wish = load("se_wish", []);
  let online = false; // true when the server is there to receive orders

  // Drop anything that has since been removed or gone out of stock.
  function prune() {
    wish = wish.filter(byId);
    Object.keys(cart).forEach((id) => { if (!byId(id)?.stock) delete cart[id]; });
  }

  // Products and settings come from the admin. Without a server, the sample files are used.
  async function loadCatalog() {
    try {
      const response = await fetch("api/catalog", { signal: AbortSignal.timeout(6000) });
      if (!response.ok) return;
      const { products, settings } = await response.json();
      PRODUCTS.splice(0, PRODUCTS.length, ...products);
      Object.assign(STORE, settings);
      online = true;
    } catch { /* keep the sample catalogue */ }
  }

  async function send(url, data) {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Could not send. Please try again.");
    return result;
  }

  const cartItems = () => Object.entries(cart).map(([id, qty]) => ({ p: byId(id), qty }));
  const totals = () => {
    const items = cartItems();
    const sub = items.reduce((t, i) => t + i.p.price * i.qty, 0);
    const saved = items.reduce((t, i) => t + (i.p.mrp - i.p.price) * i.qty, 0);
    const ship = !sub || sub >= STORE.freeDeliveryAbove ? 0 : STORE.deliveryFee;
    return { sub, saved, ship, total: sub + ship, count: items.reduce((t, i) => t + i.qty, 0) };
  };

  function setQty(id, qty) {
    if (qty <= 0) delete cart[id]; else cart[id] = Math.min(qty, 999);
    save("se_cart", cart);
    syncChrome();
    renderCartDrawer();
    if (/^#\/(cart|checkout)/.test(location.hash)) route(false);
  }

  /* ---------- shared pieces ---------- */
  const media = (p) => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : art(p.art);

  const card = (p) => `
    <article class="card reveal">
      <button class="wish ${wish.includes(p.id) ? "on" : ""}" data-action="wish" data-id="${p.id}" aria-label="Save ${esc(p.name)}" aria-pressed="${wish.includes(p.id)}">${icons.heart}</button>
      <a class="card-media" href="#/product/${p.id}" tabindex="-1" aria-hidden="true">${media(p)}</a>
      <span class="badge">−${off(p)}%</span>
      <div class="card-body">
        <small>${esc(catById(p.cat).name)}</small>
        <h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
        <div class="price"><b>${money(p.price)}</b><s>${money(p.mrp)}</s></div>
        ${p.stock
          ? `<button class="btn btn-add" data-action="add" data-id="${p.id}">Add to cart</button>`
          : `<button class="btn btn-add" disabled>Out of stock</button>`}
      </div>
    </article>`;

  const grid = (list) => `<div class="grid">${list.map(card).join("")}</div>`;
  const head = (eyebrow, title, link) => `
    <div class="section-head reveal">
      <div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2></div>
      ${link ? `<a class="link" href="${link}">View all →</a>` : ""}
    </div>`;
  const empty = (title, text, cta = "Browse products") => `
    <div class="empty"><div class="empty-art">${art("bulb")}</div><h2>${title}</h2><p>${text}</p><a class="btn btn-primary" href="#/shop">${cta}</a></div>`;
  const crumbs = (...parts) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a>${parts.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join("")}</nav>`;

  /* ---------- pages ---------- */
  function home() {
    const deals = [...PRODUCTS].filter((p) => p.stock).sort((a, b) => off(b) - off(a)).slice(0, 4);
    const catImage = { wires: "wire-red", switches: "socket", fans: "fan", lighting: "bulb", switchgear: "mcb", appliances: "mixer" };
    return `
    <section class="hero">
      <div class="wrap hero-row">
        <div class="hero-copy">
          <span class="eyebrow">Sravan Electricals</span>
          <h1>Quality electricals for considered spaces.</h1>
          <p>Wiring, switches, fans, lighting and protection gear for homes, shops and project sites. Order online and we confirm every item with you.</p>
          <div class="hero-cta">
            <a class="btn btn-light" href="#/shop">Shop the collection</a>
            <a class="btn btn-ghost" href="#/quote">Request a quote</a>
          </div>
        </div>
        <div class="hero-art"><img src="images/photos/hero.jpg" alt="" width="1600" height="1067"></div>
      </div>
    </section>

    <div class="assure">
      <div class="wrap">
        ${[[icons.truck, "Doorstep delivery", `Free above ${money(STORE.freeDeliveryAbove)}`],
           [icons.shield, "Checked before dispatch", "Verified against your order"],
           [icons.wrench, "Guidance on choosing", "Wire sizes, ratings and fittings"],
           [icons.doc, "Project quotations", "One price for your whole list"]]
          .map(([i, t, d]) => `<div class="item">${i}<div><b>${t}</b><small>${d}</small></div></div>`).join("")}
      </div>
    </div>

    <section class="wrap section">
      ${head("Collections", "Shop by category", "#/shop")}
      <div class="cats">
        ${CATEGORIES.map((c) => `
          <a class="cat reveal" href="#/shop?cat=${c.id}">
            <div><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><span>Explore</span></div>
            <img src="images/${catImage[c.id]}.svg" alt="" loading="lazy">
          </a>`).join("")}
      </div>
    </section>

    <section class="wrap section">
      ${head("Selected", "Featured products", "#/shop")}
      ${grid(PRODUCTS.filter((p) => p.featured).slice(0, 4))}
    </section>

    <section class="wrap section">
      ${head("By space", "For the way you live and work")}
      <div class="rooms">
        ${[["living", "Living spaces", "Fans, lights and switches", "#/shop?cat=fans"],
           ["kitchen", "Kitchen", "Mixers, kettles and more", "#/shop?cat=appliances"],
           ["site", "Project sites", "Boards, cables and flood lights", "#/shop?industrial=1"]]
          .map(([img, t, s, h]) => `<a class="room reveal" href="${h}"><img src="images/photos/${img}.jpg" alt="" loading="lazy"><span><b>${t}</b><small>${s}</small></span></a>`).join("")}
      </div>
    </section>

    <section class="wrap section">
      ${head("Offers", "Current savings", "#/shop?sort=discount")}
      ${grid(deals)}
    </section>

    <section class="wrap section">
      <div class="band reveal">
        <div>
          <span class="eyebrow">For contractors, builders and industry</span>
          <h2>Wiring an entire project?</h2>
          <p>Send us your material list and we will reply with project pricing.</p>
        </div>
        <a class="btn btn-light" href="#/quote">Request a quote</a>
      </div>
    </section>`;
  }

  function shop(q) {
    const cat = catById(q.get("cat"));
    const term = (q.get("q") || "").trim();
    const sort = q.get("sort") || "popular";
    const max = Number(q.get("max")) || 0;
    const instock = q.get("stock") === "1";
    const industrial = q.get("industrial") === "1";
    const words = term.toLowerCase().split(/\s+/).filter(Boolean);

    let list = PRODUCTS.filter((p) =>
      (!cat || p.cat === cat.id) && (!max || p.price <= max) && (!instock || p.stock) && (!industrial || p.industrial) &&
      words.every((w) => `${p.name} ${catById(p.cat).name} ${Object.values(p.specs).join(" ")}`.toLowerCase().includes(w)));
    const sorters = {
      popular: (a, b) => !!b.featured - !!a.featured,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      discount: (a, b) => off(b) - off(a),
      name: (a, b) => a.name.localeCompare(b.name)
    };
    list.sort(sorters[sort] || sorters.popular);

    const title = term ? `Results for “${esc(term)}”` : industrial ? "Industrial range" : cat ? esc(cat.name) : "All products";
    const opt = (v, t, cur) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${t}</option>`;

    return `
    <div class="wrap section">
      ${crumbs(["Shop", cat || term ? "#/shop" : ""], ...(cat ? [[cat.name]] : []))}
      <h1 class="page-title">${title}</h1>
      <div class="shop">
        <form class="filters" id="filters">
          <label>Category<select name="cat">${opt("", "All categories", cat?.id || "")}${CATEGORIES.map((c) => opt(c.id, esc(c.name), cat?.id)).join("")}</select></label>
          <label>Price<select name="max">${opt(0, "Any price", max)}${[500, 1000, 2500, 5000].map((v) => opt(v, "Up to " + money(v), max)).join("")}</select></label>
          <label>Sort by<select name="sort">${opt("popular", "Featured", sort)}${opt("low", "Price: low to high", sort)}${opt("high", "Price: high to low", sort)}${opt("discount", "Biggest discount", sort)}${opt("name", "Name A–Z", sort)}</select></label>
          <label class="check"><input type="checkbox" name="stock" value="1" ${instock ? "checked" : ""}> In stock only</label>
          <input type="hidden" name="q" value="${esc(term)}">
          ${industrial ? '<input type="hidden" name="industrial" value="1">' : ""}
          <a class="link" href="#/shop">Clear filters</a>
        </form>
        <div>
          <p class="count">${list.length} product${list.length === 1 ? "" : "s"}</p>
          ${list.length ? grid(list) : empty("Nothing matched", "Try a different word or remove a filter. You can also ask us for it through a quote request.", "See all products")}
        </div>
      </div>
    </div>`;
  }

  function product(id) {
    const p = byId(id);
    if (!p) return `<div class="wrap section">${empty("Product not found", "It may have been removed.")}</div>`;
    const c = catById(p.cat);
    const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    return `
    <div class="wrap section">
      ${crumbs(["Shop", "#/shop"], [c.name, "#/shop?cat=" + c.id], [p.name])}
      <div class="pdp">
        <div class="pdp-media">${media(p)}<span class="badge">−${off(p)}%</span></div>
        <div>
          <span class="eyebrow">${esc(c.name)}</span>
          <h1>${esc(p.name)}</h1>
          <div class="price big"><b>${money(p.price)}</b><s>${money(p.mrp)}</s><em>You save ${money(p.mrp - p.price)}</em></div>
          <p class="stock ${p.stock ? "in" : "out"}">${p.stock ? "In stock" : "Currently out of stock"}</p>
          ${p.stock ? `
          <div class="buy">
            <div class="qty" data-pdp>
              <button data-action="pdp-dec" aria-label="Decrease quantity">−</button>
              <input id="pdpQty" type="number" min="1" max="999" value="1" aria-label="Quantity">
              <button data-action="pdp-inc" aria-label="Increase quantity">+</button>
            </div>
            <button class="btn btn-primary" data-action="add" data-id="${p.id}" data-pdp>Add to cart</button>
            <button class="btn btn-dark" data-action="buy" data-id="${p.id}">Buy now</button>
          </div>` : `<a class="btn btn-primary" href="#/quote?item=${p.id}">Ask about availability</a>`}
          <button class="link wish-link" data-action="wish" data-id="${p.id}">${wish.includes(p.id) ? "Remove from wishlist" : "Save to wishlist"}</button>
          <h2 class="spec-title">Specifications</h2>
          <table class="specs">${Object.entries(p.specs).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>
        </div>
      </div>
      ${related.length ? `<div class="section">${head("Goes with this", "Related products", "#/shop?cat=" + c.id)}${grid(related)}</div>` : ""}
    </div>`;
  }

  const lineItem = ({ p, qty }) => `
    <li class="line">
      <a class="line-media" href="#/product/${p.id}">${media(p)}</a>
      <div class="line-info">
        <a href="#/product/${p.id}">${esc(p.name)}</a>
        <small>${money(p.price)} each</small>
        <div class="qty">
          <button data-action="dec" data-id="${p.id}" aria-label="Decrease quantity">−</button>
          <span>${qty}</span>
          <button data-action="inc" data-id="${p.id}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="line-end"><b>${money(p.price * qty)}</b><button class="link" data-action="remove" data-id="${p.id}">Remove</button></div>
    </li>`;

  const summary = (action) => {
    const t = totals();
    return `
    <aside class="summary">
      <h2>Order summary</h2>
      <dl>
        <div><dt>Subtotal (${t.count} item${t.count === 1 ? "" : "s"})</dt><dd>${money(t.sub)}</dd></div>
        <div><dt>Delivery</dt><dd>${t.ship ? money(t.ship) : "Free"}</dd></div>
        <div class="total"><dt>Total</dt><dd>${money(t.total)}</dd></div>
      </dl>
      ${t.saved ? `<p class="saving">You save ${money(t.saved)} on MRP</p>` : ""}
      ${action}
    </aside>`;
  };

  function cartPage() {
    if (!totals().count) return `<div class="wrap section">${empty("Your cart is empty", "Add a few things and they will show up here.")}</div>`;
    return `
    <div class="wrap section">
      ${crumbs(["Cart"])}<h1 class="page-title">Your cart</h1>
      <div class="split">
        <ul class="lines">${cartItems().map(lineItem).join("")}</ul>
        ${summary(`<a class="btn btn-primary block" href="#/checkout">Proceed to checkout</a>`)}
      </div>
    </div>`;
  }

  const field = (name, label, attrs = "", wide = false) =>
    `<label class="${wide ? "wide" : ""}">${label}<input name="${name}" ${attrs}></label>`;
  const phoneAttrs = 'type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" title="10 digit mobile number" autocomplete="tel-national" required';

  function checkout() {
    if (!totals().count) return cartPage();
    return `
    <div class="wrap section">
      ${crumbs(["Cart", "#/cart"], ["Checkout"])}<h1 class="page-title">Checkout</h1>
      <div class="split">
        <form class="form panel" id="checkoutForm">
          <h2>Delivery details</h2>
          ${field("name", "Full name", 'autocomplete="name" required')}
          ${field("phone", "Mobile number", phoneAttrs)}
          ${field("address", "Address", 'autocomplete="street-address" required', true)}
          ${field("city", "City / town", 'autocomplete="address-level2" required')}
          ${field("pin", "PIN code", 'inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" title="6 digit PIN code" autocomplete="postal-code" required')}
          <label class="wide">Notes (optional)<textarea name="notes" rows="3"></textarea></label>
          <fieldset class="wide">
            <legend>Payment preference</legend>
            <label class="check"><input type="radio" name="pay" value="Cash on delivery" checked> Cash on delivery</label>
            <label class="check"><input type="radio" name="pay" value="UPI after confirmation"> UPI after we confirm the order</label>
          </fieldset>
          <button class="btn btn-primary wide" type="submit">${online ? "Place order" : STORE.whatsapp ? "Place order on WhatsApp" : "Review order"}</button>
        </form>
        ${summary(`<ul class="mini">${cartItems().map(({ p, qty }) => `<li><span>${qty} × ${esc(p.name)}</span><b>${money(p.price * qty)}</b></li>`).join("")}</ul>`)}
      </div>
    </div>`;
  }

  let lastMessage = null; // { title, text }
  function sentPage() {
    if (!lastMessage) return `<div class="wrap section">${empty("Nothing to show", "Your recent request is no longer on screen.")}</div>`;
    const wa = STORE.whatsapp ? `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(lastMessage.text)}` : "";
    return `
    <div class="wrap section narrow">
      <div class="panel done">
        <div class="tick" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div>
        <h1>${esc(lastMessage.title)} ${lastMessage.ref ? "is received" : "is ready"}</h1>
        <p>${lastMessage.ref
          ? `Your reference is <strong>${esc(lastMessage.ref)}</strong>. We will call you to confirm.`
          : wa
          ? "Send the message in WhatsApp to finish. We will confirm availability and delivery with you."
          : "<strong>This has not been sent yet.</strong> Online ordering is still being set up. Copy the details below and share them with the store."}</p>
        <pre>${esc(lastMessage.text)}</pre>
        <div class="hero-cta">
          ${wa ? `<a class="btn ${lastMessage.ref ? "btn-ghost-dark" : "btn-primary"}" href="${wa}" target="_blank" rel="noopener">Open WhatsApp</a>` : ""}
          <button class="btn btn-dark" data-action="copy">Copy details</button>
          <a class="link" href="#/shop">Continue shopping</a>
        </div>
      </div>
    </div>`;
  }

  function wishlist() {
    const list = wish.map(byId);
    return `<div class="wrap section">${crumbs(["Wishlist"])}<h1 class="page-title">Your wishlist</h1>${list.length ? grid(list) : empty("No saved items yet", "Tap the heart on any product to keep it here.")}</div>`;
  }

  function quote(q) {
    const item = byId(q.get("item"));
    return `
    <div class="wrap section narrow">
      ${crumbs(["Bulk quote"])}<h1 class="page-title">Request a quote</h1>
      <p class="lead">For contractors, builders, offices and factories. List what you need with quantities.</p>
      <form class="form panel" id="quoteForm">
        ${field("name", "Your name", 'autocomplete="name" required')}
        ${field("phone", "Mobile number", phoneAttrs)}
        ${field("company", "Company / site (optional)", 'autocomplete="organization"', true)}
        <label class="wide">Material list<textarea name="list" rows="7" required placeholder="e.g. 1.5 sq mm wire – 20 coils">${item ? esc(item.name) + " – " : ""}</textarea></label>
        <button class="btn btn-primary wide" type="submit">Prepare request</button>
      </form>
    </div>`;
  }

  const contactRows = () => [
    ["Phone", STORE.phone && `<a href="tel:${esc(STORE.phone.replace(/\s/g, ""))}">${esc(STORE.phone)}</a>`],
    ["Email", STORE.email && `<a href="mailto:${esc(STORE.email)}">${esc(STORE.email)}</a>`],
    ["Address", esc(STORE.address)],
    ["Hours", esc(STORE.hours)],
    ["GSTIN", esc(STORE.gstin)]
  ].filter(([, v]) => v);

  function contact() {
    const rows = contactRows();
    return `
    <div class="wrap section narrow">
      ${crumbs(["Contact"])}<h1 class="page-title">Contact us</h1>
      <div class="panel">
        ${rows.length ? `<table class="specs">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table>` : "<p>Our contact details will be published here shortly.</p>"}
        <p>Need help choosing or want project pricing? <a class="link" href="#/quote">Send a quote request</a>.</p>
      </div>
    </div>`;
  }

  /* ---------- chrome ---------- */
  const navLinks = () => `
    <a href="#/shop">All products</a>
    ${CATEGORIES.map((c) => `<a href="#/shop?cat=${c.id}">${esc(c.name)}</a>`).join("")}
    <a href="#/shop?industrial=1">Industrial</a>
    <a class="hot" href="#/shop?sort=discount">Best deals</a>`;

  function initChrome() {
    $("#topNote").textContent = `Free delivery on orders above ${money(STORE.freeDeliveryAbove)}`;
    $(".menu-btn").innerHTML = icons.menu;
    $("#catNav").innerHTML = navLinks();
    $("#menuDrawer").innerHTML = `
      <div class="drawer-head"><h2>Menu</h2><button class="icon-btn" data-action="close" aria-label="Close menu">${icons.x}</button></div>
      <nav class="menu-links">${navLinks()}<a href="#/quote">Bulk quote</a><a href="#/wishlist">Wishlist</a><a href="#/contact">Contact us</a></nav>`;
    $("#footer").innerHTML = `
      <div class="wrap footer-grid">
        <div><h3>Sravan Electricals</h3><p>Electrical supplies for homes, shops and project sites.</p>${contactRows().map(([k, v]) => `<p><b>${k}:</b> ${v}</p>`).join("")}</div>
        <div><h4>Shop</h4>${CATEGORIES.map((c) => `<a href="#/shop?cat=${c.id}">${esc(c.name)}</a>`).join("")}</div>
        <div><h4>Help</h4><a href="#/cart">Your cart</a><a href="#/wishlist">Wishlist</a><a href="#/quote">Bulk quote</a><a href="#/contact">Contact us</a></div>
      </div>
      <div class="wrap legal">© ${new Date().getFullYear()} Sravan Electricals. All rights reserved.</div>`;
    if (STORE.whatsapp) {
      const w = $("#waFloat");
      w.hidden = false;
      w.href = "https://wa.me/" + STORE.whatsapp;
      w.innerHTML = icons.chat;
    }
  }

  function syncChrome() {
    const n = totals().count;
    $("#cartBtn").innerHTML = icons.cart + (n ? `<span class="dot">${n > 99 ? "99+" : n}</span>` : "");
    $("#wishBtn").innerHTML = icons.heart + (wish.length ? `<span class="dot">${wish.length}</span>` : "");
  }

  function renderCartDrawer() {
    const t = totals();
    const left = STORE.freeDeliveryAbove - t.sub;
    $("#cartDrawer").innerHTML = `
      <div class="drawer-head"><h2>Cart (${t.count})</h2><button class="icon-btn" data-action="close" aria-label="Close cart">${icons.x}</button></div>
      ${t.count ? `
        <div class="ship-meter"><p>${left > 0 ? `Add ${money(left)} more for free delivery` : "You have free delivery"}</p><i style="--w:${Math.min(100, (t.sub / STORE.freeDeliveryAbove) * 100)}%"></i></div>
        <ul class="lines">${cartItems().map(lineItem).join("")}</ul>
        <div class="drawer-foot">
          <div><span>Subtotal</span><b>${money(t.sub)}</b></div>
          <a class="btn btn-primary block" href="#/checkout">Checkout</a>
          <a class="btn btn-ghost-dark block" href="#/cart">View cart</a>
        </div>` : `<div class="empty small"><p>Your cart is empty.</p><a class="btn btn-primary" href="#/shop">Start shopping</a></div>`}`;
  }

  let opener = null;
  function openDrawer(id) {
    closeDrawers();
    opener = document.activeElement;
    const d = $(id);
    d.inert = false;
    d.classList.add("open");
    $(".scrim").hidden = false;
    document.body.classList.add("locked");
    $(".menu-btn").setAttribute("aria-expanded", id === "#menuDrawer");
    $("[data-action=close]", d)?.focus({ preventScroll: true });
  }
  function closeDrawers() {
    const wasOpen = $(".drawer.open");
    $$(".drawer").forEach((d) => { d.classList.remove("open"); d.inert = true; });
    $(".scrim").hidden = true;
    document.body.classList.remove("locked");
    $(".menu-btn").setAttribute("aria-expanded", "false");
    if (wasOpen && opener?.isConnected) opener.focus({ preventScroll: true });
  }

  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function spark(from) {
    if (reduced) return;
    const a = from.getBoundingClientRect(), b = $("#cartBtn").getBoundingClientRect();
    const s = document.createElement("span");
    s.className = "spark";
    s.style.left = a.left + a.width / 2 + "px";
    s.style.top = a.top + a.height / 2 + "px";
    document.body.append(s);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    s.animate(
      [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 90}px) scale(1.4)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.4)` }],
      { duration: 650, easing: "cubic-bezier(.5,0,.3,1)" }
    ).onfinish = () => { s.remove(); $("#cartBtn").animate([{ transform: "scale(1.3)" }, { transform: "scale(1)" }], 300); };
  }

  // Product pictures move while the cursor is on the product. Phones have no cursor,
  // so there they move while on screen. Drawn pictures swap to their moving version;
  // uploaded photos get a short zoom.
  function animate(img, on) {
    if (!img || reduced) return;
    const drawn = /^images\/([\w-]+)\.svg$/.exec(img.getAttribute("src"));
    if (drawn) img.dataset.drawn = drawn[1];
    const name = img.dataset.drawn;
    if (!name) img.classList.toggle("pop", on);
    else if (!on) img.src = `images/${name}.svg`;
    else if (drawn) img.src = `images/play/${name}.svg?t=${Date.now()}`; // a new address starts it from the beginning
  }
  const canHover = matchMedia("(hover: hover)").matches;
  const inView = new IntersectionObserver((entries) => entries.forEach((e) => animate(e.target, e.isIntersecting)), { threshold: 0.4 });
  if (canHover) ["pointerover", "pointerout"].forEach((type) => document.addEventListener(type, (e) => {
    const item = e.target.closest(".card, .cat, .pdp-media");
    // Moving between parts of the same product is not entering or leaving it.
    if (item && !item.contains(e.relatedTarget)) animate(item.querySelector("img"), type === "pointerover");
  }));

  /* ---------- router ---------- */
  const observer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = Math.min(i * 70, 350) + "ms";
      e.target.classList.add("in");
      observer.unobserve(e.target);
    });
  }, { threshold: 0.08 });

  function route(fresh = true) {
    const [path, query = ""] = location.hash.slice(1).split("?");
    const [, page = "", id] = path.split("/");
    const q = new URLSearchParams(query);
    const pages = {
      "": home, shop: () => shop(q), product: () => product(id), cart: cartPage, checkout,
      sent: sentPage, wishlist, quote: () => quote(q), contact
    };
    const y = scrollY;
    observer.disconnect();
    inView.disconnect();
    app.innerHTML = (pages[page] || (() => `<div class="wrap section">${empty("Page not found", "That link does not lead anywhere.")}</div>`))();
    if (page) app.insertAdjacentHTML("afterbegin", `<div class="wrap back-row"><button class="back" data-action="back"><span aria-hidden="true">←</span> Back</button></div>`);
    app.classList.remove("enter");
    if (fresh) { void app.offsetWidth; app.classList.add("enter"); }
    $$(".reveal", app).forEach((el) => (fresh && !reduced ? observer.observe(el) : el.classList.add("in")));
    if (!canHover) $$(".card-media img, .pdp-media img, .cat img", app).forEach((img) => inView.observe(img));
    $$("#catNav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === location.hash));
    $("#searchInput").value = page === "shop" ? q.get("q") || "" : "";
    const h1 = $("h1", app);
    document.title = page && h1 ? `${h1.textContent} | Sravan Electricals` : "Sravan Electricals | Wires, Switches, Fans, Lighting & Switchgear";
    scrollTo({ top: fresh ? 0 : y, behavior: "instant" });
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.closest("a[href^='#/']")) closeDrawers();
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const { action, id } = el.dataset;
    const pdpQty = () => Math.max(1, Math.min(999, parseInt($("#pdpQty")?.value, 10) || 1));
    if (action === "add") {
      const n = el.hasAttribute("data-pdp") ? pdpQty() : 1;
      spark(el);
      setQty(id, (cart[id] || 0) + n);
      toast("Added to cart");
    } else if (action === "buy") {
      setQty(id, (cart[id] || 0) + pdpQty());
      location.hash = "#/checkout";
    } else if (action === "inc") setQty(id, cart[id] + 1);
    else if (action === "dec") setQty(id, cart[id] - 1);
    else if (action === "remove") setQty(id, 0);
    else if (action === "pdp-inc") $("#pdpQty").value = Math.min(999, pdpQty() + 1);
    else if (action === "pdp-dec") $("#pdpQty").value = Math.max(1, pdpQty() - 1);
    else if (action === "wish") {
      const on = !wish.includes(id);
      wish = on ? [...wish, id] : wish.filter((x) => x !== id);
      save("se_wish", wish);
      syncChrome();
      route(false);
      toast(on ? "Saved to wishlist" : "Removed from wishlist");
    } else if (action === "open-cart") { renderCartDrawer(); openDrawer("#cartDrawer"); }
    else if (action === "menu") openDrawer("#menuDrawer");
    else if (action === "close") closeDrawers();
    else if (action === "back") { if (depth > 0) history.back(); else location.hash = "#/"; }
    else if (action === "top") scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    else if (action === "copy") {
      (navigator.clipboard?.writeText(lastMessage.text) ?? Promise.reject())
        .then(() => toast("Copied"), () => toast("Select the text and copy it"));
    }
  });

  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const d = Object.fromEntries(new FormData(form));
    if (form.id === "searchForm") {
      const term = $("#searchInput").value.trim();
      location.hash = term ? "#/shop?q=" + encodeURIComponent(term) : "#/shop";
      return;
    }
    const isOrder = form.id === "checkoutForm";
    if (!isOrder && form.id !== "quoteForm") return;

    const button = $("[type=submit]", form);
    button.disabled = true;
    try {
      let ref = "", items, delivery, total;
      if (isOrder) {
        const t = totals();
        items = cartItems().map(({ p, qty }) => ({ id: p.id, name: p.name, price: p.price, qty }));
        delivery = t.ship;
        total = t.total;
        if (online) ({ id: ref, items, delivery, total } = await send("api/orders", { ...d, items }));
      } else if (online) {
        ref = (await send("api/quotes", d)).id;
      }
      lastMessage = {
        title: isOrder ? "Your order" : "Your quote request",
        ref,
        text: (isOrder
          ? [`New order for ${STORE.name}`, ...(ref ? [`Reference: ${ref}`] : []), "",
             ...items.map((i) => `${i.qty} x ${i.name} = ${money(i.price * i.qty)}`), "",
             `Delivery: ${delivery ? money(delivery) : "Free"}`, `Total: ${money(total)}`, `Payment: ${d.pay}`, "",
             `Name: ${d.name}`, `Mobile: ${d.phone}`, `Address: ${d.address}, ${d.city} - ${d.pin}`,
             ...(d.notes ? [`Notes: ${d.notes}`] : [])]
          : [`Quote request for ${STORE.name}`, ...(ref ? [`Reference: ${ref}`] : []), "", `Name: ${d.name}`, `Mobile: ${d.phone}`,
             ...(d.company ? [`Company / site: ${d.company}`] : []), "", d.list]).join("\n")
      };
      // The cart is emptied only once the server has the order.
      if (isOrder && ref) {
        cart = {};
        save("se_cart", cart);
        syncChrome();
        renderCartDrawer();
      }
      location.hash = "#/sent";
    } catch (error) {
      toast(error.message);
      button.disabled = false;
    }
  });

  document.addEventListener("change", (e) => {
    const form = e.target.closest("#filters");
    if (!form) return;
    const q = new URLSearchParams([...new FormData(form)].filter(([k, v]) => v && v !== "0" && !(k === "sort" && v === "popular")));
    history.replaceState(history.state, "", "#/shop" + (q.size ? "?" + q : ""));
    const name = e.target.name;
    route(false);
    $(`#filters [name="${name}"]`)?.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawers(); });

  const progress = $(".progress");
  addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    $(".header").classList.toggle("stuck", scrollY > 40);
    $("#toTop").classList.toggle("show", scrollY > 500);
  }, { passive: true });

  addEventListener("hashchange", () => {
    if (location.hash && !location.hash.startsWith("#/")) return; // in-page anchors such as the skip link
    // A new entry has no state yet; Back and Forward restore the number saved on it.
    if (history.state?.depth == null) history.replaceState({ depth: ++depth }, "");
    else depth = history.state.depth;
    closeDrawers();
    route();
  });

  // How many in-site pages are behind this one, so Back never leaves the store.
  let depth = history.state?.depth ?? 0;
  history.replaceState({ depth }, "");

  loadCatalog().then(() => {
    prune();
    initChrome();
    syncChrome();
    renderCartDrawer();
    route();
  });
})();
