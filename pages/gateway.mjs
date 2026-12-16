// The Worker validates Origin again and owns session cookies, all secrets, D1 and chat.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Once the data has moved to the Türkiye server the Cloudflare copy is frozen:
    // no request may write to D1 any more (old address, or a resolver still caching
    // Cloudflare for ikiva.com.tr). Static pages stay. Rollback: remove MOVED_TO.
    if (env.MOVED_TO && (url.pathname === "/api" || url.pathname === "/live"))
      return Response.json(
        {
          error:
            "İkiva yeni sunucusuna taşındı. Birkaç dakika sonra " +
            env.MOVED_TO +
            " adresini yenile.",
        },
        { status: 503 },
      );
    if (url.pathname !== "/api" && url.pathname !== "/live") {
      return env.ASSETS.fetch(req);
    }
    if (
      !env.PILOT ||
      ![
        "https://ikiva.com.tr",
        "https://ikiva.pages.dev",
        "http://127.0.0.1:8791",
      ].includes(url.origin) ||
      req.headers.get("Origin") !== url.origin
    ) {
      return Response.json(
        { error: "Bu adreste hesap erişimi kapalı." },
        { status: 403 },
      );
    }
    return env.PILOT.fetch(req);
  },
};
