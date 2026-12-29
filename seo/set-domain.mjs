// AAYUVARAM: fills in everything that needs the live web address (SEO + AEO).
//
//   On Vercel this runs automatically on every deploy (see vercel.json "buildCommand").
//   It uses, in order:  1) the address you pass   2) env SITE_URL   3) Vercel's production domain.
//
//   By hand:   node seo/set-domain.mjs https://www.aayuvaram.com
//
// It writes: canonical links, Open Graph URLs/images, structured data (JSON-LD) into every page,
// plus sitemap.xml, robots.txt and llms.txt. Safe to run again any time.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
let site = process.argv[2] || process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "";
if (!site) { console.log("[seo] No domain given; skipped. Run: node seo/set-domain.mjs https://your-domain"); process.exit(0); }
if (!/^https?:\/\//.test(site)) site = "https://" + site;
site = site.replace(/\/+$/, "");

const seo = JSON.parse(fs.readFileSync(path.join(here, "seo.json"), "utf8"));
const fill = (v) => JSON.parse(JSON.stringify(v).split("{{SITE}}").join(site));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const url = (fn) => site + "/" + (fn === "index.html" ? "" : fn);

let n = 0;
for (const [fn, pg] of Object.entries(seo.pages)) {
  const file = path.join(root, fn);
  if (!fs.existsSync(file)) continue;
  let h = fs.readFileSync(file, "utf8");
  const img = fill(pg.image || "{{SITE}}/img/p/hero-main.webp");
  const tags = [
    `<link rel="canonical" href="${url(fn)}">`,
    `<link rel="alternate" hreflang="en-IN" href="${url(fn)}">`,
    `<link rel="alternate" hreflang="x-default" href="${url(fn)}">`,
    `<meta property="og:url" content="${url(fn)}">`,
    `<meta property="og:image" content="${esc(img)}">`,
    `<meta name="twitter:image" content="${esc(img)}">`,
  ];
  if (!/property="og:type"/.test(h)) tags.push(`<meta property="og:type" content="website">`);
  for (const ld of fill(pg.ld || [])) tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
  const block = "<!--SEO-->\n" + tags.join("\n") + "\n<!--/SEO-->";
  h = /<!--SEO-->[\s\S]*?<!--\/SEO-->/.test(h) ? h.replace(/<!--SEO-->[\s\S]*?<!--\/SEO-->/, block) : h.replace("</head>", block + "\n</head>");
  fs.writeFileSync(file, h);
  n++;
}

const today = new Date().toISOString().slice(0, 10);
const sm = Object.entries(seo.pages).map(([fn, pg]) => {
  const im = fill(pg.image || "");
  return `  <url><loc>${url(fn)}</loc><lastmod>${today}</lastmod><changefreq>${pg.changefreq || "monthly"}</changefreq><priority>${pg.priority || "0.6"}</priority>` +
    (im ? `<image:image><image:loc>${esc(im)}</image:loc></image:image>` : "") + `</url>`;
});
fs.writeFileSync(path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sm.join("\n")}\n</urlset>\n`);

const bots = ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "DuckDuckBot", "Amazonbot", "meta-externalagent"];
const block = "Disallow: /admin.html\nDisallow: /vendor.html\nDisallow: /track.html\nDisallow: /seo/\n";
fs.writeFileSync(path.join(root, "robots.txt"),
  "# AAYUVARAM: search engines and AI answer engines are welcome to read the shop.\n" +
  bots.map((b) => `User-agent: ${b}\nAllow: /\n${block}`).join("\n") +
  `\nUser-agent: *\nAllow: /\n${block}\nSitemap: ${site}/sitemap.xml\n`);

const P = seo.products || [];
const sec = (need) => P.filter((p) => p.need === need).map((p) => `- [${p.name} (${p.size}, ₹${p.price})](${site}/${p.file}): ${p.short}`).join("\n");
fs.writeFileSync(path.join(root, "llms.txt"), `# AAYUVARAM

> AAYUVARAM is an Indian online marketplace for verified herbal, organic and wellness products, founded by Antra Raje Patel and Rishab Agrawal and operated by Rishantra Ventures Private Limited. Every brand passes a 5-point check before listing (company registration, manufacturing licence, certified claims, full ingredient disclosure, batch and expiry details). Each product shows who it suits, why, its full ingredients and how to use it. Customers pay AAYUVARAM by UPI with a fixed-amount QR; the brand ships across India, usually in 4–7 working days. Returns: 7 days for damaged, wrong or expired items; opened personal-care products can't be returned; refunds go to the original UPI within 7 working days. The site is available in English and Hindi.

## Key pages
- [Home](${site}/): what AAYUVARAM is and the product range
- [Shop](${site}/shop.html): all verified products, by category, concern and skin type
- [What verified means](${site}/verified.html): the 5-point brand check
- [Find my match](${site}/match.html): 4-question quiz that recommends products with reasons
- [Our brands](${site}/brands.html): each brand's company, licence and test details
- [How it works & FAQ](${site}/help.html): ordering, UPI payment, delivery and returns
- [Our story](${site}/story.html): why the founders built AAYUVARAM
- [Learn](${site}/learn.html) and [Blog](${site}/blog.html): guides on labels, ingredients, claims and safe shopping

## Skin care
${sec("Skin")}

## Hair care
${sec("Hair")}

## Policies
- [Shipping & delivery](${site}/shipping.html)
- [Returns, refunds & cancellation](${site}/returns.html)
- [Privacy policy](${site}/privacy.html)
- [Terms of use](${site}/terms.html)
- [Contact & grievance redressal](${site}/grievance.html)

## Contact
WhatsApp +91 78983 18036 · rishantraventurespvtltd@gmail.com · Mon–Sat, 10 am – 8 pm IST
`);

console.log(`[seo] ${site}: ${n} pages, sitemap.xml (${sm.length} URLs), robots.txt, llms.txt`);
