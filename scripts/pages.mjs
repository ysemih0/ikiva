import { rmSync, cpSync, copyFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
const dir = "pages/dist";
rmSync(dir, { force: true, recursive: true });
cpSync("dist", dir, { recursive: true });
copyFileSync("pages/gateway.mjs", dir + "/_worker.js");
writeFileSync(
  dir + "/_routes.json",
  JSON.stringify({ version: 1, include: ["/api", "/live"], exclude: [] }),
);
if (process.argv.includes("--deploy")) {
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/wrangler/bin/wrangler.js"),
      "pages",
      "deploy",
      "--project-name",
      "ikiva",
      "--branch",
      "cloudflare",
    ],
    { cwd: "pages", stdio: "inherit" },
  );
}
