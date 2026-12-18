import { t, lang, locales } from "./i18n";
// True while the /live socket is open. Timers then stay quiet: every change arrives as a push.
export const live = { open: false };
export async function api(op, data = {}) {
  // Bound session, policy and invitation reads. Interrupting a write could hide a successful save.
  const controller = ["me", "policy", "inviteStatus", "links"].includes(op)
    ? new AbortController()
    : null;
  const timer = controller && setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch("/api", {
      method: "POST",
      signal: controller?.signal,
      headers: { "content-type": "application/json", "x-ikiva": "1" },
      // lang: yalnız rapor açıklamalarının dili. Sunucu hata metinlerini Türkçe döndürür, burada çevrilir.
      body: JSON.stringify({ op, lang: lang(), ...data }),
    }).catch(() => {
      throw Error(t("Bağlantı sorunu."));
    });
    const v = await r.json().catch(() => ({ error: "Bağlantı sorunu." }));
    if (!r.ok)
      throw Object.assign(Error(t(v.error)), {
        status: r.status,
        raw: v.error,
      });
    return v;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export const initial = (name = "?") =>
  name.slice(0, 1).toLocaleUpperCase(locales[lang()].tag);
export function Avatar({ q, big }) {
  return (
    <span className={"avatar tone" + (q.tone || 0) + (big ? " big" : "")}>
      {initial(q.name)}
    </span>
  );
}
