// The Worker validates Origin again and owns session cookies, all secrets, D1 and chat.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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
