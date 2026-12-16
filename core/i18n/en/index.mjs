// English bundle. Messages are split by area; each file maps Turkish source text to English.
import * as items from "./items.mjs";
import seo from "./seo.mjs";
import app from "./app.mjs";
import pages from "./pages.mjs";
import server from "./server.mjs";
import insights from "./insights.mjs";

export { items, seo };
export const messages = { ...app, ...pages, ...server, ...insights };
