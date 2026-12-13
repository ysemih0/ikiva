import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../chatgpt-auth";
import { service, check } from "../../core/service.mjs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};
export async function POST(req: Request) {
  try {
    check(
      req.headers.get("x-ikiva") === "1" &&
        req.headers.get("content-type") === "application/json" &&
        ["same-origin", "none"].includes(
          req.headers.get("sec-fetch-site") || "none",
        ),
    );
    const user = await getChatGPTUser();
    check(user, "Giriş yapmalısın.", 401);
    const raw = await req.text();
    check(raw.length <= 24000, "İstek çok büyük.", 413);
    const admin = (env as any).MODERATOR_ID === user!.userId;
    return Response.json(
      await service(env.DB, user!.userId, JSON.parse(raw), admin),
      { headers },
    );
  } catch (e: any) {
    let status =
      e.status ||
      (e.name === "ZodError" || e instanceof SyntaxError ? 400 : 500);
    return Response.json(
      {
        error: e.status
          ? e.message
          : status === 400
            ? "Alanları kontrol et."
            : "İşlem tamamlanamadı. Tekrar dene.",
      },
      { status, headers },
    );
  }
}
