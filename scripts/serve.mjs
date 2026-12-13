// Only serve the static application. Bind to loopback for local use.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  woff: "font/woff",
};
const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0] || "/";
  const file = path === "/" ? "/index.html" : path;
  const type = types[file.split(".").at(-1)];
  if (
    type &&
    (file === "/index.html" ||
      /^\/assets\/(fonts\/)?[a-z0-9-]+\.(css|js|woff2?)$/.test(file))
  ) {
    try {
      const bytes = await readFile(new URL(".." + file, import.meta.url));
      res.writeHead(200, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(bytes);
      return;
    } catch {}
  }
  res.writeHead(404);
  res.end("Not found");
});
server.listen(Number(process.env.PORT || 4173), "127.0.0.1", () =>
  console.log("Pomodoro running at http://localhost:" + server.address().port),
);
