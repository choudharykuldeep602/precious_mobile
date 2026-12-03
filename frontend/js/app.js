// Same origin when served by Django (port 8000). Falls back to Django's address
// when the page is opened with Live Server or directly from the file system.
const API =
  location.origin.startsWith("http") && (location.port === "8000" || location.port === "")
    ? ""
    : "http://127.0.0.1:8000";

const $ = (sel, root = document) => root.querySelector(sel);
const rupees = (n) => "₹" + Number(n).toLocaleString("en-IN");
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = {
  categories: [],
  products: [],
  category: "",
  q: "",
  sort: "",
  cart: loadCart(), // { [id]: { id, name, price, icon, stock, qty } }
  user: null,
};

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("pmg_cart")) || {};
  } catch {
    return {};
  }
}
function saveCart() {
  try {
    localStorage.setItem("pmg_cart", JSON.stringify(state.cart));
  } catch {
    /* storage blocked, cart stays in memory */
  }
}

function getCookie(name) {
  const hit = document.cookie.split("; ").find((r) => r.startsWith(name + "="));
  return hit ? decodeURIComponent(hit.split("=")[1]) : "";
}

async function api(path, options = {}) {
  if (options.method && options.method !== "GET") {
    options.headers = { ...options.headers, "X-CSRFToken": getCookie("csrftoken") };
  }
  const res = await fetch(API + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { data, status: res.status });
  return data;
}

/* ---------- Login state ---------- */

async function loadUser() {
  try {
    const u = await api("/api/auth/me/");
    state.user = u.authenticated ? u : null;
  } catch {
    state.user = null;
  }
  renderAuth();
}

function renderAuth() {
  $("#auth-area").innerHTML = state.user
    ? `<span class="hello">Hi, ${esc(state.user.name.split(" ")[0])}</span>
       <button class="contact-link link-btn" type="button" data-orders="1">My orders</button>
       <button class="contact-link link-btn" type="button" data-logout="1">Log out</button>`
    : `<a class="contact-link" href="login.html">Log in</a>`;
}

function goToLogin() {
  location.href = "login.html?next=" + encodeURIComponent("/");
}

async function logOut() {
  try {
    await api("/api/auth/logout/", { method: "POST" });
  } catch {
    /* ignore, state is reset below */
  }
  state.user = null;
  renderAuth();
  toast("You are logged out");
}

async function openOrders() {
  const list = $("#orders-list");
  list.innerHTML = "<p>Loading your orders...</p>";
  $("#orders").showModal();
  try {
    const orders = await api("/api/orders/mine/");
    list.innerHTML = orders.length
      ? orders
          .map(
            (o) => `
        <div class="order">
          <div class="order-head"><span>Order #${o.id}</span><span>${rupees(o.total)}</span></div>
          <p>${esc(o.date)}. Status: ${esc(o.status)}</p>
          ${o.items.map((i) => `<p>${i.qty} x ${esc(i.name)}</p>`).join("")}
        </div>`
          )
          .join("")
      : "<p>You have not placed an order yet.</p>";
  } catch (err) {
    list.innerHTML = `<p>${esc(err.message)}</p>`;
  }
}

/* ---------- Loading and rendering the catalogue ---------- */

async function loadCategories() {
  state.categories = await api("/api/categories/");
  renderChips();
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (state.category) params.set("category", state.category);
  if (state.q) params.set("q", state.q);
  if (state.sort) params.set("sort", state.sort);
  try {
    state.products = await api("/api/products/?" + params);
    renderProducts();
  } catch (err) {
    $("#grid").innerHTML = "";
    const empty = $("#empty");
    empty.hidden = false;
    empty.textContent =
      "Could not reach the shop server. Start the backend with run.bat, then refresh this page.";
  }
}

function renderChips() {
  const all = [{ slug: "", name: "All products", icon: "🛍️" }, ...state.categories];
  $("#chips").innerHTML = all
    .map(
      (c) =>
        `<button class="chip" type="button" data-slug="${esc(c.slug)}" aria-pressed="${c.slug === state.category}">
           <span aria-hidden="true">${c.icon}</span>${esc(c.name)}
         </button>`
    )
    .join("");
}

function productArt(p) {
  return p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : `<span aria-hidden="true">${p.icon}</span>`;
}

