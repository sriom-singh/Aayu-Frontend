/* =====================================================================
   AAYUVARAM — WEBSITE SETTINGS  (Express Backend API Configuration)
   ===================================================================== */

/* 1. Express backend API address (must end with /api, without trailing slash).
      Local dev default: "http://localhost:5000/api"
      Leave it empty and the storefront still works: orders go to WhatsApp only. */
var API_BASE_URL = "https://aayu-backend-fvve.onrender.com/api";
var API_URL = API_BASE_URL;

/* 2. Shop details (overridden dynamically when backend settings are loaded) */
var WA_NUMBER = "917898318036";            // WhatsApp Business number (country code + number)
var FREE_SHIPPING_ABOVE = 0;               // 0 = every order ships free (brands include delivery in their price)
var SHIPPING_FEE = 0;                      // delivery fee charged below that; 0 = always free
var SUPPORT_HOURS = "10 am – 8 pm, Mon–Sat";
var EMAIL = "rishantraventurespvtltd@gmail.com";

/* ---- do not edit below ---- */
window.AYV_API = function (action, data, ms) {
  var base = (API_BASE_URL || "").replace(/\/+$/, "");
  if (!base) return Promise.reject(new Error("no-api"));
  var ctl = typeof AbortController === "function" ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 25000);
  return fetch(base, {
    method: "POST",
    redirect: "follow",
    signal: ctl ? ctl.signal : undefined,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ action: action }, data || {}))
  }).then(
    function (r) {
      clearTimeout(t);
      return r.text().then(function (txt) {
        try {
          var parsed = JSON.parse(txt);
          if (parsed && typeof parsed === "object" && parsed.ok === undefined) {
            parsed.ok = r.ok;
          }
          if (parsed && typeof parsed === "object" && !parsed.error && parsed.message && !parsed.ok) {
            parsed.error = parsed.message;
          }
          return parsed;
        } catch (e) {
          if (!r.ok) throw new Error("API request failed: " + r.status);
          throw e;
        }
      });
    },
    function (e) { clearTimeout(t); throw e; }
  );
};

window.AYV_REST = function (method, path, body, token, ms) {
  var base = (API_BASE_URL || "").replace(/\/+$/, "");
  if (!base) return Promise.reject(new Error("no-api"));
  var url = base + (path.charAt(0) === "/" ? path : "/" + path);
  var ctl = typeof AbortController === "function" ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 25000);
  var headers = {};
  if (token) headers["Authorization"] = "Bearer " + token;
  var opts = {
    method: method || "GET",
    redirect: "follow",
    signal: ctl ? ctl.signal : undefined,
    headers: headers
  };
  if (body !== undefined && body !== null && method !== "GET" && method !== "HEAD") {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  return fetch(url, opts).then(
    function (r) {
      clearTimeout(t);
      return r.text().then(function (txt) {
        var parsed = null;
        try {
          parsed = txt ? JSON.parse(txt) : {};
        } catch (e) {
          parsed = { ok: false, error: "Invalid server response", message: "Invalid server response" };
        }
        if (parsed && typeof parsed === "object") {
          if (parsed.ok === undefined) parsed.ok = r.ok;
          if (!parsed.error && parsed.message && !parsed.ok) parsed.error = parsed.message;
          parsed._status = r.status;
        }
        return parsed;
      });
    },
    function (e) { clearTimeout(t); throw e; }
  );
};

window.AYV_UPLOAD = function (path, formData, token, ms) {
  var base = (API_BASE_URL || "").replace(/\/+$/, "");
  if (!base) return Promise.reject(new Error("no-api"));
  var url = base + (path.charAt(0) === "/" ? path : "/" + path);
  var ctl = typeof AbortController === "function" ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 60000);
  var headers = {};
  if (token) headers["Authorization"] = "Bearer " + token;
  return fetch(url, {
    method: "POST",
    redirect: "follow",
    signal: ctl ? ctl.signal : undefined,
    headers: headers,
    body: formData
  }).then(
    function (r) {
      clearTimeout(t);
      return r.text().then(function (txt) {
        var parsed = null;
        try {
          parsed = txt ? JSON.parse(txt) : {};
        } catch (e) {
          parsed = { ok: false, error: "Invalid server response", message: "Invalid server response" };
        }
        if (parsed && typeof parsed === "object") {
          if (parsed.ok === undefined) parsed.ok = r.ok;
          if (!parsed.error && parsed.message && !parsed.ok) parsed.error = parsed.message;
          parsed._status = r.status;
        }
        return parsed;
      });
    },
    function (e) { clearTimeout(t); throw e; }
  );
};

