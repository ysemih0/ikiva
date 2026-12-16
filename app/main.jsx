import { canonicalUrl } from "../core/routes.mjs";
import { createRoot } from "react-dom/client";
import Site from "./site";
import Science from "./bilim/page";
import Privacy from "./gizlilik/page";
import Terms from "./kosullar/page";
import "./globals.css";
const Page =
  { "/bilim": Science, "/gizlilik": Privacy, "/kosullar": Terms }[
    location.pathname
  ] || Site;
const canonical = canonicalUrl(location);
if (canonical) location.replace(canonical);
else createRoot(document.getElementById("root")).render(<Page />);
