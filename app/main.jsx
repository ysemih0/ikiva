import { canonicalUrl } from "../core/routes.mjs";
import { pageOf } from "../core/i18n/index.mjs";
import { createRoot } from "react-dom/client";
import Site from "./site";
import Science from "./bilim/page";
import Privacy from "./gizlilik/page";
import Terms from "./kosullar/page";
import { start, useLang } from "./i18n";
import "./globals.css";
const pages = { science: Science, privacy: Privacy, terms: Terms };
// Sayfa hem Türkçe (/bilim) hem İngilizce (/en/science) adresle eşleşir. Dil değişince
// kök yeniden çizilir; bileşen ağacı korunduğu için açık ekran ve girilen cevaplar kaybolmaz.
function Root() {
  useLang();
  const Page = pages[pageOf(location.pathname)] || Site;
  return <Page />;
}
const canonical = canonicalUrl(location);
if (canonical) location.replace(canonical);
else
  start().then(() =>
    createRoot(document.getElementById("root")).render(<Root />),
  );