function renderProducts() {
  const current = state.categories.find((c) => c.slug === state.category);
  $("#listing-title").textContent = state.q
    ? `Results for “${state.q}”`
    : current
    ? current.name
    : "All products";

  $("#empty").hidden = state.products.length > 0;
  $("#empty").textContent = "No products match your search. Try another word or pick a different category.";

  $("#grid").innerHTML = state.products
    .map((p) => {
      const out = p.stock === 0;
      return `
      <article class="card">
        <button class="card-main" type="button" data-detail="${p.id}" aria-label="View details of ${esc(p.brand)} ${esc(p.name)}">
          <div class="card-art">${productArt(p)}</div>
          <div class="card-body">
            <p class="brand-line">${esc(p.brand)}</p>
            <h3>${esc(p.name)}</h3>
          </div>
        </button>
        <div class="card-foot">
          <div class="price-row">
            <span class="price-tag">${rupees(p.price)}</span>
            ${p.discount ? `<span class="mrp">${rupees(p.mrp)}</span><span class="off">${p.discount}% off</span>` : ""}
          </div>
          ${p.stock > 0 && p.stock <= 5 ? `<p class="low-stock">Only ${p.stock} left</p>` : ""}
          <button class="btn btn-primary" type="button" data-add="${p.id}" ${out ? "disabled" : ""}>
            ${out ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </article>`;
    })
    .join("");
}

/* ---------- Product details ---------- */

async function openDetail(id) {
  const body = $("#detail-body");
  body.innerHTML = `<div class="detail"><p>Loading details...</p></div>`;
  $("#detail").showModal();
  try {
    const p = await api(`/api/products/${id}/`);
    body.innerHTML = `
      <div class="detail">
        <div class="detail-top">
          <div>
            <p class="brand-line">${esc(p.brand)}</p>
            <h2 id="detail-title">${esc(p.name)}</h2>
          </div>
          <button class="icon-btn" type="button" data-close="detail">Close</button>
        </div>
        <div class="detail-art">${productArt(p)}</div>
        <p>${esc(p.description)}</p>
        ${
          p.specs.length
            ? `<dl class="specs">${p.specs.map((s) => `<div><dt>${esc(s.key)}</dt><dd>${esc(s.value)}</dd></div>`).join("")}</dl>`
            : ""
        }
        <div class="detail-buy">
          <span class="price-tag">${rupees(p.price)}</span>
          ${p.discount ? `<span class="mrp">${rupees(p.mrp)}</span><span class="off">${p.discount}% off</span>` : ""}
          <button class="btn btn-primary" type="button" data-add="${p.id}" ${p.stock === 0 ? "disabled" : ""}>
            ${p.stock === 0 ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </div>`;
  } catch (err) {
    body.innerHTML = `<div class="detail"><p>${esc(err.message)}</p><button class="btn" type="button" data-close="detail">Close</button></div>`;
  }
}

/* ---------- Cart ---------- */

function cartCount() {
  return Object.values(state.cart).reduce((n, i) => n + i.qty, 0);
}
function cartTotal() {
  return Object.values(state.cart).reduce((sum, i) => sum + i.price * i.qty, 0);
}

function addToCart(id) {
  const product = state.products.find((p) => p.id === id);
  if (!product) return;
  const line = state.cart[id] || { id, name: `${product.brand} ${product.name}`, price: product.price, icon: product.icon, stock: product.stock, qty: 0 };
  if (line.qty >= product.stock) {
    toast(`Only ${product.stock} available.`);
    return;
  }
  line.qty += 1;
  state.cart[id] = line;
  saveCart();
  renderCart();
  toast("Added to cart");
}

function changeQty(id, delta) {
  const line = state.cart[id];
  if (!line) return;
  line.qty += delta;
  if (line.qty > line.stock) {
    line.qty = line.stock;
    toast(`Only ${line.stock} available.`);
  }
  if (line.qty <= 0) delete state.cart[id];
  saveCart();
  renderCart();
}

function renderCart() {
  $("#cart-count").textContent = cartCount();
  $("#cart-total").textContent = rupees(cartTotal());
  const lines = Object.values(state.cart);
  $("#checkout-open").disabled = lines.length === 0;
  $("#cart-items").innerHTML = lines.length
    ? lines
        .map(
          (i) => `
      <div class="line">
        <div class="line-icon" aria-hidden="true">${i.icon}</div>
        <div>
          <div class="line-name">${esc(i.name)}</div>
          <div class="line-price">${rupees(i.price)} each</div>
          <div class="qty">
            <button type="button" data-dec="${i.id}" aria-label="Decrease quantity">−</button>
            <span>${i.qty}</span>
            <button type="button" data-inc="${i.id}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div>
          <strong>${rupees(i.price * i.qty)}</strong><br>
          <button class="line-remove" type="button" data-remove="${i.id}">Remove</button>
        </div>
      </div>`
        )
        .join("")
    : `<p class="cart-empty">Your cart is empty. Add a product to get started.</p>`;
}

function setDrawer(open) {
  $("#cart").hidden = !open;
  $("#scrim").hidden = !open;
}

/* ---------- Checkout ---------- */

