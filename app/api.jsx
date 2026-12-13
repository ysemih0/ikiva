export async function api(op, data = {}) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-ikiva": "1" },
    body: JSON.stringify({ op, ...data }),
  });
  const v = await r.json().catch(() => ({ error: "Bağlantı sorunu." }));
  if (!r.ok) throw Object.assign(Error(v.error), { status: r.status });
  return v;
}
export const initial = (name = "?") => name.slice(0, 1).toLocaleUpperCase("tr");
export function Avatar({ q, big }) {
  return (
    <span className={"avatar tone" + (q.tone || 0) + (big ? " big" : "")}>
      {initial(q.name)}
    </span>
  );
}
