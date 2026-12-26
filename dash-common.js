/* Shared helpers for admin.html, vendor.html and track.html */
var STATUSES = ["Awaiting payment", "Paid", "Sent to vendor", "Shipped", "Delivered", "Returned", "Cancelled"];
var S_CLASS = { "Awaiting payment": "s-await", "Paid": "s-paid", "Sent to vendor": "s-vendor", "Shipped": "s-ship", "Delivered": "s-del", "Returned": "s-ret", "Cancelled": "s-cancel" };
var UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,63}$/;
function $(id) { return document.getElementById(id); }
function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function rs(n) { n = Number(n) || 0; return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function num(v) { return Number(String(v == null ? "" : v).replace(/[₹,\s]/g, "")) || 0; }
function fmtDate(iso) { try { var d = new Date(iso); if (isNaN(d)) return ""; return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
function pill(s) { return '<span class="pill ' + (S_CLASS[s] || "s-await") + '">' + esc(s) + '</span>'; }
function banner(kind, html) { var b = $("banner"); if (!b) return; b.className = "banner " + kind; b.innerHTML = html; }
function hideBanner() { var b = $("banner"); if (b) b.classList.add("hidden"); }
function dlg(html) { $("dlg").innerHTML = html; $("ovl").classList.add("show"); }
function closeDlg() { $("ovl").classList.remove("show"); }
function ask(msg, okOnly) {
  return new Promise(function (res) {
    dlg('<p class="q">' + esc(msg) + '</p><div class="actions" style="justify-content:flex-end">' + (okOnly ? '' : '<button class="btn btn-out btn-sm" id="dNo">Cancel</button>') + '<button class="btn btn-green btn-sm" id="dYes">' + (okOnly ? 'OK' : 'Yes, continue') + '</button></div>');
    $("dYes").onclick = function () { closeDlg(); res(true); };
    var n = $("dNo"); if (n) n.onclick = function () { closeDlg(); res(false); };
  });
}
function copy(t, btn) {
  var old = btn.textContent;
  function ok() { btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = old; }, 1400); }
  try { navigator.clipboard.writeText(t).then(ok, fallback); } catch (e) { fallback(); }
  function fallback() { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { btn.textContent = "Select and copy"; } ta.remove(); }
}
function upiLink(o) { return "upi://pay?pa=" + o.payeeUpi + "&pn=" + encodeURIComponent(o.payeeName) + "&am=" + Number(o.amount).toFixed(2) + "&cu=INR&tn=" + encodeURIComponent("AAYUVARAM " + o.orderId); }
function qr(el, text) { el.innerHTML = window.AYVQR ? AYVQR.svg(text, 220) : '<p class="err">QR couldn\'t be drawn.</p>'; }
function wa(phone, msg) { var p = String(phone || "").replace(/\D/g, ""); if (p.length === 10) p = "91" + p; return "https://wa.me/" + p + "?text=" + encodeURIComponent(msg); }
function siteBase() { return location.href.replace(/[#?].*$/, "").replace(/[^\/]*$/, ""); }

/* signed-in session (kept 6 hours on this device) */
var SESSION_KEY = "ayv_session_" + (document.body.dataset.role || "x");
function getToken() { try { var s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); if (s && Date.now() - s.t < 6 * 3600 * 1000) return s.token; } catch (e) { } return ""; }
function setToken(t, extra) { try { localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign({ token: t, t: Date.now() }, extra || {}))); } catch (e) { } }
function getSess() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null") || {}; } catch (e) { return {}; } }
function clearToken() { try { localStorage.removeItem(SESSION_KEY); } catch (e) { } }
function call(action, data) {
  return AYV_API(action, Object.assign({ token: getToken() }, data || {})).then(function (r) {
    if (r && r.auth) { clearToken(); location.reload(); throw new Error("auth"); }
    return r;
  });
}
function rest(method, path, body, opts) {
  return AYV_REST(method, path, body, getToken()).then(function (r) {
    if (r && r._status === 401 && !(opts && opts.noAuthReload)) {
      clearToken();
      location.reload();
      throw new Error("auth");
    }
    return r;
  });
}
function upload(path, formData, opts) {
  return AYV_UPLOAD(path, formData, getToken()).then(function (r) {
    if (r && r._status === 401 && !(opts && opts.noAuthReload)) {
      clearToken();
      location.reload();
      throw new Error("auth");
    }
    return r;
  });
}
function needApi() {
  if (typeof API_BASE_URL !== "undefined" ? API_BASE_URL : (typeof API_URL !== "undefined" && API_URL)) return false;
  document.querySelector(".wrap").innerHTML = '<div class="card login"><h2>Almost there</h2><p>This dashboard needs your Express backend connection. Open <b>config.js</b> in the website folder and set <b>API_BASE_URL</b>, then reload the page.</p></div>';
  return true;
}
document.addEventListener("click", function (e) { if (e.target.id === "ovl") closeDlg(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("ovl")) closeDlg(); });