window.AYV_MERGE_CATALOG = function (BRANDS, PRODUCTS, COMING_SOON, cfgRes, prodRes, vendRes) {
  var brandByName = {};
  if (BRANDS && typeof BRANDS === "object") {
    Object.keys(BRANDS).forEach(function (k) {
      if (BRANDS[k] && BRANDS[k].name) {
        brandByName[String(BRANDS[k].name).trim().toLowerCase()] = k;
      }
    });
  }
  function ensureBrandKey(name) {
    var clean = String(name || "").trim();
    if (!clean) return "aayuvaram";
    var low = clean.toLowerCase();
    if (brandByName[low]) return brandByName[low];
    var slug = low.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "brand";
    if (BRANDS[slug] && String(BRANDS[slug].name || "").toLowerCase() !== low) {
      slug = slug + "-" + Object.keys(BRANDS).length;
    }
    BRANDS[slug] = {
      name: clean,
      legal: clean,
      city: "India",
      tagline: "Verified wellness brand on AAYUVARAM",
      about: clean + " is a verified partner brand on AAYUVARAM.",
      checks: { registered: true, licence: true, claims: true, ingredients: true, batch: true }
    };
    brandByName[low] = slug;
    return slug;
  }
  if (vendRes && vendRes.ok && Array.isArray(vendRes.vendors)) {
    vendRes.vendors.forEach(function (v) {
      if (v && v.brand_name) ensureBrandKey(v.brand_name);
    });
  }
  if (prodRes && prodRes.ok && Array.isArray(prodRes.products) && Array.isArray(PRODUCTS)) {
    var bySku = {};
    PRODUCTS.forEach(function (p) { bySku[p.sku] = p; });
    prodRes.products.forEach(function (dbp) {
      if (!dbp || !dbp.sku || dbp.is_hidden) return;
      var brandName = (dbp.vendors && dbp.vendors.brand_name) || dbp.brand || "AAYUVARAM";
      var brandKey = ensureBrandKey(brandName);
      var media = dbp.media && typeof dbp.media === "object" ? dbp.media : {};
      var galleryUrls = Array.isArray(media.gallery)
        ? media.gallery.map(function (g) { return typeof g === "string" ? g : (g && g.url) || ""; }).filter(Boolean)
        : [];
      var thumbUrl = (media.thumbnail && media.thumbnail.url) ||
        (media.main && media.main.url) ||
        galleryUrls[0] || "";
      var meta = media.meta && typeof media.meta === "object" ? media.meta : {};
      var existing = bySku[dbp.sku];
      if (existing) {
        if (Number(dbp.price) > 0) existing.price = Number(dbp.price);
        if (dbp.mrp != null) existing.mrp = Number(dbp.mrp);
        existing.oos = !dbp.in_stock;
        if (Array.isArray(meta.also) && (!existing.also || !existing.also.length)) existing.also = meta.also;
        if (meta.bestFor && !existing.bestFor) existing.bestFor = meta.bestFor;
        if (Array.isArray(meta.benefits) && !existing.benefits) existing.benefits = meta.benefits;
        if (Array.isArray(meta.flags) && !existing.flags) existing.flags = meta.flags;
        if (meta.testKind && !existing.testKind) existing.testKind = meta.testKind;
        if (media.thumbnail && media.thumbnail.url) {
          existing.img = media.thumbnail.url;
        } else if (!existing.img && thumbUrl) {
          existing.img = thumbUrl;
        }
        if ((!existing.gallery || !existing.gallery.length) && galleryUrls.length) {
          existing.gallery = galleryUrls;
        }
      } else {
        var priceNum = Number(dbp.price) || 0;
        var tier = dbp.tier || (priceNum >= 1500 ? "luxury" : priceNum >= 900 ? "premium" : priceNum >= 500 ? "value" : "pocket");
        var need = dbp.need || "Skin";
        var item = {
          sku: dbp.sku,
          ean: dbp.ean || "",
          article: dbp.article || "",
          brand: brandKey,
          name: dbp.name || dbp.sku,
          size: dbp.size || "",
          price: priceNum,
          mrp: dbp.mrp ? Number(dbp.mrp) : 0,
          need: need,
          also: Array.isArray(meta.also) ? meta.also : (Array.isArray(dbp.also) ? dbp.also : []),
          bestFor: meta.bestFor || "",
          benefits: Array.isArray(meta.benefits) ? meta.benefits : undefined,
          flags: Array.isArray(meta.flags) ? meta.flags : undefined,
          testKind: meta.testKind || "",
          tier: tier,
          shape: dbp.shape || "bottle",
          tint: dbp.tint || "#8C6A22",
          label: dbp.label || dbp.name || dbp.sku,
          ages: Array.isArray(dbp.ages) && dbp.ages.length ? dbp.ages.join("") : "123",
          tested: !!dbp.tested,
          img: thumbUrl,
          gallery: galleryUrls.length ? galleryUrls : (thumbUrl ? [thumbUrl] : []),
          skin: Array.isArray(dbp.skin) ? dbp.skin : [],
          area: Array.isArray(dbp.area) ? dbp.area : [],
          concerns: Array.isArray(dbp.concerns) ? dbp.concerns : [],
          short: dbp.short_description || "",
          suits: dbp.suits || "",
          why: dbp.why || "",
          key: Array.isArray(dbp.key_points) ? dbp.key_points : [],
          ingredients: dbp.ingredients || "",
          howto: dbp.how_to_use || "",
          caution: dbp.caution || "",
          shelf: dbp.shelf_life || "",
          oos: !dbp.in_stock
        };
        PRODUCTS.push(item);
        bySku[item.sku] = item;
      }
    });
    if (Array.isArray(COMING_SOON)) {
      var activeBrandNames = {};
      PRODUCTS.forEach(function (p) {
        var b = BRANDS[p.brand];
        if (b && b.name) activeBrandNames[b.name.toLowerCase()] = 1;
      });
      for (var i = COMING_SOON.length - 1; i >= 0; i--) {
        if (activeBrandNames[String(COMING_SOON[i] || "").trim().toLowerCase()]) {
          COMING_SOON.splice(i, 1);
        }
      }
    }
  }
  return cfgRes;
};

