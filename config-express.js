
/* =====================================================================
   AAYUVARAM — EXPRESS API CONFIGURATION
   ===================================================================== */

// Express backend URL
var API_BASE_URL = "https://YOUR-EXPRESS-BACKEND.com/api";

// Shop details
var WA_NUMBER = "917898318036";
var FREE_SHIPPING_ABOVE = 0;
var SHIPPING_FEE = 0;
var SUPPORT_HOURS = "10 am – 8 pm, Mon–Sat";
var EMAIL = "rishantraventurespvtltd@gmail.com";

// Central API helper
window.AYV_API = function (action, data, ms) {

  if (!API_BASE_URL) {
    return Promise.reject(new Error("no-api"));
  }

  var ctl = typeof AbortController === "function"
    ? new AbortController()
    : null;

  var t = setTimeout(function () {
    if (ctl) ctl.abort();
  }, ms || 25000);

  return fetch(API_BASE_URL + "/legacy", {
    method: "POST",
    redirect: "follow",
    signal: ctl ? ctl.signal : undefined,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(
      Object.assign({ action: action }, data || {})
    )
  })
  .then(function (r) {
    if (!r.ok) {
      throw new Error("API request failed: " + r.status);
    }
    return r.json();
  })
  .finally(function () {
    clearTimeout(t);
  });
};
