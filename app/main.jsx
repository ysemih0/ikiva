import { canonicalUrl } from "../core/routes.mjs";
import { createRoot } from "react-dom/client";
import Site from "./site";
import Science from "./bilim/page";
import Privacy from "./gizlilik/page";
import "./globals.css";
const Page =
  location.pathname === "/bilim"
    ? Science
    : location.pathname === "/gizlilik"
      ? Privacy
      : Site;
const canonical = canonicalUrl(location);
if (canonical) location.replace(canonical);
else createRoot(document.getElementById("root")).render(<Page />);
