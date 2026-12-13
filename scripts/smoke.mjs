// Yayın sonrası duman testi. Hesap oluşturmaz, yalnız oturumsuz ve salt okunur istekler yapar.
// Kullanım: node scripts/smoke.mjs [--print-open] [--expect-open=true|false]
import { appendFileSync } from "node:fs";
const site = (process.env.SITE_URL || "https://ikiva.pages.dev").replace(
  /\/$/,
  "",
);
const headers = {
  "User-Agent": "ikiva-ci-smoke/1.0",
  Origin: site,
  "Content-Type": "application/json",
  "x-ikiva": "1",
};
const args = process.argv.slice(2);
const expected = args
  .find((x) => x.startsWith("--expect-open="))
  ?.split("=")[1];
let failed = false;
const fail = (m) => {
  failed = true;
  console.error("::error::" + m);
};
const api = async (op) => {
  const r = await fetch(site + "/api", {
    method: "POST",
    headers,
    body: JSON.stringify({ op }),
  });
  const text = await r.text();
  // Cloudflare bot kuralı otomatik istemciyi 403/1010 ile reddedebilir. Uygulama hatası değildir.
  if (r.status === 403 && text.includes("1010")) return { blocked: true };
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: r.status, json };
};
const home = await fetch(site + "/", {
  headers: { "User-Agent": headers["User-Agent"] },
});
const html = await home.text();
if (home.status !== 200 || !html.includes('id="root"'))
  fail("Ana sayfa beklenen yanıtı vermedi: " + home.status);
else console.log("Ana sayfa 200.");
const policy = await api("policy");
const me = await api("me");
let open = null;
if (policy.blocked || me.blocked)
  console.warn(
    "::warning::API yanıtı bot kuralı (1010) nedeniyle doğrulanamadı.",
  );
else {
  if (policy.status !== 200 || typeof policy.json?.open !== "boolean")
    fail("policy yanıtı beklenen biçimde değil: " + policy.status);
  else {
    open = policy.json.open;
    console.log("Kayıt politikası open=" + open);
  }
  if (me.status !== 401) fail("Oturumsuz me isteği 401 vermeli: " + me.status);
  else console.log("Oturumsuz me 401.");
}
if (expected && open !== null && String(open) !== expected)
  fail(
    "Kayıt durumu yayın sırasında değişti: önce " +
      expected +
      ", sonra " +
      open,
  );
if (args.includes("--print-open") && process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, "open=" + (open ?? "") + "\n");
process.exit(failed ? 1 : 0);
