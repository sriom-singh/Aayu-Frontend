/* =====================================================================
   AAYUVARAM: COMPANY & GRIEVANCE DETAILS
   ---------------------------------------------------------------------
   Indian e-commerce rules require these to be shown on the website.
   Fill in the blanks, save, and re-upload this one file.
   They appear in the footer and on every policy page automatically.
   ===================================================================== */
var COMPANY = {
  legal:     "Rishantra Ventures Private Limited",   // legal name of the company running AAYUVARAM
  address:   "",   // registered office address, e.g. "Flat 12, ABC Towers, MG Road, Indore, Madhya Pradesh 452001"
  cin:       "U47190MP2026PTC083676",   // Corporate Identification Number (from the incorporation certificate)
  gstin:     "",   // GST number, once registered (leave empty to hide)
  email:     "rishantraventurespvtltd@gmail.com",
  phone:     "+91 78983 18036",                      // customer care / WhatsApp
  hours:     "Mon–Sat, 10 am – 8 pm",

  // Grievance Officer (required by the Consumer Protection (E-Commerce) Rules, 2020)
  grievanceName:  "Antra Raje Patel",
  grievanceTitle: "Founder, AAYUVARAM",
  grievanceEmail: "rishantraventurespvtltd@gmail.com",
  grievancePhone: "+91 78983 18036",

  policiesUpdated: "27 November 2026"
};

/* Fills any element with data-co="field" on the page. Do not edit below. */
(function () {
  function fill() {
    var nodes = document.querySelectorAll("[data-co]");
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute("data-co"), v = COMPANY[k];
      if (!v) { var tr = nodes[i].closest && nodes[i].closest("tr"); if (nodes[i].hasAttribute("data-co-hide") && tr) tr.style.display = "none"; else if (nodes[i].hasAttribute("data-co-hide")) nodes[i].style.display = "none"; else nodes[i].textContent = "(to be added)"; continue; }
      if (nodes[i].tagName === "A" && /mail/i.test(k)) nodes[i].href = "mailto:" + v;
      if (nodes[i].tagName === "A" && /phone/i.test(k)) nodes[i].href = "tel:" + v.replace(/\s/g, "");
      nodes[i].textContent = v;
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