window.AYV_COMING_SOON = function (BRANDS, PRODUCTS, COMING_SOON) {
  if (!Array.isArray(COMING_SOON)) return [];
  var active = {};
  if (Array.isArray(PRODUCTS) && BRANDS) {
    PRODUCTS.forEach(function (p) {
      var b = BRANDS[p.brand];
      if (b && b.name) active[String(b.name).trim().toLowerCase()] = 1;
    });
  }
  return COMING_SOON.filter(function (n) {
    var k = String(n || "").trim().toLowerCase();
    return k && !active[k];
  });
};

window.AYV_SKELETON_HTML = function (count, kind) {
  var n = count || 8, out = [], i;
  if (kind === "brand") {
    for (i = 0; i < n; i++) {
      out.push('<div class="bcard ayv-skel" aria-hidden="true"><div class="ayv-skel-box" style="height:56px;width:100%;margin-bottom:14px"></div><div class="ayv-skel-box" style="height:12px;width:40%;margin-bottom:8px"></div><div class="ayv-skel-box" style="height:14px;width:88%;margin-bottom:12px"></div><div class="ayv-skel-box" style="height:12px;width:52%"></div></div>');
    }
    return out.join("");
  }
  for (i = 0; i < n; i++) {
    out.push('<div class="pcard ayv-skel" aria-hidden="true"><div class="pimg ayv-skel-box"></div><div class="pbody"><div class="ayv-skel-box ayv-skel-l1"></div><div class="ayv-skel-box ayv-skel-l2"></div><div class="ayv-skel-box ayv-skel-l3"></div><div class="ayv-skel-box ayv-skel-btn"></div></div></div>');
  }
  return out.join("");
};

window.AYV_MERGE_CATEGORIES = function (CATS, CAT_ORDER, catRes) {
  if (!catRes || !catRes.ok || !Array.isArray(catRes.categories) || !CATS) return;
  var keyBySlug = {};
  Object.keys(CATS).forEach(function (k) {
    keyBySlug[k.toLowerCase()] = k;
  });
  catRes.categories.forEach(function (dbc) {
    if (!dbc || dbc.is_active === false) return;
    var slug = String(dbc.slug || "").trim().toLowerCase();
    var existingKey = keyBySlug[slug];
    if (existingKey && CATS[existingKey]) {
      if (dbc.name) CATS[existingKey].label = dbc.name;
    } else if (slug) {
      var newKey = slug.charAt(0).toUpperCase() + slug.slice(1);
      CATS[newKey] = {
        label: dbc.name || newKey,
        emoji: "🌿",
        profile: dbc.name || newKey,
        ask: "What are you looking for?",
        react: "Great pick!",
        concerns: []
      };
      if (Array.isArray(CAT_ORDER) && CAT_ORDER.indexOf(newKey) < 0) {
        CAT_ORDER.push(newKey);
      }
      keyBySlug[slug] = newKey;
    }
  });
};

