// Herkese açık sayfaların dil başına HTML'i: hreflang, canonical, Open Graph ve sunucu eşlemesi.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { render, fileOf, sitemap, origin } from "../scripts/seo.mjs";
import { locales, supported, pages } from "../core/i18n/index.mjs";

const template = readFileSync("index.html", "utf8");

test("her sayfa ve dil kendi başlığını, dilini ve bağlantılarını taşır", () => {
  for (const lang of supported)
    for (const page of pages) {
      const html = render(template, lang, page);
      const url = origin + locales[lang].paths[page];
      assert.match(html, new RegExp(`<html lang="${lang}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${url}" />`));
      assert.ok(html.includes(`<meta property="og:url" content="${url}" />`));
      for (const l of supported)
        assert.ok(
          html.includes(
            `hreflang="${l}" href="${origin + locales[l].paths[page]}"`,
          ),
        );
      assert.ok(html.includes('hreflang="x-default"'));
      // Arama motoru engeli ve uygulama girişi korunur.
      assert.ok(
        html.includes('<meta name="robots" content="noindex,nofollow" />'),
      );
      assert.ok(html.includes('src="/app/main.jsx"'));
      assert.equal(html.match(/<title>/g).length, 1);
    }
  const en = render(template, "en", "home");
  assert.ok(en.includes('content="en_US"') && en.includes("/og-en.png"));
  assert.ok(!/[çğışöüİ]/.test(en.match(/<title>.*<\/title>/)[0]));
  const tr = render(template, "tr", "home");
  assert.ok(tr.includes('content="tr_TR"') && tr.includes("/og.png"));
});

test("dosya eşlemesi Caddy try_files sırasıyla uyumlu", () => {
  assert.equal(fileOf("/"), "index.html");
  assert.equal(fileOf("/en"), "en.html");
  assert.equal(fileOf("/en/science"), "en/science.html");
  assert.equal(fileOf("/bilim"), "bilim.html");
  const caddy = readFileSync("deploy/vds/Caddyfile", "utf8");
  assert.match(caddy, /try_files \{path\} \{path\}\.html \/index\.html/);
  const robots = readFileSync("public/robots.txt", "utf8");
  assert.match(robots, /User-agent: \*\nDisallow: \//);
  assert.match(robots, /Allow: \/en\$/);
});

test("sitemap her sayfanın her dilini ve karşılıklarını listeler", () => {
  const xml = sitemap();
  for (const lang of supported)
    for (const page of pages)
      assert.ok(
        xml.includes(`<loc>${origin + locales[lang].paths[page]}</loc>`),
      );
  assert.equal(xml.match(/<url>/g).length, supported.length * pages.length);
});
