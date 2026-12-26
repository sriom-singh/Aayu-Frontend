(function () {
  if (needApi()) return;
  var CAT = typeof PRODUCTS !== "undefined" ? PRODUCTS : [], BR = typeof BRANDS !== "undefined" ? BRANDS : {};
  var S = { orders: [], vendors: [], products: [], categories: [], stats: null, settings: {}, nextId: "" };
  var CUR_TAB = "orders", mode = "aayuvaram", items = [];

  /* ---------------- sign in ---------------- */
  function showLogin() {
    $("loginView").classList.remove("hidden"); $("adminView").classList.add("hidden"); $("adminTabs").classList.add("hidden");
    AYV_API("health", {}, 8000).then(function (r) {
      if (!r || !r.ok) $("lgErr").textContent = "Backend server responded unexpectedly.";
    }, function () {
      $("lgErr").textContent = "Can't reach the Express backend. Check API_BASE_URL in config.js and make sure the server is running.";
    });
    ($("lgUser") || $("lgPin")).focus();
  }
  function doLogin() {
    var u = ($("lgUser") ? $("lgUser").value : "").trim(), p = $("lgPin").value, er = $("lgErr"); er.textContent = "";
    if (!u) { er.textContent = "Enter your admin username."; return; }
    if (!p) { er.textContent = "Enter your admin password."; return; }
    $("lgBtn").disabled = true;
    AYV_REST("POST", "/admin/login", { username: u, password: p }).then(function (r) {
      $("lgBtn").disabled = false;
      if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Couldn't sign in."; return; }
      setToken(r.token, { username: r.admin && r.admin.username });
      $("lgPin").value = "";
      start();
    }, function () {
      $("lgBtn").disabled = false;
      er.textContent = "Can't reach the Express backend. Check your connection and try again.";
    });
  }
  $("lgBtn").onclick = doLogin;
  ["lgUser", "lgPin"].forEach(function (id) { if ($(id)) $(id).addEventListener("keydown", function (e) { if (e.key === "Enter") doLogin(); }); });

  /* ---------------- data ---------------- */
  var loading = false;
  function mapVendor(v) {
    return {
      id: String(v.id),
      name: v.brand_name,
      skuPrefix: v.sku_prefix || "",
      commission: Number(v.commission_percent) || 0,
      upi: v.upi_id || "",
      reg: v.bank_account_name || "",
      mode: "aayuvaram",
      whatsapp: v.whatsapp || "",
      email: v.email || "",
      username: v.username || "",
      mustChangePassword: !!v.must_change_password,
      isActive: v.is_active !== false
    };
  }
  function mapProduct(p) {
    return {
      id: String(p.id),
      sku: p.sku,
      name: p.name,
      vendorId: String(p.vendor_id),
      categoryId: p.category_id ? String(p.category_id) : "",
      brand: p.brand || "",
      price: Number(p.price) || 0,
      mrp: p.mrp !== null && p.mrp !== undefined ? Number(p.mrp) : "",
      quantity: p.quantity !== null && p.quantity !== undefined ? p.quantity : "",
      inStock: !!p.in_stock,
      hidden: !!p.is_hidden,
      size: p.size || "",
      need: p.need || "",
      tier: p.tier || "",
      shelfLife: p.shelf_life || "",
      shortDescription: p.short_description || "",
      ingredients: p.ingredients || "",
      howToUse: p.how_to_use || "",
      caution: p.caution || "",
      tested: !!p.tested,
      media: p.media || {}
    };
  }
  function load(quiet) {
    if (loading) return Promise.resolve(); loading = true;
    if (!quiet) banner("warn", "Loading…");
    return Promise.all([
      rest("GET", "/admin/orders/flat"),
      rest("GET", "/vendors/admin/all"),
      rest("GET", "/products/admin/all"),
      rest("GET", "/admin/settings"),
      rest("GET", "/admin/categories"),
      rest("GET", "/admin/dashboard/stats"),
      rest("GET", "/admin/dashboard")
    ]).then(function (res) {
      loading = false;
      var oRes = res[0], vRes = res[1], pRes = res[2], sRes = res[3], cRes = res[4], stRes = res[5], admRes = res[6];
      var bad = [oRes, vRes, pRes, sRes].filter(function (x) { return !x || !x.ok; })[0];
      if (bad) { banner("warn", esc((bad && (bad.error || bad.message)) || "Couldn't load data.")); return; }
      S = {
        orders: oRes.orders || [],
        vendors: (vRes.vendors || []).map(mapVendor),
        products: (pRes.products || []).map(mapProduct),
        categories: (cRes && cRes.ok && cRes.categories) || [],
        stats: (stRes && stRes.ok && stRes.stats) || null,
        settings: sRes.settings || {},
        nextId: sRes.nextId || ""
      };
      if (admRes && admRes.ok && admRes.admin && admRes.admin.username) {
        $("subtitle").textContent = "Signed in as " + admRes.admin.username + " · Orders, brands, payments & settlements";
      }
      hideBanner();
      $("lastSync").textContent = "Updated " + new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      renderAll();
      if (!S.settings.upi) banner("warn", "Add AAYUVARAM's business UPI ID in <b>Settings</b> so customers can pay you.");
      else if (!S.products.length) banner("warn", "Go to <b>Products</b> and tap <b>Sync products from website</b> once, so website orders can be accepted.");
    }, function (e) {
      loading = false;
      if (e && e.message === "auth") return;
      banner("warn", "Can't reach the Express backend right now. Check your server and tap Refresh.");
    });
  }
  function start() {
    $("loginView").classList.add("hidden"); $("adminView").classList.remove("hidden"); $("adminTabs").classList.remove("hidden");
    $("vendorUrl").textContent = siteBase() + "vendor.html";
    load();
    setInterval(function () { if (!document.hidden && !$("ovl").classList.contains("show")) load(true); }, 60000);
  }
  $("refreshBtn").onclick = function () { load(); };
  document.querySelectorAll("#adminTabs .tab").forEach(function (t) {
    t.onclick = function () {
      CUR_TAB = t.dataset.tab;
      document.querySelectorAll("#adminTabs .tab").forEach(function (x) { x.classList.toggle("on", x === t); });
      ["orders", "new", "dash", "vendors", "products", "categories", "settings"].forEach(function (n) { $("tab-" + n).classList.toggle("hidden", CUR_TAB !== n); });
    };
  });
  function vendorById(id) { return S.vendors.filter(function (v) { return v.id === String(id); })[0]; }
  function categoryById(id) { return S.categories.filter(function (c) { return String(c.id) === String(id); })[0]; }
  function renderAll() { renderVendors(); renderOrders(); renderDash(); renderProducts(); renderCategories(); renderSettings(); preview(); }

  /* ---------------- messages ---------------- */
  function customerMsg(o) {
    var who = o.collectedBy === "aayuvaram" ? "*AAYUVARAM* (" + o.payeeName + ")" : "*" + o.payeeName + "*, our verified partner brand";
    return "Hi " + o.customer.name + "! Your AAYUVARAM order *" + o.orderId + "* is confirmed 🌿\n\n" + o.items.map(function (it) { return "• " + it.name + " × " + it.qty; }).join("\n") + "\n*Total: " + rs(o.amount) + "*\n\nPlease pay by scanning the QR with any UPI app (GPay, PhonePe, Paytm, BHIM). The amount is already filled in, so just enter your UPI PIN.\n\nPayment goes to " + who + ". Your order ships as soon as payment is confirmed.\n\nTrack your order: " + siteBase() + "track.html?id=" + o.orderId + "\n\n🔒 We only send payment requests from +" + (S.settings.whatsapp || "917898318036") + ".";
  }
  function vendorMsg(o) {
    return "NEW ORDER *" + o.orderId + "* · " + (o.collectedBy === "aayuvaram" ? "PAID to AAYUVARAM" : "PAID to you (please confirm receipt)") + "\n" + o.items.map(function (it) { return "• " + it.name + " × " + it.qty; }).join("\n") + "\nShip to: " + o.customer.name + ", +91 " + o.customer.phone + ", " + o.customer.address + ", " + o.customer.city + ", " + o.customer.state + " – " + o.customer.pin + (o.note ? "\nNote: " + o.note : "") + "\nPlease ship within 48 hrs and add the tracking number on your partner dashboard: " + siteBase() + "vendor.html";
  }
  function shipMsg(o) { return "Good news " + o.customer.name + "! 🌿 Your AAYUVARAM order *" + o.orderId + "* has shipped.\n" + (o.courier ? "Courier: " + o.courier + "\n" : "") + "Tracking: " + o.tracking + "\n\nTrack: " + siteBase() + "track.html?id=" + o.orderId; }
  function payCard(o, boxId) {
    return '<div class="paycard"><img class="paylogo" src="logo.jpg" alt=""><div class="brand">AAYUVARAM</div><div class="amt">' + rs(o.amount) + '</div><div class="to">Pay ' + esc(o.payeeName) + ' · ' + esc(o.payeeUpi) + '</div><div class="qr qrbox" id="' + boxId + '"></div><div class="ref">Order ' + esc(o.orderId) + ' · ' + esc(o.customer.name) + ' · amount is fixed in this QR</div></div>';
  }

  /* ---------------- orders ---------------- */
  function renderOrders() {
    var live = S.orders.filter(function (o) { return o.status !== "Cancelled"; });
    var c = function (st) { return live.filter(function (o) { return o.status === st; }).length; };
    $("topKpis").innerHTML = '<div class="kpi"><span>Awaiting payment</span><b>' + c("Awaiting payment") + '</b><small>check your UPI app</small></div><div class="kpi hi"><span>Paid · to send</span><b>' + c("Paid") + '</b><small>send to the brand</small></div><div class="kpi"><span>With brand</span><b>' + c("Sent to vendor") + '</b><small>waiting for tracking</small></div><div class="kpi"><span>Shipped</span><b>' + c("Shipped") + '</b><small>in transit</small></div><div class="kpi"><span>Delivered</span><b>' + c("Delivered") + '</b><small>all time</small></div>';
    var fv = $("fVendor"), cur = fv.value; fv.innerHTML = '<option value="">All brands</option>' + S.vendors.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.name) + '</option>'; }).join(""); fv.value = cur;
    var fs = $("fStatus"); if (fs.options.length < 2) fs.innerHTML = '<option value="">All statuses</option>' + STATUSES.map(function (s) { return '<option>' + s + '</option>'; }).join("");
    var q = $("fSearch").value.trim().toLowerCase();
    var list = S.orders.filter(function (o) { return (!fv.value || o.vendorId === fv.value) && (!fs.value || o.status === fs.value) && (!q || (o.orderId + " " + (o.webRef || "") + " " + o.customer.name + " " + o.customer.phone).toLowerCase().indexOf(q) >= 0); });
    $("ordersEmpty").classList.toggle("hidden", S.orders.length > 0);
    $("orderTable").innerHTML = list.map(function (o) {
      return '<tr><td><strong>' + esc(o.orderId) + '</strong>' + (o.group && o.group !== o.orderId ? '<br><span class="sub">with ' + esc(o.group) + '</span>' : '') + '<br><span class="sub">' + esc(o.source) + '</span></td><td>' + esc(fmtDate(o.createdAt)) + '</td><td>' + esc(o.customer.name) + '<br><span class="sub">' + esc(o.customer.phone) + '</span></td><td>' + esc(o.vendorName) + '</td><td><span class="pill ' + (o.collectedBy === "aayuvaram" ? "m-you" : "m-vendor") + '">' + (o.collectedBy === "aayuvaram" ? "AAYUVARAM" : "Brand") + '</span></td><td class="num">' + rs(o.amount) + '</td><td>' + pill(o.status) + (o.settled ? ' <span class="pill s-del">Settled</span>' : '') + '</td><td>' + (o.tracking ? esc(o.tracking) : '<span class="sub">—</span>') + '</td><td><button class="btn btn-out btn-sm" data-open="' + esc(o.orderId) + '">Open</button></td></tr>';
    }).join("");
  }
  ["fSearch", "fVendor", "fStatus"].forEach(function (id) { $(id).addEventListener("input", renderOrders); });
  $("orderTable").addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) openOrder(b.dataset.open); });
  function nextActions(o) {
    var a = [];
    if (o.status === "Awaiting payment") a.push(["Paid", "Mark paid"], ["Cancelled", "Cancel"]);
    else if (o.status === "Paid") a.push(["Sent to vendor", "Sent to brand"], ["Shipped", "Shipped"]);
    else if (o.status === "Sent to vendor") a.push(["Shipped", "Shipped"]);
    else if (o.status === "Shipped") a.push(["Delivered", "Delivered"], ["Returned", "Returned"]);
    return a;
  }
  function openOrder(id) {
    var o = S.orders.filter(function (x) { return x.orderId === id; })[0]; if (!o) return;
    var v = vendorById(o.vendorId) || {};
    dlg('<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-family:Cormorant Garamond,serif;font-size:28px;color:var(--navy)">' + esc(o.orderId) + '</h2><button class="btn btn-out btn-sm" id="dClose">Close</button></div>' +
      '<div>' + pill(o.status) + (o.settled ? ' <span class="pill s-del">Settled</span>' : '') + '</div>' +
      '<div class="kv"><span>Brand</span><div>' + esc(o.vendorName) + '</div><span>Paid to</span><div>' + esc(o.payeeName) + ' (' + esc(o.payeeUpi || "not set") + ')</div><span>Amount</span><div><strong>' + rs(o.amount) + '</strong> · your ' + o.commissionPct + '%: ' + rs(o.commission) + ' · brand: ' + rs(o.vendorShare) + '</div><span>Items</span><div>' + o.items.map(function (it) { return esc(it.name) + ' × ' + it.qty + ' @ ' + rs(it.price); }).join('<br>') + (o.shipping ? '<br>Shipping ' + rs(o.shipping) : '') + '</div><span>Customer</span><div>' + esc(o.customer.name) + ', +91 ' + esc(o.customer.phone) + '<br>' + esc(o.customer.address) + ', ' + esc(o.customer.city) + ', ' + esc(o.customer.state) + ' – ' + esc(o.customer.pin) + '</div>' + (o.note ? '<span>Note</span><div>' + esc(o.note) + '</div>' : '') + '<span>Source</span><div>' + esc(o.source) + (o.group && o.group !== o.orderId ? ' · same checkout as ' + esc(o.group) : '') + '</div><span>History</span><div>' + (o.history || []).map(function (h) { return esc(h.status) + ' · ' + esc(fmtDate(h.at)) + (h.by ? ' (' + esc(h.by) + ')' : ''); }).join('<br>') + '</div></div>' +
      '<div class="row2"><div><label for="dCour">Courier</label><input id="dCour" value="' + esc(o.courier || "") + '" placeholder="e.g. Delhivery"></div><div><label for="dTrack">Tracking number</label><input id="dTrack" value="' + esc(o.tracking || "") + '"></div></div>' +
      '<div class="actions">' + nextActions(o).map(function (a) { return '<button class="btn ' + (a[0] === "Cancelled" || a[0] === "Returned" ? "btn-out" : "btn-green") + ' btn-sm" data-st="' + a[0] + '">' + a[1] + '</button>'; }).join("") + '<button class="btn btn-out btn-sm" id="dSaveTr">Save tracking</button></div>' +
      '<h3 style="margin-top:16px">Send</h3><div class="actions">' +
      '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(o.customer.phone, customerMsg(o))) + '">Payment message → customer</a>' +
      (o.tracking ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(o.customer.phone, shipMsg(o))) + '">Tracking → customer</a>' : '') +
      (v.whatsapp ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(v.whatsapp, vendorMsg(o))) + '">Order → ' + esc(o.vendorName) + '</a>' : '<button class="btn btn-out btn-sm" id="dCpV">Copy order for brand</button>') +
      '<button class="btn btn-out btn-sm" id="dQr">Show payment QR</button>' +
      (o.groupId ? '<button class="btn btn-out btn-sm" id="dGroup">Group details &amp; shipping</button>' : '') +
      '</div><div id="dExtra"></div><p class="err" id="dErr"></p>');
    $("dClose").onclick = closeDlg;
    var cv = $("dCpV"); if (cv) cv.onclick = function () { copy(vendorMsg(o), this); };
    $("dQr").onclick = function () { if (!o.payeeUpi) { $("dErr").textContent = "No UPI ID on this order. Add one in Settings or Brands."; return; } $("dExtra").innerHTML = '<div class="center" style="margin-top:10px">' + payCard(o, "dQrBox") + '</div><p class="tip center">Screenshot this card and send it to the customer on WhatsApp.</p>'; qr($("dQrBox"), upiLink(o)); };
    var dg = $("dGroup");
    if (dg) {
      dg.onclick = function () {
        $("dErr").textContent = "";
        $("dExtra").innerHTML = '<p class="sub" style="margin-top:10px">Loading group details…</p>';
        rest("GET", "/admin/orders/" + encodeURIComponent(o.groupId)).then(function (r) {
          if (!r || !r.ok || !r.order) {
            $("dExtra").innerHTML = "";
            $("dErr").textContent = (r && (r.error || r.message)) || "Couldn't load group details.";
            return;
          }
          var g = r.order, am = g.amounts || {}, pays = g.payments || [], vos = g.vendor_orders || [];
          var payHtml = pays.length
            ? pays.map(function (pm) { return '<div>' + esc(pm.payment_method || "UPI") + ' · <strong>' + rs(pm.amount) + '</strong> · ' + esc(pm.payment_status) + (pm.transaction_reference ? ' · Ref: ' + esc(pm.transaction_reference) : '') + '</div>'; }).join("")
            : '<span class="sub">No payment records yet.</span>';
          var voHtml = vos.map(function (vo) { return '<div><strong>' + esc(vo.order_number) + '</strong> (' + esc(vo.vendor && vo.vendor.brand) + ') · ' + esc(vo.status) + ' · ' + rs(vo.amounts && vo.amounts.subtotal) + '</div>'; }).join("");
          var shipHtml = am.shipping_confirmed
            ? '<p class="okmsg" style="margin-top:8px">✓ Shipping confirmed: ' + rs(am.shipping) + ' (Final total: ' + rs(am.final_amount) + ')</p>'
            : '<div class="row2" style="margin-top:10px;align-items:end"><div><label for="dShipAmt">Confirm group shipping (₹)</label><input id="dShipAmt" inputmode="decimal" value="' + esc(am.shipping || 0) + '"></div><div><button class="btn btn-green btn-sm" id="dConfirmShip">Confirm shipping</button></div></div>';
          $("dExtra").innerHTML = '<div class="note" style="margin-top:12px"><b>Order group ' + esc(g.order_number || o.group) + '</b><div class="kv"><span>Subtotal</span><div>' + rs(am.subtotal) + '</div><span>Parcels</span><div>' + voHtml + '</div><span>Payments</span><div>' + payHtml + '</div></div>' + shipHtml + '</div>';
          var cs = $("dConfirmShip");
          if (cs) {
            cs.onclick = function () {
              var amt = $("dShipAmt").value.trim();
              if (!/^\d+(\.\d{1,2})?$/.test(amt)) { $("dErr").textContent = "Enter a valid shipping amount."; return; }
              cs.disabled = true;
              rest("PATCH", "/admin/orders/" + encodeURIComponent(o.groupId) + "/shipping", { shipping_amount: amt }).then(function (sr) {
                cs.disabled = false;
                if (!sr || !sr.ok) { $("dErr").textContent = (sr && (sr.error || sr.message)) || "Couldn't confirm shipping."; return; }
                $("dErr").textContent = "";
                load(true);
                dg.onclick();
              }, function () { cs.disabled = false; $("dErr").textContent = "Couldn't reach the Express backend."; });
            };
          }
        }, function () {
          $("dExtra").innerHTML = "";
          $("dErr").textContent = "Couldn't reach the Express backend.";
        });
      };
    }
    $("dSaveTr").onclick = function () { save({ tracking: $("dTrack").value, courier: $("dCour").value }); };
    document.querySelectorAll("#dlg [data-st]").forEach(function (b) {
      b.onclick = async function () {
        var st = b.dataset.st;
        if (st === "Paid") { var okp = await ask("Have you checked that the FULL amount of " + rs(o.amount) + " for " + o.orderId + " has arrived in " + (o.collectedBy === "aayuvaram" ? "AAYUVARAM's" : o.vendorName + "'s") + " bank or UPI app?\n\nNever mark paid from a screenshot."); if (!okp) { openOrder(o.orderId); return; } }
        if (st === "Cancelled" && !(await ask("Cancel order " + o.orderId + "?"))) { openOrder(o.orderId); return; }
        if (st === "Shipped" && !$("dTrack").value.trim() && !(await ask("Mark shipped without a tracking number?"))) { openOrder(o.orderId); return; }
        save({ status: st, tracking: $("dTrack") ? $("dTrack").value : o.tracking, courier: $("dCour") ? $("dCour").value : o.courier }, st === "Paid");
      };
    });
    function save(data, reopen) {
      $("dlg").querySelectorAll("button").forEach(function (x) { x.disabled = true; });
      rest("PATCH", "/admin/orders/" + encodeURIComponent(o.orderId) + "/status", data).then(function (r) {
        if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Couldn't save.", true); return; }
        var i = S.orders.findIndex(function (x) { return x.orderId === r.order.orderId; }); if (i >= 0) S.orders[i] = r.order;
        renderAll(); if (reopen) openOrder(r.order.orderId); else closeDlg();
      }, function () { ask("Couldn't reach the Express backend. Try again.", true); });
    }
  }

  /* ---------------- new order (manual) ---------------- */
  items = [{ name: "", qty: 1, price: "" }];
  function renderItems() {
    $("items").innerHTML = items.map(function (it, i) { return '<div class="item-row"><input data-i="' + i + '" data-k="name" placeholder="Product (size)" value="' + esc(it.name) + '"><input data-i="' + i + '" data-k="qty" inputmode="numeric" placeholder="Qty" value="' + esc(it.qty) + '"><input data-i="' + i + '" data-k="price" inputmode="decimal" placeholder="Price ₹" value="' + esc(it.price) + '"><button data-rm="' + i + '" aria-label="Remove">×</button></div>'; }).join("");
    $("items").querySelectorAll("input").forEach(function (inp) { inp.oninput = function () { items[+inp.dataset.i][inp.dataset.k] = inp.value; $("oTotal").dataset.auto = "1"; preview(); }; });
    $("items").querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { items.splice(+b.dataset.rm, 1); if (!items.length) items.push({ name: "", qty: 1, price: "" }); renderItems(); preview(); }; });
  }
  renderItems();
  $("addItem").onclick = function () { items.push({ name: "", qty: 1, price: "" }); renderItems(); };
  function setMode(m) { mode = m; document.querySelectorAll("#modeSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.mode === m); }); preview(); }
  document.querySelectorAll("#modeSeg button").forEach(function (b) { b.onclick = function () { setMode(b.dataset.mode); }; });
  $("oVendor").onchange = function () { var v = vendorById($("oVendor").value); if (v) setMode("aayuvaram"); preview(); };
  ["oShip", "oTotal"].forEach(function (id) { $(id).oninput = preview; });
  function itemsTotal() { return r2(items.reduce(function (s, it) { return s + num(it.qty) * num(it.price); }, 0)); }
  function billAmount() { var t = $("oTotal").value.trim(); return t ? num(t) : r2(itemsTotal() + num($("oShip").value)); }
  function preview() {
    if ($("oTotal").dataset.auto === "1" && document.activeElement !== $("oTotal")) { var a = r2(itemsTotal() + num($("oShip").value)); $("oTotal").value = a ? a : ""; }
    var v = vendorById($("oVendor").value), pct = v ? (Number(v.commission) || 0) : 14, amt = billAmount(), com = r2(amt * pct / 100);
    $("splitPreview").innerHTML = '<div><b>' + rs(amt) + '</b><span>Customer pays ' + (mode === "aayuvaram" ? "AAYUVARAM" : "the brand") + '</span></div><div><b>' + rs(com) + '</b><span>Your ' + pct + '% commission</span></div><div><b>' + rs(r2(amt - com)) + '</b><span>Brand\'s share</span></div>';
  }
  setMode("aayuvaram");
  $("parseBtn").onclick = function () {
    var t = $("paste").value, er = $("parseErr"); er.textContent = "";
    if (!t.trim()) { er.textContent = "Paste a message first."; return; }
    var ref = (t.match(/(WEB-[A-Z0-9]+)/) || [])[1] || "";
    var lines = t.split(/\r?\n/).map(function (l) { return l.trim(); });
    var parsed = [], prefixes = {};
    lines.forEach(function (l) { var m = l.match(/^[•\-\*]\s*(.+?)\s*×\s*(\d+)\s*=\s*₹\s*([\d,\.]+)(?:\s*\[([A-Za-z0-9\-]+)\])?/); if (m) { var q = +m[2], line = num(m[3]); parsed.push({ name: m[1], qty: q, price: r2(line / q), sku: m[4] || "" }); if (m[4]) prefixes[m[4].split("-")[0].toUpperCase()] = 1; } });
    var ship = (t.match(/Shipping:\s*₹\s*([\d,\.]+)/) || [])[1], total = (t.match(/Total:\s*₹\s*([\d,\.]+)/) || [])[1];
    var di = lines.findIndex(function (l) { return /Deliver to/i.test(l); });
    if (di >= 0) {
      var blk = []; for (var i = di + 1; i < lines.length && lines[i]; i++) blk.push(lines[i]);
      if (blk[0]) $("cName").value = blk[0];
      if (blk[1]) $("cPhone").value = blk[1].replace(/[^\d]/g, "").replace(/^91(?=\d{10}$)/, "");
      if (blk[2]) $("cAddr").value = blk[2];
      if (blk[3]) { var cm = blk[3].match(/^(.*?),\s*(.*?)\s*[–-]\s*(\d{6})$/); if (cm) { $("cCity").value = cm[1]; $("cState").value = cm[2]; $("cPin").value = cm[3]; } else $("cCity").value = blk[3]; }
    }
    var note = (t.match(/Note:\s*(.+)/) || [])[1]; if (note) $("oNote").value = note;
    if (parsed.length) { items = parsed.map(function (p) { return { name: p.name, sku: p.sku, qty: p.qty, price: p.price }; }); renderItems(); }
    $("oShip").value = ship ? num(ship) : 0;
    if (total) { $("oTotal").value = num(total); $("oTotal").dataset.auto = "0"; }
    if (ref) { $("oWebRef").value = ref; $("oSource").value = "Website"; }
    var pk = Object.keys(prefixes);
    if (pk.length === 1) { var v = S.vendors.filter(function (x) { return (x.skuPrefix || "").toUpperCase() === pk[0]; })[0]; if (v) { $("oVendor").value = v.id; setMode("aayuvaram"); } }
    if (pk.length > 1) er.textContent = "This message has products from more than one brand (" + pk.join(", ") + "). Create one order per brand.";
    else if (!parsed.length && di < 0) er.textContent = "Couldn't read this message. Please fill in the form by hand.";
    preview();
  };
  $("createBtn").onclick = function () {
    var er = $("createErr"), btn = $("createBtn");
    var order = {
      vendorId: $("oVendor").value, mode: mode, source: $("oSource").value, webRef: $("oWebRef").value.trim(), shipping: num($("oShip").value), amount: billAmount(), note: $("oNote").value.trim(),
      items: items.filter(function (it) { return String(it.name).trim(); }).map(function (it) { return { name: it.name, sku: it.sku || "", qty: num(it.qty) || 1, price: num(it.price) }; }),
      customer: { name: $("cName").value, phone: $("cPhone").value, address: $("cAddr").value, city: $("cCity").value, state: $("cState").value, pin: $("cPin").value }
    };
    er.textContent = ""; btn.disabled = true;
    rest("POST", "/admin/orders", { order: order }).then(function (r) {
      btn.disabled = false;
      if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Couldn't create order."; return; }
      S.orders.unshift(r.order); renderAll(); showResult(r.order); resetForm();
    }, function () { btn.disabled = false; er.textContent = "Couldn't reach the Express backend. Try again."; });
  };
  function resetForm() { items = [{ name: "", qty: 1, price: "" }]; renderItems(); ["paste", "oWebRef", "cName", "cPhone", "cAddr", "cCity", "cState", "cPin", "oNote", "oTotal"].forEach(function (id) { $(id).value = ""; }); $("oShip").value = "0"; $("oTotal").dataset.auto = "1"; $("oSource").value = "WhatsApp"; preview(); }
  function showResult(o) {
    var c = $("resultCard");
    c.innerHTML = '<div style="margin-bottom:12px"><span class="idchip" style="font-size:16px">' + esc(o.orderId) + '</span></div>' + payCard(o, "resQr") +
      '<div class="actions" style="justify-content:center"><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(o.customer.phone, customerMsg(o))) + '">Send payment message on WhatsApp</a><button class="btn btn-out btn-sm" id="cpCust">Copy message</button></div>' +
      '<p class="tip">Screenshot the QR card (or long-press to save) and send it with the message.</p><div class="msg" id="custMsg"></div>' +
      '<p class="tip" style="margin-top:14px">When the money arrives, open the order and tap <strong>Mark paid</strong>.</p>';
    qr($("resQr"), upiLink(o)); $("custMsg").textContent = customerMsg(o);
    $("cpCust").onclick = function () { copy(customerMsg(o), this); };
  }

  /* ---------------- dashboard ---------------- */
  function renderDash() {
    var live = S.orders.filter(function (o) { return o.status !== "Cancelled"; });
    var paid = live.filter(function (o) { return ["Paid", "Sent to vendor", "Shipped", "Delivered"].indexOf(o.status) >= 0; });
    var del = live.filter(function (o) { return o.status === "Delivered"; });
    var sales = paid.reduce(function (s, o) { return s + o.amount; }, 0), com = del.reduce(function (s, o) { return s + o.commission; }, 0);
    var owe = 0, due = 0, by = {};
    S.vendors.forEach(function (v) { by[v.id] = { v: v, n: 0, sales: 0, com: 0, owe: 0, due: 0 }; });
    live.forEach(function (o) { if (!by[o.vendorId]) by[o.vendorId] = { v: { id: o.vendorId, name: o.vendorName }, n: 0, sales: 0, com: 0, owe: 0, due: 0 }; by[o.vendorId].n++; });
    del.forEach(function (o) { var b = by[o.vendorId]; b.sales += o.amount; b.com += o.commission; if (!o.settled) { if (o.collectedBy === "aayuvaram") { b.owe += o.vendorShare; owe += o.vendorShare; } else { b.due += o.commission; due += o.commission; } } });
    $("kOrders").textContent = live.length; $("kOrdersSub").textContent = live.filter(function (o) { return o.status === "Awaiting payment"; }).length + " awaiting payment";
    $("kSales").textContent = rs(sales); $("kSalesSub").textContent = paid.length + " paid orders";
    $("kCom").textContent = rs(com); $("kOwe").textContent = rs(owe); $("kDue").textContent = rs(due);
    $("settleTable").innerHTML = Object.keys(by).map(function (k) { var b = by[k], net = r2(b.owe - b.due); return '<tr><td>' + esc(b.v.name) + '</td><td class="num">' + b.n + '</td><td class="num">' + rs(b.sales) + '</td><td class="num">' + rs(b.com) + '</td><td class="num">' + rs(b.owe) + '</td><td class="num">' + rs(b.due) + '</td><td class="num"><strong>' + (net > 0 ? "You pay " + rs(net) : net < 0 ? "You receive " + rs(-net) : "—") + '</strong></td><td>' + ((net > 0 && b.v.upi) ? '<a class="btn btn-sm" style="margin-right:6px" href="' + esc(upiLink({ payeeUpi: b.v.upi, payeeName: b.v.reg || b.v.name, amount: net, orderId: "settlement " + b.v.name })) + '">Pay ' + rs(net) + ' by UPI</a>' : '') + ((b.owe || b.due) ? '<button class="btn btn-out btn-sm" data-settle="' + esc(k) + '">Mark settled</button>' : '') + '</td></tr>'; }).join("") || '<tr><td colspan="8" class="sub">No brands yet.</td></tr>';
    var ck = $("catalogKpis");
    if (ck) {
      var st = S.stats;
      if (st) {
        ck.innerHTML =
          '<div class="kpi"><span>Products</span><b>' + st.products.total + '</b><small>' + st.products.in_stock + ' in stock · ' + st.products.hidden + ' hidden</small></div>' +
          '<div class="kpi"><span>Out of stock</span><b>' + st.products.out_of_stock + '</b><small>' + st.products.visible + ' visible</small></div>' +
          '<div class="kpi"><span>Categories</span><b>' + st.categories.total + '</b><small>' + st.categories.active + ' active</small></div>' +
          '<div class="kpi"><span>Brands</span><b>' + st.vendors.total + '</b><small>' + st.vendors.active + ' active</small></div>' +
          '<div class="kpi"><span>Active admins</span><b>' + st.admins.total_active + '</b><small>signed access</small></div>';
      } else {
        ck.innerHTML = '<div class="kpi"><span>Products</span><b>' + S.products.length + '</b><small>total</small></div><div class="kpi"><span>Brands</span><b>' + S.vendors.length + '</b><small>total</small></div><div class="kpi"><span>Categories</span><b>' + S.categories.length + '</b><small>total</small></div>';
      }
    }
  }
  $("settleTable").addEventListener("click", async function (e) {
    var b = e.target.closest("[data-settle]"); if (!b) return;
    var vid = b.dataset.settle, n = S.orders.filter(function (o) { return o.vendorId === vid && o.status === "Delivered" && !o.settled; }).length, v = vendorById(vid) || { name: vid };
    if (!(await ask("Mark " + n + " delivered order(s) for " + v.name + " as settled?\n\nDo this only after the weekly transfer has been made."))) return;
    b.disabled = true;
    rest("POST", "/admin/orders/vendors/" + encodeURIComponent(vid) + "/settle", {}).then(function (r) {
      if (!r || !r.ok) ask((r && (r.error || r.message)) || "Couldn't settle orders.", true);
      load(true);
    }, function () { ask("Couldn't reach the Express backend.", true); b.disabled = false; });
  });

  /* ---------------- brands ---------------- */
  function inviteMsg(v, tempPass) {
    return "Hello " + (v.name || v.brand_name) + " team 🌿\n\nYour AAYUVARAM partner dashboard is ready. You'll see your orders, ship them and add tracking there, and see your weekly settlement.\n\nOpen: " + siteBase() + "vendor.html\nUsername: " + (v.username || "") + (tempPass ? "\nTemporary password: " + tempPass + "\n(You'll be asked to set your own password when you sign in.)" : "\nUse your partner password (ask us if you need a reset).") + "\n\nPlease keep these credentials private. Only your brand's orders are visible with them.";
  }
  function showVendorCreds(creds, whatsapp) {
    var msg = inviteMsg({ name: creds.brand_name, username: creds.username }, creds.temporaryPassword);
    dlg('<h2 style="font-family:Cormorant Garamond,serif;font-size:26px;color:var(--navy)">Partner credentials for ' + esc(creds.brand_name) + '</h2>' +
      '<p class="sub" style="margin-top:6px">Share this username and temporary password securely. They are shown only once.</p>' +
      '<div class="kv"><span>Dashboard</span><div>' + esc(siteBase() + "vendor.html") + '</div><span>Username</span><div><span class="code" style="padding:3px 8px">' + esc(creds.username) + '</span></div><span>Temporary password</span><div><span class="code" style="padding:3px 8px">' + esc(creds.temporaryPassword) + '</span></div></div>' +
      '<div class="actions" style="justify-content:flex-end;margin-top:14px">' +
      (whatsapp ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(whatsapp, msg)) + '">Send invite on WhatsApp</a>' : '') +
      '<button class="btn btn-out btn-sm" id="vcCopy">Copy invite</button>' +
      '<button class="btn btn-green btn-sm" id="vcDone">Done</button></div>');
    $("vcCopy").onclick = function () { copy(msg, this); };
    $("vcDone").onclick = closeDlg;
  }
  function resetVendorForm() {
    ["vId", "vName", "vPrefix", "vUpi", "vReg", "vWa", "vEmail"].forEach(function (x) { $(x).value = ""; });
    $("vCom").value = "14"; $("vMode").value = "aayuvaram"; $("vFormTitle").textContent = "Add / edit brand";
    if ($("cancelVendorEdit")) $("cancelVendorEdit").classList.add("hidden");
  }
  function renderVendors() {
    var sel = $("oVendor"), cur = sel.value;
    sel.innerHTML = S.vendors.length ? S.vendors.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.name) + '</option>'; }).join("") : '<option value="">Add a brand in Brands</option>';
    if (cur && vendorById(cur)) sel.value = cur;
    var q = ($("vSearch") ? $("vSearch").value : "").trim().toLowerCase();
    var list = S.vendors.filter(function (v) {
      return !q || (v.name + " " + (v.skuPrefix || "") + " " + (v.username || "") + " " + (v.email || "")).toLowerCase().indexOf(q) >= 0;
    });
    $("vtable").innerHTML = list.map(function (v) {
      return '<tr><td>' + esc(v.name) + '</td><td>' + esc(v.skuPrefix || "—") + '</td><td>' + (v.upi ? esc(v.upi) : '<span class="sub">—</span>') + '</td><td class="num">' + esc(v.commission) + '%</td><td><span class="pill ' + (v.isActive ? "s-del" : "s-cancel") + '">' + (v.isActive ? "Active" : "Inactive") + '</span></td><td>' +
        (v.username ? '<span class="code" style="padding:3px 8px;display:inline-block">' + esc(v.username) + '</span><div class="actions" style="margin-top:6px">' + (v.whatsapp ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(v.whatsapp, inviteMsg(v))) + '">Send invite</a>' : '') + '<button class="btn btn-out btn-sm" data-inv="' + esc(v.id) + '">Copy invite</button><button class="btn btn-out btn-sm" data-code="' + esc(v.id) + '">Reset password</button></div>' : '<button class="btn btn-green btn-sm" data-code="' + esc(v.id) + '">Generate login</button>') +
        '</td><td><div class="actions" style="margin:0"><button class="btn btn-out btn-sm" data-edit="' + esc(v.id) + '">Edit</button><button class="btn btn-out btn-sm" data-toggle="' + esc(v.id) + '">' + (v.isActive ? "Disable" : "Enable") + '</button></div></td></tr>';
    }).join("") || '<tr><td colspan="7" class="sub">' + (q ? 'No matching brands.' : 'No brands yet. Products → “Sync products from website” adds them.') + '</td></tr>';
  }
  if ($("vSearch")) $("vSearch").addEventListener("input", renderVendors);
  if ($("cancelVendorEdit")) $("cancelVendorEdit").onclick = resetVendorForm;
  $("vtable").addEventListener("click", async function (e) {
    var ed = e.target.closest("[data-edit]"), cd = e.target.closest("[data-code]"), inv = e.target.closest("[data-inv]"), tg = e.target.closest("[data-toggle]");
    if (ed) { var v = vendorById(ed.dataset.edit); $("vId").value = v.id; $("vName").value = v.name; $("vPrefix").value = v.skuPrefix || ""; $("vCom").value = v.commission; $("vUpi").value = v.upi || ""; $("vReg").value = v.reg || ""; $("vMode").value = v.mode || "aayuvaram"; $("vWa").value = v.whatsapp || ""; $("vEmail").value = v.email || ""; $("vFormTitle").textContent = "Edit " + v.name; if ($("cancelVendorEdit")) $("cancelVendorEdit").classList.remove("hidden"); $("vName").scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (inv) copy(inviteMsg(vendorById(inv.dataset.inv)), inv);
    if (cd) {
      var vv = vendorById(cd.dataset.code);
      dlg('<h2 style="font-family:Cormorant Garamond,serif;font-size:26px;color:var(--navy)">Reset password for ' + esc(vv.name) + '</h2>' +
        '<p class="sub" style="margin-top:6px">Their current password and active sessions will stop working immediately. Leave blank to auto-generate a secure temporary password.</p>' +
        '<label for="vrPass">Custom temporary password (optional, 8+ chars)</label><input id="vrPass" type="text" placeholder="Leave blank to auto-generate">' +
        '<div class="actions" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-out btn-sm" id="vrCancel">Cancel</button><button class="btn btn-green btn-sm" id="vrConfirm">Reset password</button></div>' +
        '<p class="err" id="vrErr"></p>');
      $("vrCancel").onclick = closeDlg;
      $("vrConfirm").onclick = function () {
        var np = $("vrPass").value.trim(), er = $("vrErr");
        er.textContent = "";
        if (np && np.length < 8) { er.textContent = "Password must be at least 8 characters."; return; }
        $("vrConfirm").disabled = true;
        rest("PATCH", "/vendors/admin/" + encodeURIComponent(vv.id) + "/reset-password", np ? { newPassword: np } : {}).then(function (r) {
          if (!r || !r.ok) {
            $("vrConfirm").disabled = false;
            er.textContent = (r && (r.error || r.message)) || "Couldn't reset password.";
            return;
          }
          if (r.vendor && r.vendor.temporaryPassword) {
            showVendorCreds(r.vendor, vv.whatsapp);
          } else {
            showVendorCreds({ brand_name: r.vendor.brand_name, username: r.vendor.username, temporaryPassword: np }, vv.whatsapp);
          }
          load(true);
        }, function () { $("vrConfirm").disabled = false; er.textContent = "Couldn't reach the Express backend."; });
      };
    }
    if (tg) {
      var tv = vendorById(tg.dataset.toggle);
      if (!(await ask((tv.isActive ? "Disable " : "Enable ") + tv.name + "?"))) return;
      tg.disabled = true;
      rest("PATCH", "/vendors/admin/" + encodeURIComponent(tv.id) + "/status", { is_active: !tv.isActive }).then(function (r) {
        tg.disabled = false;
        if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Couldn't update brand status.", true); return; }
        load(true);
      }, function () { tg.disabled = false; ask("Couldn't reach the Express backend.", true); });
    }
  });
  $("saveVendor").onclick = async function () {
    var er = $("vErr"), id = $("vId").value, ex = id ? vendorById(id) : null, u = $("vUpi").value.trim();
    var waNum = $("vWa").value.trim();
    var emailVal = $("vEmail").value.trim();
    var payload = {
      brand_name: $("vName").value.trim(),
      sku_prefix: $("vPrefix").value.trim() || null,
      commission_percent: Number($("vCom").value) || 0,
      upi_id: u || null,
      bank_account_name: $("vReg").value.trim() || null,
      whatsapp: waNum || null,
      email: emailVal || null
    };
    if (ex && ex.upi && u && ex.upi !== u && !(await ask("You're changing " + ex.name + "'s UPI ID from " + ex.upi + " to " + u + ".\n\nHave you confirmed this by PHONING the brand on their known number?"))) return;
    er.textContent = ""; $("saveVendor").disabled = true;
    var req = id
      ? rest("PATCH", "/vendors/admin/" + encodeURIComponent(id), payload)
      : rest("POST", "/vendors/admin/create", payload);
    req.then(function (r) {
      $("saveVendor").disabled = false;
      if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Couldn't save brand."; return; }
      resetVendorForm();
      er.className = "okmsg"; er.textContent = "Saved ✓"; setTimeout(function () { er.className = "err"; er.textContent = ""; }, 2000);
      if (!id && r.vendor && r.vendor.temporaryPassword) {
        showVendorCreds(r.vendor, waNum);
      }
      load(true);
    }, function () { $("saveVendor").disabled = false; er.textContent = "Couldn't reach the Express backend."; });
  };

  /* ---------------- products ---------------- */
  function productById(id) { return S.products.filter(function (x) { return String(x.id) === String(id); })[0]; }
  function renderProductSelects() {
    var vf = $("pVendorFilter"), cf = $("pCatFilter"), pv = $("pVendor"), pc = $("pCategory");
    if (vf) {
      var curVf = vf.value;
      vf.innerHTML = '<option value="">All brands</option>' + S.vendors.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.name) + '</option>'; }).join("");
      vf.value = curVf;
    }
    if (cf) {
      var curCf = cf.value;
      cf.innerHTML = '<option value="">All categories</option>' + S.categories.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join("");
      cf.value = curCf;
    }
    if (pv) {
      var curPv = pv.value;
      pv.innerHTML = S.vendors.length ? S.vendors.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.name) + (v.isActive ? '' : ' (inactive)') + '</option>'; }).join("") : '<option value="">Add a brand first</option>';
      if (curPv && vendorById(curPv)) pv.value = curPv;
    }
    if (pc) {
      var curPc = pc.value;
      pc.innerHTML = '<option value="">None</option>' + S.categories.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.is_active ? '' : ' (inactive)') + '</option>'; }).join("");
      if (curPc && categoryById(curPc)) pc.value = curPc;
    }
  }
  var ALLOWED_IMG_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
  var MAX_IMG_BYTES = 5 * 1024 * 1024;
  function getProductThumb(p) {
    if (!p || !p.media) return "";
    if (p.media.thumbnail && p.media.thumbnail.url) return p.media.thumbnail.url;
    if (p.media.main && p.media.main.url) return p.media.main.url;
    if (Array.isArray(p.media.gallery) && p.media.gallery.length) {
      var g0 = p.media.gallery[0];
      return typeof g0 === "string" ? g0 : (g0 && g0.url) || "";
    }
    return "";
  }
  function validateSelectedImages(fileList, maxCount) {
    var cap = maxCount || 10;
    if (!fileList || !fileList.length) return { ok: true, files: [] };
    if (fileList.length > cap) return { ok: false, error: "You can upload a maximum of " + cap + " image(s) at a time." };
    var files = [];
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      if (ALLOWED_IMG_TYPES.indexOf(f.type) < 0) {
        return { ok: false, error: f.name + ": Only JPEG, PNG, WebP and AVIF images are allowed." };
      }
      if (f.size > MAX_IMG_BYTES) {
        return { ok: false, error: f.name + ": Image must be 5 MB or smaller." };
      }
      files.push(f);
    }
    return { ok: true, files: files };
  }
  function renderSelectedThumbPreview() {
    var box = $("pThumbSelected"), inp = $("pThumbFile"), er = $("pThumbErr");
    if (!box || !inp) return;
    if (er) { er.className = "err"; er.textContent = ""; }
    var v = validateSelectedImages(inp.files, 1);
    if (!v.ok) { if (er) er.textContent = v.error; box.innerHTML = ""; return; }
    box.innerHTML = v.files.map(function (f) {
      return '<div style="text-align:center"><img src="' + esc(URL.createObjectURL(f)) + '" alt="" style="width:68px;height:68px;object-fit:cover;border-radius:10px;border:1px solid var(--gold);display:block"><span class="sub" style="font-size:10px">' + esc(f.name.slice(0, 12)) + '</span></div>';
    }).join("");
  }
  function renderSelectedImagePreviews() {
    var box = $("pImgSelected"), inp = $("pImages"), er = $("pImgErr");
    if (!box || !inp) return;
    if (er) { er.className = "err"; er.textContent = ""; }
    var v = validateSelectedImages(inp.files, 10);
    if (!v.ok) {
      if (er) er.textContent = v.error;
      box.innerHTML = "";
      return;
    }
    box.innerHTML = v.files.map(function (f) {
      var url = URL.createObjectURL(f);
      return '<div style="text-align:center"><img src="' + esc(url) + '" alt="" style="width:68px;height:68px;object-fit:cover;border-radius:10px;border:1px solid var(--gold);display:block"><span class="sub" style="font-size:10px">' + esc(f.name.slice(0, 12)) + '</span></div>';
    }).join("");
  }
  function uploadThumbnailForProduct(productId, file) {
    var fd = new FormData();
    fd.append("thumbnail", file);
    return upload("/products/" + encodeURIComponent(productId) + "/thumbnail", fd);
  }
  function uploadImagesForProduct(productId, files) {
    var fd = new FormData();
    for (var i = 0; i < files.length; i++) fd.append("images", files[i]);
    return upload("/products/" + encodeURIComponent(productId) + "/images", fd);
  }
  function renderProductImages(p) {
    var tbox = $("pThumbPreview");
    if (tbox) {
      var tUrl = p && p.media && ((p.media.thumbnail && p.media.thumbnail.url) || (p.media.main && p.media.main.url));
      tbox.innerHTML = tUrl
        ? '<a href="' + esc(tUrl) + '" target="_blank" rel="noopener" style="display:inline-block;border:1px solid var(--line);border-radius:10px;overflow:hidden"><img src="' + esc(tUrl) + '" alt="" style="width:68px;height:68px;object-fit:cover;display:block"></a>'
        : (p ? '<span class="sub">No thumbnail uploaded yet.</span>' : '');
    }
    var box = $("pImgPreview"); if (!box) return;
    var gallery = (p && p.media && Array.isArray(p.media.gallery)) ? p.media.gallery : [];
    box.innerHTML = gallery.map(function (img) {
      var url = typeof img === "string" ? img : (img && img.url);
      if (!url) return "";
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener" style="display:inline-block;border:1px solid var(--line);border-radius:10px;overflow:hidden"><img src="' + esc(url) + '" alt="" style="width:68px;height:68px;object-fit:cover;display:block"></a>';
    }).join("") || (p ? '<span class="sub">No gallery images uploaded yet.</span>' : '');
  }
  function resetProductForm() {
    if (!$("pId")) return;
    ["pId", "pSku", "pName", "pPrice", "pMrp", "pSize", "pQty", "pBrand", "pShelf", "pShort", "pIngredients", "pHowto", "pCaution", "pImages", "pThumbFile"].forEach(function (id) { if ($(id)) $(id).value = ""; });
    if ($("pNeed")) $("pNeed").value = "";
    if ($("pTier")) $("pTier").value = "";
    if ($("pCategory")) $("pCategory").value = "";
    if ($("pInStock")) $("pInStock").checked = true;
    if ($("pHidden")) $("pHidden").checked = false;
    if ($("pTested")) $("pTested").checked = false;
    $("pFormTitle").textContent = "Add new product";
    if ($("cancelProductEdit")) $("cancelProductEdit").classList.add("hidden");
    if ($("hideProductBtn")) $("hideProductBtn").classList.add("hidden");
    if ($("uploadThumbBtn")) $("uploadThumbBtn").classList.add("hidden");
    if ($("uploadImagesBtn")) $("uploadImagesBtn").classList.add("hidden");
    if ($("pImgWrap")) $("pImgWrap").classList.remove("hidden");
    if ($("pThumbErr")) { $("pThumbErr").className = "err"; $("pThumbErr").textContent = ""; }
    if ($("pThumbSelected")) $("pThumbSelected").innerHTML = "";
    if ($("pThumbPreview")) $("pThumbPreview").innerHTML = "";
    if ($("pImgErr")) { $("pImgErr").className = "err"; $("pImgErr").textContent = ""; }
    if ($("pImgSelected")) $("pImgSelected").innerHTML = "";
    if ($("pImgPreview")) $("pImgPreview").innerHTML = "";
    if ($("pFormErr")) { $("pFormErr").className = "err"; $("pFormErr").textContent = ""; }
  }
  function editProductForm(p) {
    if (!p || !$("pId")) return;
    renderProductSelects();
    $("pId").value = p.id;
    $("pSku").value = p.sku || "";
    $("pName").value = p.name || "";
    $("pVendor").value = p.vendorId || "";
    $("pCategory").value = p.categoryId || "";
    $("pPrice").value = p.price != null ? p.price : "";
    $("pMrp").value = p.mrp !== "" && p.mrp != null ? p.mrp : "";
    $("pSize").value = p.size || "";
    $("pQty").value = p.quantity !== "" && p.quantity != null ? p.quantity : "";
    $("pBrand").value = p.brand || "";
    $("pNeed").value = p.need || "";
    $("pTier").value = p.tier || "";
    $("pShelf").value = p.shelfLife || "";
    $("pShort").value = p.shortDescription || "";
    $("pIngredients").value = p.ingredients || "";
    $("pHowto").value = p.howToUse || "";
    $("pCaution").value = p.caution || "";
    $("pInStock").checked = !!p.inStock;
    $("pHidden").checked = !!p.hidden;
    $("pTested").checked = !!p.tested;
    if ($("pThumbFile")) $("pThumbFile").value = "";
    $("pImages").value = "";
    $("pFormTitle").textContent = "Edit " + p.name;
    $("cancelProductEdit").classList.remove("hidden");
    if ($("hideProductBtn")) $("hideProductBtn").classList.remove("hidden");
    if ($("uploadThumbBtn")) $("uploadThumbBtn").classList.remove("hidden");
    if ($("uploadImagesBtn")) $("uploadImagesBtn").classList.remove("hidden");
    $("pImgWrap").classList.remove("hidden");
    if ($("pThumbErr")) $("pThumbErr").textContent = "";
    if ($("pThumbSelected")) $("pThumbSelected").innerHTML = "";
    $("pImgErr").textContent = "";
    if ($("pImgSelected")) $("pImgSelected").innerHTML = "";
    renderProductImages(p);
    $("pFormCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function renderProducts() {
    renderProductSelects();
    var q = $("pSearch").value.trim().toLowerCase(), local = {};
    var vf = $("pVendorFilter") ? $("pVendorFilter").value : "";
    var cf = $("pCatFilter") ? $("pCatFilter").value : "";
    CAT.forEach(function (p) { local[p.sku] = p; });
    var list = S.products.filter(function (p) {
      return (!q || (p.sku + " " + p.name).toLowerCase().indexOf(q) >= 0) &&
        (!vf || p.vendorId === vf) &&
        (!cf || p.categoryId === cf);
    });
    var missing = CAT.filter(function (p) { return !S.products.some(function (x) { return x.sku === p.sku; }); }).length;
    $("pErr").className = missing ? "err" : "okmsg"; $("pErr").textContent = missing ? missing + " product(s) on the website aren't in the database yet. Tap “Sync products from website”." : (S.products.length ? "✓ All " + S.products.length + " website products are connected." : "");
    $("plist").innerHTML = list.map(function (p) {
      var lp = local[p.sku], v = vendorById(p.vendorId), thumb = getProductThumb(p);
      var imgHtml = thumb ? '<img src="' + esc(thumb) + '" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--line);flex:none">' : '<span style="width:40px;height:40px;border-radius:8px;border:1px dashed var(--line);display:inline-flex;align-items:center;justify-content:center;font-size:10px;color:var(--muted);flex:none">No img</span>';
      return '<div class="prow2"><div class="nm" style="display:flex;align-items:center;gap:10px">' + imgHtml + '<div><b>' + esc(p.name) + '</b><span>' + esc(p.sku) + (v ? ' · ' + esc(v.name) : '') + ((lp && lp.size) || p.size ? ' · ' + esc((lp && lp.size) || p.size) : '') + '</span></div></div><input data-pp="' + esc(p.sku) + '" inputmode="decimal" value="' + esc(p.price) + '" aria-label="Price"><label class="chk"><input type="checkbox" data-ps="' + esc(p.sku) + '"' + (p.inStock ? ' checked' : '') + '> In stock</label><label class="chk"><input type="checkbox" data-ph="' + esc(p.sku) + '"' + (p.hidden ? ' checked' : '') + '> Hide</label><div class="actions" style="margin:0;flex-wrap:nowrap"><button class="btn btn-out btn-sm" data-psave="' + esc(p.sku) + '">Save</button><button class="btn btn-out btn-sm" data-pedit="' + esc(p.id) + '">Edit</button></div></div>';
    }).join("") || '<p class="sub">No products found.</p>';
  }
  $("pSearch").addEventListener("input", renderProducts);
  if ($("pVendorFilter")) $("pVendorFilter").addEventListener("change", renderProducts);
  if ($("pCatFilter")) $("pCatFilter").addEventListener("change", renderProducts);
  if ($("pThumbFile")) $("pThumbFile").addEventListener("change", renderSelectedThumbPreview);
  if ($("pImages")) $("pImages").addEventListener("change", renderSelectedImagePreviews);
  if ($("newProductBtn")) $("newProductBtn").onclick = function () { resetProductForm(); $("pFormCard").scrollIntoView({ behavior: "smooth", block: "start" }); $("pSku").focus(); };
  if ($("cancelProductEdit")) $("cancelProductEdit").onclick = resetProductForm;
  if ($("hideProductBtn")) {
    $("hideProductBtn").onclick = async function () {
      var id = $("pId").value, p = productById(id);
      if (!id || !p) return;
      if (!(await ask("Hide \"" + p.name + "\" from the website?"))) return;
      $("hideProductBtn").disabled = true;
      rest("DELETE", "/products/" + encodeURIComponent(id)).then(function (r) {
        $("hideProductBtn").disabled = false;
        if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Couldn't hide product.", true); return; }
        $("pHidden").checked = true;
        p.hidden = true;
        renderProducts();
        $("pFormErr").className = "okmsg";
        $("pFormErr").textContent = "Product hidden ✓";
      }, function () { $("hideProductBtn").disabled = false; ask("Couldn't reach the Express backend.", true); });
    };
  }
  if ($("saveProduct")) {
    $("saveProduct").onclick = function () {
      var er = $("pFormErr"), btn = $("saveProduct"), id = $("pId").value;
      var sku = $("pSku").value.trim(), name = $("pName").value.trim(), vendorId = $("pVendor").value;
      var priceRaw = $("pPrice").value.trim(), mrpRaw = $("pMrp").value.trim(), qtyRaw = $("pQty").value.trim();
      er.className = "err"; er.textContent = "";
      if (sku.length < 2) { er.textContent = "Enter a valid SKU (2+ characters)."; return; }
      if (name.length < 2) { er.textContent = "Enter a product name."; return; }
      if (!vendorId) { er.textContent = "Select a brand / vendor."; return; }
      if (priceRaw === "" || isNaN(Number(priceRaw)) || Number(priceRaw) < 0) { er.textContent = "Enter a valid price (₹)."; return; }
      var thumbCheck = validateSelectedImages($("pThumbFile") ? $("pThumbFile").files : null, 1);
      if (!thumbCheck.ok) { er.textContent = thumbCheck.error; return; }
      var imgCheck = validateSelectedImages($("pImages") ? $("pImages").files : null, 10);
      if (!imgCheck.ok) { er.textContent = imgCheck.error; return; }
      var payload = {
        sku: sku,
        name: name,
        vendor_id: vendorId,
        category_id: $("pCategory").value || null,
        price: Number(priceRaw),
        mrp: mrpRaw !== "" ? Number(mrpRaw) : null,
        size: $("pSize").value.trim() || null,
        quantity: qtyRaw !== "" ? Math.max(0, Number.parseInt(qtyRaw, 10) || 0) : null,
        brand: $("pBrand").value.trim() || null,
        need: $("pNeed").value || null,
        tier: $("pTier").value || null,
        shelf_life: $("pShelf").value.trim() || null,
        short_description: $("pShort").value.trim() || null,
        ingredients: $("pIngredients").value.trim() || null,
        how_to_use: $("pHowto").value.trim() || null,
        caution: $("pCaution").value.trim() || null,
        in_stock: $("pInStock").checked,
        is_hidden: $("pHidden").checked,
        tested: $("pTested").checked
      };
      var hasUploads = thumbCheck.files.length > 0 || imgCheck.files.length > 0;
      btn.disabled = true;
      btn.textContent = hasUploads ? "Saving & uploading media…" : "Saving…";
      var req = id
        ? rest("PATCH", "/products/" + encodeURIComponent(id), payload)
        : rest("POST", "/products", payload);
      req.then(function (r) {
        if (!r || !r.ok) {
          btn.disabled = false; btn.textContent = "Save product";
          er.textContent = (r && (r.error || r.message)) || "Couldn't save product.";
          return;
        }
        var targetId = id || (r.product && r.product.id);
        if (hasUploads && targetId) {
          var jobs = [];
          if (thumbCheck.files.length) jobs.push(uploadThumbnailForProduct(targetId, thumbCheck.files[0]));
          if (imgCheck.files.length) jobs.push(uploadImagesForProduct(targetId, imgCheck.files));
          return Promise.all(jobs).then(function (results) {
            btn.disabled = false; btn.textContent = "Save product";
            var failed = results.filter(function (x) { return !x || !x.ok; })[0];
            if (failed) {
              er.className = "err";
              er.textContent = "Product saved, but media upload failed: " + ((failed && (failed.error || failed.message)) || "Upload error");
              if (!id && r.product) editProductForm(mapProduct(r.product));
              load(true);
              return;
            }
            var latest = results[results.length - 1];
            er.className = "okmsg";
            er.textContent = (id ? "Product updated" : "Product created") + " & media uploaded ✓";
            setTimeout(function () { er.className = "err"; er.textContent = ""; }, 3000);
            if (!id) resetProductForm();
            else {
              if ($("pThumbFile")) $("pThumbFile").value = "";
              if ($("pThumbSelected")) $("pThumbSelected").innerHTML = "";
              $("pImages").value = "";
              if ($("pImgSelected")) $("pImgSelected").innerHTML = "";
              if (latest && latest.product) renderProductImages(mapProduct(latest.product));
            }
            load(true);
          }, function () {
            btn.disabled = false; btn.textContent = "Save product";
            er.textContent = "Product saved, but couldn't upload media.";
            if (!id && r.product) editProductForm(mapProduct(r.product));
            load(true);
          });
        }
        btn.disabled = false; btn.textContent = "Save product";
        er.className = "okmsg"; er.textContent = id ? "Product updated ✓" : "Product created ✓";
        setTimeout(function () { er.className = "err"; er.textContent = ""; }, 2500);
        if (!id) resetProductForm();
        load(true);
      }, function () { btn.disabled = false; btn.textContent = "Save product"; er.textContent = "Couldn't reach the Express backend."; });
    };
  }
  if ($("uploadThumbBtn")) {
    $("uploadThumbBtn").onclick = function () {
      var id = $("pId").value, inp = $("pThumbFile"), er = $("pThumbErr"), btn = $("uploadThumbBtn");
      er.className = "err"; er.textContent = "";
      if (!id) { er.textContent = "Save the product first before uploading thumbnail."; return; }
      var v = validateSelectedImages(inp.files, 1);
      if (!v.ok) { er.textContent = v.error; return; }
      if (!v.files.length) { er.textContent = "Choose a thumbnail image file."; return; }
      btn.disabled = true; btn.textContent = "Uploading…";
      uploadThumbnailForProduct(id, v.files[0]).then(function (r) {
        btn.disabled = false; btn.textContent = "Upload thumbnail";
        if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Upload failed."; return; }
        inp.value = "";
        if ($("pThumbSelected")) $("pThumbSelected").innerHTML = "";
        var updated = r.product ? mapProduct(r.product) : null;
        if (updated) {
          var idx = S.products.findIndex(function (x) { return x.id === updated.id; });
          if (idx >= 0) S.products[idx] = updated;
          renderProductImages(updated);
          renderProducts();
        }
        er.className = "okmsg"; er.textContent = "Thumbnail uploaded ✓";
      }, function () {
        btn.disabled = false; btn.textContent = "Upload thumbnail";
        er.textContent = "Couldn't reach the Express backend.";
      });
    };
  }
  if ($("uploadImagesBtn")) {
    $("uploadImagesBtn").onclick = function () {
      var id = $("pId").value, inp = $("pImages"), er = $("pImgErr"), btn = $("uploadImagesBtn");
      er.className = "err"; er.textContent = "";
      if (!id) { er.textContent = "Save the product first before uploading images."; return; }
      var v = validateSelectedImages(inp.files, 10);
      if (!v.ok) { er.textContent = v.error; return; }
      if (!v.files.length) { er.textContent = "Choose at least one image file."; return; }
      btn.disabled = true; btn.textContent = "Uploading…";
      uploadImagesForProduct(id, v.files).then(function (r) {
        btn.disabled = false; btn.textContent = "Upload gallery";
        if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Upload failed."; return; }
        inp.value = "";
        if ($("pImgSelected")) $("pImgSelected").innerHTML = "";
        var updated = r.product ? mapProduct(r.product) : null;
        if (updated) {
          var idx = S.products.findIndex(function (x) { return x.id === updated.id; });
          if (idx >= 0) S.products[idx] = updated;
          renderProductImages(updated);
          renderProducts();
        }
        er.className = "okmsg"; er.textContent = "Gallery uploaded ✓";
      }, function () {
        btn.disabled = false; btn.textContent = "Upload gallery";
        er.textContent = "Couldn't reach the Express backend.";
      });
    };
  }
  $("plist").addEventListener("change", function (e) {
    var cb = e.target.closest("[data-ps],[data-ph]"); if (!cb) return;
    var sku = cb.getAttribute("data-ps") || cb.getAttribute("data-ph");
    var p = S.products.filter(function (x) { return x.sku === sku; })[0]; if (!p) return;
    var row = cb.closest(".prow2"), btn = row ? row.querySelector("[data-psave]") : null;
    var isStock = cb.hasAttribute("data-ps");
    var payload = isStock ? { in_stock: cb.checked } : { is_hidden: cb.checked };
    var endpoint = isStock
      ? "/products/" + encodeURIComponent(p.id) + "/stock"
      : "/products/" + encodeURIComponent(p.id);
    cb.disabled = true;
    if (btn) { btn.disabled = true; btn.textContent = "Saving…"; }
    rest("PATCH", endpoint, payload).then(function (r) {
      cb.disabled = false;
      if (btn) btn.disabled = false;
      if (!r || !r.ok) {
        cb.checked = !cb.checked;
        if (btn) btn.textContent = "Save";
        ask((r && (r.error || r.message)) || "Couldn't update product status.", true);
        return;
      }
      if (isStock) p.inStock = cb.checked; else p.hidden = cb.checked;
      if (btn) { btn.textContent = "Saved ✓"; setTimeout(function () { btn.textContent = "Save"; }, 1500); }
    }, function () {
      cb.disabled = false;
      cb.checked = !cb.checked;
      if (btn) { btn.disabled = false; btn.textContent = "Save"; }
      ask("Couldn't reach the Express backend.", true);
    });
  });
  $("plist").addEventListener("click", function (e) {
    var ed = e.target.closest("[data-pedit]");
    if (ed) { editProductForm(productById(ed.dataset.pedit)); return; }
    var b = e.target.closest("[data-psave]"); if (!b) return;
    var sku = b.dataset.psave, f = function (a) { return $("plist").querySelector("[" + a + '="' + sku + '"]'); };
    var p = S.products.filter(function (x) { return x.sku === sku; })[0]; if (!p) return;
    var prod = { price: num(f("data-pp").value), in_stock: f("data-ps").checked, is_hidden: f("data-ph").checked };
    b.disabled = true;
    rest("PATCH", "/products/" + encodeURIComponent(p.id), prod).then(function (r) {
      b.disabled = false; if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Couldn't save product.", true); return; }
      p.price = prod.price; p.inStock = prod.in_stock; p.hidden = prod.is_hidden;
      b.textContent = "Saved ✓"; setTimeout(function () { b.textContent = "Save"; }, 1500);
    }, function () { b.disabled = false; ask("Couldn't reach the Express backend.", true); });
  });
  $("syncBtn").onclick = function () {
    var b = $("syncBtn"), brands = {};
    Object.keys(BR).forEach(function (k) { var br = BR[k]; brands[k] = { name: br.name, legal: br.legal || "", prefix: br.prefix || "", commission: br.commission }; });
    var prods = CAT.map(function (p) { return { sku: p.sku, name: p.name, vendorId: p.brand, brand: (BR[p.brand] && BR[p.brand].name) || p.brand, size: p.size || "", price: p.price, mrp: p.mrp || null, tier: p.tier || "", need: p.need || "" }; });
    b.disabled = true; b.textContent = "Syncing…";
    rest("POST", "/products/admin/sync", { products: prods, brands: brands }).then(function (r) {
      b.disabled = false; b.textContent = "Sync products from website";
      if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Sync failed.", true); return; }
      var msg = "Done ✓ " + r.added + " new product(s) added" + (r.brandsAdded ? " and " + r.brandsAdded + " new brand(s)" : "") + ". Prices you already changed were kept.";
      if (r.createdVendors && r.createdVendors.length) {
        msg += "\n\nNew partner credentials:\n" + r.createdVendors.map(function (cv) { return cv.brand_name + ": " + cv.username + " / " + cv.temporaryPassword; }).join("\n");
      }
      ask(msg, true);
      load(true);
    }, function () { b.disabled = false; b.textContent = "Sync products from website"; ask("Couldn't reach the Express backend.", true); });
  };

  /* ---------------- categories ---------------- */
  function resetCatForm() {
    if (!$("catId")) return;
    ["catId", "catName", "catSlug", "catImage", "catDesc"].forEach(function (id) { $(id).value = ""; });
    $("catSort").value = "0";
    $("catFormTitle").textContent = "Add category";
    $("cancelCatEdit").classList.add("hidden");
  }
  function renderCategories() {
    var tb = $("catTable"); if (!tb) return;
    if ($("catEmpty")) $("catEmpty").classList.toggle("hidden", S.categories.length > 0);
    tb.innerHTML = S.categories.map(function (c) {
      return '<tr><td><strong>' + esc(c.name) + '</strong>' + (c.description ? '<br><span class="sub">' + esc(c.description) + '</span>' : '') + '</td><td><span class="code" style="padding:2px 6px">' + esc(c.slug) + '</span></td><td class="num">' + (c.product_count || 0) + '</td><td class="num">' + (c.sort_order || 0) + '</td><td><span class="pill ' + (c.is_active ? "s-del" : "s-cancel") + '">' + (c.is_active ? "Active" : "Inactive") + '</span></td><td><div class="actions" style="margin:0"><button class="btn btn-out btn-sm" data-cedit="' + esc(c.id) + '">Edit</button><button class="btn btn-out btn-sm" data-ctoggle="' + esc(c.id) + '">' + (c.is_active ? "Disable" : "Enable") + '</button></div></td></tr>';
    }).join("");
  }
  if ($("catName")) {
    $("catName").addEventListener("input", function () {
      if ($("catId").value) return;
      $("catSlug").value = $("catName").value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    });
  }
  if ($("cancelCatEdit")) $("cancelCatEdit").onclick = resetCatForm;
  if ($("catTable")) {
    $("catTable").addEventListener("click", async function (e) {
      var ed = e.target.closest("[data-cedit]"), tg = e.target.closest("[data-ctoggle]");
      if (ed) {
        var c = categoryById(ed.dataset.cedit); if (!c) return;
        $("catId").value = c.id;
        $("catName").value = c.name || "";
        $("catSlug").value = c.slug || "";
        $("catSort").value = c.sort_order || 0;
        $("catImage").value = c.image || "";
        $("catDesc").value = c.description || "";
        $("catFormTitle").textContent = "Edit " + c.name;
        $("cancelCatEdit").classList.remove("hidden");
        $("catName").scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (tg) {
        var tc = categoryById(tg.dataset.ctoggle); if (!tc) return;
        if (!(await ask((tc.is_active ? "Disable " : "Enable ") + tc.name + "?"))) return;
        tg.disabled = true;
        rest("PATCH", "/admin/categories/" + encodeURIComponent(tc.id) + "/status", { is_active: !tc.is_active }).then(function (r) {
          tg.disabled = false;
          if (!r || !r.ok) { ask((r && (r.error || r.message)) || "Couldn't update category status.", true); return; }
          load(true);
        }, function () { tg.disabled = false; ask("Couldn't reach the Express backend.", true); });
      }
    });
  }
  if ($("saveCat")) {
    $("saveCat").onclick = function () {
      var er = $("catErr"), id = $("catId").value, btn = $("saveCat");
      var name = $("catName").value.trim(), slug = $("catSlug").value.trim().toLowerCase();
      er.className = "err"; er.textContent = "";
      if (name.length < 2) { er.textContent = "Enter a category name."; return; }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { er.textContent = "Slug must contain lowercase letters, numbers and hyphens only."; return; }
      var payload = {
        name: name,
        slug: slug,
        sort_order: Math.max(0, Number.parseInt($("catSort").value, 10) || 0),
        image: $("catImage").value.trim() || null,
        description: $("catDesc").value.trim() || null
      };
      btn.disabled = true;
      var req = id
        ? rest("PATCH", "/admin/categories/" + encodeURIComponent(id), payload)
        : rest("POST", "/admin/categories", payload);
      req.then(function (r) {
        btn.disabled = false;
        if (!r || !r.ok) { er.textContent = (r && (r.error || r.message)) || "Couldn't save category."; return; }
        resetCatForm();
        er.className = "okmsg"; er.textContent = "Saved ✓"; setTimeout(function () { er.className = "err"; er.textContent = ""; }, 2000);
        load(true);
      }, function () { btn.disabled = false; er.textContent = "Couldn't reach the Express backend."; });
    };
  }

  /* ---------------- settings ---------------- */
  function renderSettings() {
    var s = S.settings, m = { sUpi: "upi", sName: "payeeName", sWa: "whatsapp", sFree: "freeShipAbove", sFee: "shipFee", sMode: "payMode", sMail: "notifyEmail", sPrefix: "prefix" };
    Object.keys(m).forEach(function (id) { if (document.activeElement !== $(id)) $(id).value = s[m[id]] == null ? "" : s[m[id]]; });
    $("nextIdPreview").textContent = S.nextId || "";
  }
  $("saveSettings").onclick = async function () {
    var er = $("sErr"), u = $("sUpi").value.trim();
    if (u && !UPI_RE.test(u)) { er.textContent = "Enter a valid UPI ID (name@bank)."; return; }
    if (S.settings.upi && S.settings.upi !== u && !(await ask("Change AAYUVARAM's receiving UPI ID from " + S.settings.upi + " to " + (u || "(empty)") + "?"))) return;
    var data = { upi: u, payeeName: $("sName").value, whatsapp: $("sWa").value.replace(/\D/g, ""), freeShipAbove: num($("sFree").value), shipFee: num($("sFee").value), payMode: $("sMode").value, notifyEmail: $("sMail").value.trim(), prefix: $("sPrefix").value.trim() };
    $("saveSettings").disabled = true;
    rest("PUT", "/admin/settings", { settings: data }).then(function (r) {
      $("saveSettings").disabled = false;
      if (!r || !r.ok) { er.className = "err"; er.textContent = (r && (r.error || r.message)) || "Couldn't save settings."; return; }
      S.settings = r.settings; S.nextId = r.nextId || S.nextId; renderSettings();
      er.className = "okmsg"; er.textContent = "Saved ✓ Website checkout uses this immediately."; setTimeout(function () { er.className = "err"; er.textContent = ""; }, 3000);
    }, function () { $("saveSettings").disabled = false; er.textContent = "Couldn't reach the Express backend."; });
  };
  $("pinBtn").onclick = function () {
    var er = $("pinErr"); er.textContent = "";
    rest("POST", "/admin/change-password", { currentPassword: $("pOld").value, newPassword: $("pNew").value }, { noAuthReload: true }).then(function (r) {
      if (!r || !r.ok) { er.className = "err"; er.textContent = (r && (r.error || r.message)) || "Couldn't change password."; return; }
      if (r.token) setToken(r.token, getSess());
      $("pOld").value = $("pNew").value = ""; er.className = "okmsg"; er.textContent = "Password changed ✓";
    }, function () { er.className = "err"; er.textContent = "Couldn't reach the Express backend."; });
  };
  $("logout").onclick = function () { clearToken(); location.reload(); };

  if (getToken()) start(); else showLogin();
})();
