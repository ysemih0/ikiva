// Capture the single-use event before React mounts, including during session checks.
export function installController(host) {
  const display =
    host.matchMedia?.(
      "(display-mode: standalone), (display-mode: fullscreen), (display-mode: window-controls-overlay)",
    ) ?? {};
  let installed = false;
  let pending;
  let busy = false;
  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn());
  const openAsApp = () =>
    installed || display.matches || host.navigator.standalone === true;
  display.addEventListener?.("change", notify);
  host.addEventListener("beforeinstallprompt", (event) => {
    if (openAsApp() || typeof event.prompt !== "function") return;
    event.preventDefault();
    pending = event;
    notify();
  });
  host.addEventListener("appinstalled", () => {
    pending = null;
    installed = true;
    notify();
  });
  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    status() {
      return openAsApp()
        ? "installed"
        : busy
          ? "busy"
          : pending
            ? "ready"
            : "manual";
    },
    async launch() {
      if (busy || openAsApp()) return;
      if (!pending) return "manual";
      const event = pending;
      pending = null;
      busy = true;
      try {
        const result = event.prompt();
        notify();
        const choice = (await result) ?? (await event.userChoice);
        if (choice?.outcome === "accepted") installed = true;
        return choice?.outcome;
      } catch {
        return "manual";
      } finally {
        busy = false;
        notify();
      }
    },
  };
}
export function platform({ userAgent: ua = "", maxTouchPoints = 0 }) {
  if (/Instagram|FBAN|FBAV|TikTok|Bytedance|Line\/|; wv\)/i.test(ua))
    return "embedded";
  if (
    /iPhone|iPod|iPad/i.test(ua) ||
    (/Macintosh/.test(ua) && maxTouchPoints > 1)
  )
    return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}
