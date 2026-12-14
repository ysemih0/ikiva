// True while the /live socket is open. Timers then stay quiet: every change arrives as a push.
export const live = { open: false };
export async function api(op, data = {}) {
  // Only bound startup reads. Interrupting a write could hide a successful save.
  const controller =
    op === "me" || op === "policy" ? new AbortController() : null;
  const timer = controller && setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch("/api", {
      method: "POST",
      signal: controller?.signal,
      headers: { "content-type": "application/json", "x-ikiva": "1" },
      body: JSON.stringify({ op, ...data }),
    });
    const v = await r.json().catch(() => ({ error: "Bağlantı sorunu." }));
    if (!r.ok) throw Object.assign(Error(v.error), { status: r.status });
    return v;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export const initial = (name = "?") => name.slice(0, 1).toLocaleUpperCase("tr");
export function Avatar({ q, big }) {
  return (
    <span className={"avatar tone" + (q.tone || 0) + (big ? " big" : "")}>
      {initial(q.name)}
    </span>
  );
}
