// Open this page through Django (http://127.0.0.1:8000/login.html) so the login cookie works.
const API = "";
const $ = (sel, root = document) => root.querySelector(sel);

function getCookie(name) {
  const hit = document.cookie.split("; ").find((r) => r.startsWith(name + "="));
  return hit ? decodeURIComponent(hit.split("=")[1]) : "";
}

// Only allow going back to a page on this site.
function nextUrl() {
  const next = new URLSearchParams(location.search).get("next") || "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

async function post(path, body) {
  const res = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCookie("csrftoken") },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { data });
  return data;
}

function show(which) {
  const isLogin = which === "login";
  $("#login-form").hidden = !isLogin;
  $("#register-form").hidden = isLogin;
  $("#tab-login").setAttribute("aria-selected", String(isLogin));
  $("#tab-register").setAttribute("aria-selected", String(!isLogin));
  document.title = (isLogin ? "Log in" : "Create account") + " | Precious Mobile Gallery";
}

function clearErrors(form) {
  form.querySelectorAll(".err").forEach((e) => (e.textContent = ""));
  form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
  form.querySelector(".form-error").hidden = true;
}

function handle(form, path, fields) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors(form);
    const body = {};
    fields.forEach((f) => (body[f] = form[f].value));
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    try {
      await post(path, body);
      location.href = nextUrl();
    } catch (err) {
      Object.entries((err.data && err.data.fields) || {}).forEach(([name, msg]) => {
        form.querySelector(`.err[data-for="${name}"]`).textContent = msg;
        form[name].setAttribute("aria-invalid", "true");
      });
      const box = form.querySelector(".form-error");
      box.textContent = err.message;
      box.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.switch) show(t.dataset.switch);
  if (t.id === "tab-login") show("login");
  if (t.id === "tab-register") show("register");
});

handle($("#login-form"), "/api/auth/login/", ["email", "password"]);
handle($("#register-form"), "/api/auth/register/", ["name", "email", "password"]);

// Sets the CSRF cookie, and skips this page if the person is already logged in.
fetch(API + "/api/auth/me/")
  .then((r) => r.json())
  .then((u) => {
    if (u.authenticated) location.href = nextUrl();
  })
  .catch(() => {});

if (location.hash === "#register") show("register");
