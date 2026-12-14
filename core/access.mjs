export const notice = "2026-12-13.4";
export const hex64 = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
export function policy(env, origin) {
  const local = origin === "http://127.0.0.1:8791";
  const controller = env.CONTROLLER?.trim() || "";
  const contact = env.CONTACT?.trim() || "";
  const test = local || env.QA_ONLY === "isolated";
  // Explicit deployment switch. Never infer legal status from availability.
  const open =
    test ||
    (env.REGISTRATION === "open" &&
      ["https://ikiva.com.tr", "https://ikiva.pages.dev"].includes(origin) &&
      hex64(env.MODERATOR_HASH) &&
      env.AUTH_PEPPER?.length >= 32);
  return { open, test, controller, contact, notice };
}
export function accepts(b) {
  return (
    b.notice === notice &&
    b.adult === true &&
    b.informed === true &&
    b.consent === true &&
    (!b.transfer || b.importConsent === true)
  );
}
export function parseVerifier(value) {
  const [password, recovery] = String(value || "").split(".");
  return {
    password: hex64(password) ? password : "0".repeat(64),
    recovery: hex64(recovery) ? recovery : null,
  };
}
