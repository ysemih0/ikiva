export function route({ pathname, hash, search }) {
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  const admin =
    path === "/yonetim" ||
    hash === "#yonetim" ||
    new URLSearchParams(search).get("yonetim") === "1";
  const register = path === "/kayit";
  const invitation =
    register && hash.startsWith("#uyelik=") ? hash.slice(8) : "";
  return { admin, register, invitation };
}
export function trialLink(text, origin) {
  try {
    const u = new URL(text.trim());
    const { invitation } = route(u);
    return u.origin === origin &&
      !u.username &&
      !u.password &&
      /^\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(invitation)
      ? "/kayit#uyelik=" + invitation
      : null;
  } catch {
    return null;
  }
}

export function canonicalUrl(url) {
  if (url.origin !== "https://www.ikiva.com.tr") return null;
  const target = new URL(url.href);
  target.hostname = "ikiva.com.tr";
  return target.href;
}