window.AYV_LOAD_LIVE = function (BRANDS, PRODUCTS, COMING_SOON, onReady) {
  return Promise.all([
    AYV_API("config", {}, 12000).catch(function () { return null; }),
    AYV_REST("GET", "/products?limit=100", null, null, 12000).catch(function () { return null; }),
    AYV_REST("GET", "/vendors", null, null, 12000).catch(function () { return null; }),
    AYV_REST("GET", "/categories", null, null, 12000).catch(function () { return null; })
  ]).then(function (res) {
    var cfg = res[0], prodRes = res[1], vendRes = res[2], catRes = res[3];
    AYV_MERGE_CATALOG(BRANDS, PRODUCTS, COMING_SOON, cfg, prodRes, vendRes);
    if (typeof onReady === "function") onReady(cfg, prodRes, vendRes, catRes);
    return cfg;
  });
};

window.AYV_VARIANT_KEY = function (p) {
  if (!p) return "";
  return String(p.brand || "").trim().toLowerCase() + "::" + String(p.name || "").trim().toLowerCase();
};

window.AYV_VARIANTS = function (PRODUCTS, p) {
  if (!p || !Array.isArray(PRODUCTS)) return p ? [p] : [];
  var key = window.AYV_VARIANT_KEY(p);
  var list = PRODUCTS.filter(function (x) { return window.AYV_VARIANT_KEY(x) === key; });
  return list.length ? list.slice().sort(function (a, b) { return (Number(a.price) || 0) - (Number(b.price) || 0); }) : [p];
};

window.AYV_GROUP_PRODUCTS = function (PRODUCTS, list) {
  if (!Array.isArray(list)) return [];
  var groups = {}, order = [];
  list.forEach(function (p) {
    var k = window.AYV_VARIANT_KEY(p);
    if (!groups[k]) {
      groups[k] = [];
      order.push(k);
    }
    groups[k].push(p);
  });
  return order.map(function (k) {
    var arr = groups[k].slice().sort(function (a, b) {
      if (!!a.oos !== !!b.oos) return a.oos ? 1 : -1;
      return (Number(a.price) || 0) - (Number(b.price) || 0);
    });
    return arr[0];
  });
};

window.AYV_SIZE_LABEL = function (PRODUCTS, p) {
  var vars = window.AYV_VARIANTS(PRODUCTS, p);
  if (vars.length <= 1) return (p && p.size) || "";
  var sizes = [];
  vars.forEach(function (v) {
    var s = String(v.size || "").trim();
    if (s && sizes.indexOf(s) < 0) sizes.push(s);
  });
  return sizes.join(" / ");
};

window.AYV_VARIANT_PICKER_HTML = function (PRODUCTS, p, escFn, rsFn) {
  var vars = window.AYV_VARIANTS(PRODUCTS, p);
  if (vars.length <= 1) return "";
  if (typeof document !== "undefined" && !document.getElementById("ayv-var-css")) {
    var st = document.createElement("style");
    st.id = "ayv-var-css";
    st.textContent =
      ".ayv-variants{margin:12px 0 14px}" +
      ".ayv-var-lbl{display:block;font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#8C6A22;margin-bottom:8px}" +
      ".ayv-var-list{display:flex;flex-wrap:wrap;gap:8px}" +
      ".ayv-var{border:1.5px solid #E5D9BE;background:#fff;color:#1C1915;border-radius:999px;padding:8px 14px;font:500 13px/1.2 inherit;cursor:pointer;transition:all .16s ease}" +
      ".ayv-var:hover{border-color:#D4AF61;background:#FFFDF7}" +
      ".ayv-var.on{background:linear-gradient(135deg,#F8E7B5,#E6C36A);border-color:#C29B45;font-weight:600;box-shadow:0 4px 12px rgba(194,155,69,.22)}" +
      ".ayv-var.oos{opacity:.6}";
    document.head.appendChild(st);
  }
  return '<div class="ayv-variants" role="group" aria-label="Select weight or pack size">' +
    '<span class="ayv-var-lbl">Select size / weight</span>' +
    '<div class="ayv-var-list">' +
    vars.map(function (v) {
      var active = v.sku === p.sku;
      return '<button type="button" class="ayv-var' + (active ? ' on' : '') + (v.oos ? ' oos' : '') + '" data-pdp="' + escFn(v.sku) + '">' +
        escFn(v.size || v.sku) + ' · ' + escFn(rsFn(v.price)) + (v.oos ? ' (Out of stock)' : '') +
        '</button>';
    }).join("") +
    '</div></div>';
};
