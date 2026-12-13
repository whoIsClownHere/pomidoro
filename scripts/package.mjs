import { build } from "esbuild";
import { cp, copyFile, mkdir } from "node:fs/promises";
await build({
  entryPoints: ["src/firebase-client.js"],
  format: "esm",
  bundle: true,
  minify: true,
  target: "es2020",
  outfile: "assets/sync.js",
  define: { __EMULATOR__: "false" },
});
await copyFile("dist/app.js", "assets/app.js");
await mkdir("dist/assets", { recursive: true });
await cp("assets", "dist/assets", { recursive: true });
await copyFile("index.html", "dist/index.html");
