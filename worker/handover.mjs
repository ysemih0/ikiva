// One-time secret handover for the move to the Türkiye server (see DECISIONS.md).
// Secrets in Cloudflare cannot be read back, so the Worker itself encrypts them to an
// RSA public key whose SHA-256 (SPKI) is pinned below. Only the new server holds the
// private key. Anyone may call it; nobody else can decrypt the answer. Remove after use.
export const HANDOVER_SPKI =
  "d7f34a3a2aa4215105c6b84767c7acb197f313f44be582e4514e00b6aab13b99";
export const HANDOVER_UNTIL = Date.parse("2026-12-23T00:00:00Z");
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf) =>
  [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function handover(env, b, now = Date.now(), pin = HANDOVER_SPKI) {
  if (!/^[a-f0-9]{64}$/.test(pin) || now >= HANDOVER_UNTIL) return null;
  if (typeof b.spki !== "string" || b.spki.length > 1200) return null;
  const spki = unb64(b.spki);
  if (hex(await crypto.subtle.digest("SHA-256", spki)) !== pin) return null;
  const rsa = await crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"],
  );
  const aes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", aes, "AES-GCM", false, [
    "encrypt",
  ]);
  const plain = new TextEncoder().encode(
    JSON.stringify({
      AUTH_PEPPER: env.AUTH_PEPPER || "",
      CONTROLLER: env.CONTROLLER || "",
      CONTACT: env.CONTACT || "",
      MODERATOR_HASH: env.MODERATOR_HASH || "",
      MODERATOR_ID: env.MODERATOR_ID || "",
    }),
  );
  return {
    key: b64(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsa, aes)),
    iv: b64(iv),
    data: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain)),
  };
}