function clearErrors() {
  document.querySelectorAll(".err").forEach((e) => (e.textContent = ""));
  document.querySelectorAll("#checkout-form [aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
  $("#checkout-error").hidden = true;
}

function showFieldErrors(fields) {
  Object.entries(fields || {}).forEach(([name, msg]) => {
    const el = document.querySelector(`.err[data-for="${name}"]`);
    if (el) el.textContent = msg;
    const input = document.querySelector(`#checkout-form [name="${name}"]`);
    if (input) input.setAttribute("aria-invalid", "true");
  });
}

async function submitOrder(event) {
  event.preventDefault();
  clearErrors();
  const form = event.target;
  const payload = {
    name: form.name.value,
    phone: form.phone.value,
    address: form.address.value,
    items: Object.values(state.cart).map((i) => ({ id: i.id, qty: i.qty })),
  };
  const submit = form.querySelector("[type=submit]");
  submit.disabled = true;
  try {
    const result = await api("/api/orders/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    state.cart = {};
    saveCart();
    renderCart();
    $("#checkout").close();
    setDrawer(false);
    $("#success-text").textContent = `Order #${result.order_id} for ${rupees(result.total)} is placed. We will call you on ${payload.phone} to confirm delivery. Questions? Call ${shop ? shop.owner + " on " + shop.phone : "the shop"}.`;
    form.reset();
    $("#success").showModal();
    loadProducts(); // refresh stock
  } catch (err) {
    if (err.status === 401) {
      goToLogin();
      return;
    }
    showFieldErrors(err.data && err.data.fields);
    const box = $("#checkout-error");
    box.textContent = err.message;
    box.hidden = false;
  } finally {
    submit.disabled = false;
  }
}

/* ---------- Small helpers ---------- */

let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 1800);
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ---------- Events ---------- */

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;

  if (t.dataset.slug !== undefined && t.classList.contains("chip")) {
    state.category = t.dataset.slug;
    renderChips();
    loadProducts();
  } else if (t.dataset.detail) {
    openDetail(Number(t.dataset.detail));
  } else if (t.dataset.add) {
    addToCart(Number(t.dataset.add));
  } else if (t.dataset.inc) {
    changeQty(Number(t.dataset.inc), 1);
  } else if (t.dataset.dec) {
    changeQty(Number(t.dataset.dec), -1);
  } else if (t.dataset.remove) {
    changeQty(Number(t.dataset.remove), -999);
  } else if (t.dataset.logout) {
    logOut();
  } else if (t.dataset.orders) {
    openOrders();
  } else if (t.dataset.close) {
    document.getElementById(t.dataset.close).close();
  }
});

$("#cart-open").addEventListener("click", () => setDrawer(true));
$("#cart-close").addEventListener("click", () => setDrawer(false));
$("#scrim").addEventListener("click", () => setDrawer(false));
$("#checkout-open").addEventListener("click", () => {
  if (!state.user) {
    toast("Log in to place your order");
    setTimeout(goToLogin, 700); // the cart is saved, so nothing is lost
    return;
  }
  clearErrors();
  const nameField = $("#checkout-form").name;
  if (!nameField.value) nameField.value = state.user.name;
  $("#checkout").showModal();
});
$("#checkout-cancel").addEventListener("click", () => $("#checkout").close());
$("#checkout-form").addEventListener("submit", submitOrder);
$("#success-close").addEventListener("click", () => $("#success").close());
$("#sort").addEventListener("change", (e) => {
  state.sort = e.target.value;
  loadProducts();
});
$("#search").addEventListener(
  "input",
  debounce((e) => {
    state.q = e.target.value.trim();
    loadProducts();
  }, 250)
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setDrawer(false);
});

/* ---------- Shop details ---------- */

let shop = null;
async function loadShop() {
  try {
    shop = await api("/api/shop/");
  } catch {
    return; // the footer keeps its built-in text
  }
  document.title = `${shop.name} | ${shop.type}`;
  $("#shop-name").textContent = shop.name;
  $("#shop-tagline").textContent = shop.tagline;
  $("#shop-about").textContent = `${shop.type}. ${shop.about}.`;
  $("#shop-owner").textContent = shop.owner;
  const phone = $("#shop-phone");
  phone.textContent = shop.phone;
  phone.href = "tel:" + shop.phone;
  const addr = $("#shop-address");
  addr.textContent = shop.address;
  addr.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(shop.address);
  const ig = $("#shop-instagram");
  ig.textContent = "@" + shop.instagram;
  ig.href = "https://www.instagram.com/" + shop.instagram + "/";
}

/* ---------- Start ---------- */

renderCart();
loadUser();
loadShop();
loadCategories().catch(() => {});
loadProducts();
