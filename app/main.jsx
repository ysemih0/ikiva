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
if (Page !== Site && localStorage.theme === "dark")
  document.documentElement.dataset.theme = "dark";
createRoot(document.getElementById("root")).render(<Page />);
