/* AAYUVARAM language switch: English / हिंदी.
   The choice is remembered on the shopper's device. Hindi text lives in hi.js. */
(function () {
  var L = "en";
  try { L = localStorage.getItem("ayv_lang") || ""; } catch (e) {}
  if (!L) { L = /^hi\b/i.test(navigator.language || "") ? "hi" : "en"; }
  if (/[?&]lang=(en|hi)\b/.test(location.search)) L = location.search.match(/[?&]lang=(en|hi)\b/)[1];
  window.AYV_LANG = L;
  var de = document.documentElement;
  de.lang = L === "hi" ? "hi" : "en";
  de.classList.add("lang-" + L);
  window.setLang = function (l) {
    try { localStorage.setItem("ayv_lang", l); } catch (e) {}
    var u = location.href.replace(/([?&])lang=(en|hi)&?/, "$1").replace(/[?&]$/, "");
    location.replace(u);
  };
  window.T = function (s) { return (L === "hi" && window.HI && window.HI[s]) || s; };
  if (L !== "hi") return;
  /* load the Hindi dictionary before the page's own scripts run */
  document.write('<script src="hi.js"><\/script>');

  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE)$/;
  var STRIP = /^[\s\u2190-\u21FF\u2300-\u23FF\u2460-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200D\u{1F000}-\u{1FAFF}·•:,–—-]+|[\s\u2190-\u21FF\u2300-\u23FF\u2460-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200D\u{1F000}-\u{1FAFF}·•:–—-]+$/gu;
  function dict(t) { var D = window.HI || {}; return Object.prototype.hasOwnProperty.call(D, t) && D[t] ? D[t] : null; }
  function pat(t) {
    var P = window.HI_PAT || [];
    for (var i = 0; i < P.length; i++) {
      var re = P[i][0], m = t.match(re);
      if (m) return P[i][1].replace(/\{tr:(\d)\}/g, function (_, g) { return core(m[+g]) || m[+g]; }).replace(/\$(\d)/g, function (_, g) { return m[+g] == null ? "" : m[+g]; });
    }
    return null;
  }
  function core(t) {
    var h = dict(t); if (h) return h;
    var c = t.replace(STRIP, "");
    if (c && c !== t) { h = dict(c) || pat(c); if (h) return t.replace(c, h); }
    h = pat(t); if (h) return h;
    if (t.indexOf(" · ") > 0) {
      var parts = t.split(" · "), any = false;
      for (var i = 0; i < parts.length; i++) { var p = parts[i].trim(), r = p && (dict(p) || pat(p) || (p.replace(STRIP, "") !== p && dict(p.replace(STRIP, "")) ? p.replace(p.replace(STRIP, ""), dict(p.replace(STRIP, ""))) : null)); if (r) { parts[i] = parts[i].replace(p, r); any = true; } }
      if (any) return parts.join(" · ");
    }
    return null;
  }
  function trText(n) {
    var v = n.nodeValue; if (!v || !/[A-Za-z]/.test(v)) return;
    var t = v.trim(); if (!t) return;
    var h = core(t); if (h != null && h !== t) n.nodeValue = v.replace(t, h);
  }
  function trAttr(el) {
    ["placeholder", "aria-label", "title"].forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a); if (!v || !/[A-Za-z]/.test(v)) return;
      var h = core(v.trim()); if (h) el.setAttribute(a, h);
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!root.parentElement || !inSkip(root.parentElement)) trText(root); return; }
    if (root.nodeType !== 1 || inSkip(root)) return;
    trAttr(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) { if (n.nodeType === 1) return (SKIP.test(n.tagName) || n.hasAttribute("data-noi18n")) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; return NodeFilter.FILTER_ACCEPT; }
    }), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trAttr(n); }
  }
  function inSkip(el) { while (el) { if (el.nodeType === 1 && (SKIP.test(el.tagName) || (el.hasAttribute && el.hasAttribute("data-noi18n")))) return true; el = el.parentElement; } return false; }
  window.AYV_TR = walk;
  function start() {
    walk(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") trText(m.target);
        else if (m.type === "attributes") trAttr(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] });
    document.title = core(document.title) || document.title;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

/* App-style bottom bar on the content pages (learn, blog, story, policies, track) */
(function () {
  function ic(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>"; }
  function add() {
    if (document.getElementById("tabbar") || !document.body) return;
    var f = (location.pathname.split("/").pop() || "index.html");
    if (/^(index|admin|vendor)\.html$/.test(f) || f === "") return;
    var hi = window.AYV_LANG === "hi";
    var T = [["index.html", hi ? "होम" : "Home", ic('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>')],
             ["shop.html", hi ? "ख़रीदें" : "Shop", ic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>')],
             ["index.html#quiz", hi ? "मैच" : "Match", ic('<path d="M12 3l2.2 5.3L20 9l-4.3 3.8L17 19l-5-3-5 3 1.3-6.2L4 9l5.8-.7z"/>')],
             ["learn.html", hi ? "सीखें" : "Learn", ic('<path d="M4 6h16v11H4z"/><path d="M10 9.5l4 2-4 2z"/><path d="M8 20h8"/>')],
             ["index.html#bag", hi ? "बैग" : "Bag", ic('<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>')]];
    var on = /^(learn|blog)/.test(f) ? 3 : -1;
    var n = document.createElement("nav"); n.className = "appbar"; n.setAttribute("aria-label", "App navigation"); n.setAttribute("data-noi18n", "");
    n.innerHTML = T.map(function (t, i) { return '<a href="' + t[0] + '"' + (i === on ? ' class="on"' : "") + (i === 2 ? ' style="color:#C29B45"' : "") + ">" + t[2] + "<span>" + t[1] + "</span></a>"; }).join("");
    document.body.appendChild(n);
    var s = document.createElement("style");
    s.textContent = ".appbar{display:none}@media(max-width:720px){body{padding-bottom:calc(72px + env(safe-area-inset-bottom))}.appbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:70;background:rgba(255,255,255,.96);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid rgba(28,25,21,.1);padding:8px 8px calc(6px + env(safe-area-inset-bottom));justify-content:space-around}.appbar a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;color:#6B6459;font:600 10.5px/1.1 inherit;text-decoration:none;padding:8px 0}.appbar a.on{color:#1C1915}.appbar svg{width:23px;height:23px}.appbar a:active{transform:scale(.94)}}";
    document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
  /* instant-feeling page changes: fetch a page as soon as a finger touches its link */
  var done = {};
  function pre(e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var u = a.getAttribute("href"); if (!u || /^(https?:|mailto:|tel:|#)/.test(u) || done[u.split("#")[0]]) return;
    u = u.split("#")[0]; if (!u) return; done[u] = 1;
    var l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l);
  }
  document.addEventListener("touchstart", pre, { passive: true });
  document.addEventListener("mouseover", pre, { passive: true });
})();
