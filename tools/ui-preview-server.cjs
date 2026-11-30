const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

if (process.env.NODE_ENV === "production") {
  throw new Error("The UI preview server is development-only.");
}

const projectRoot = path.resolve(__dirname, "..");
const frontendRoot = path.join(projectRoot, "frontend");
const previewFiles = new Map([
  ["/", path.join(__dirname, "ui-preview.html")],
  ["/index.html", path.join(__dirname, "ui-preview.html")],
  ["/ui-preview-app.js", path.join(__dirname, "ui-preview-app.js")],
  ["/ui-preview-ui.js", path.join(__dirname, "ui-preview-ui.js")],
  ["/ui-preview.css", path.join(__dirname, "ui-preview.css")]
]);
const mimeTypes = {
  ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon", ".jpeg": "image/jpeg", ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".woff": "font/woff", ".woff2": "font/woff2"
};
const port = Number(process.env.PORT || 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be an integer between 1 and 65535.");

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); }
  catch { response.writeHead(400).end("Bad request"); return; }
  let filePath = previewFiles.get(pathname);
  if (!filePath && pathname.startsWith("/assets/")) {
    filePath = path.resolve(frontendRoot, pathname.slice(1));
    if (!filePath.startsWith(`${frontendRoot}${path.sep}`)) filePath = null;
  }
  if (!filePath && pathname.startsWith("/frontend/")) {
    filePath = path.resolve(frontendRoot, pathname.slice("/frontend/".length));
    if (!filePath.startsWith(`${frontendRoot}${path.sep}`)) filePath = null;
  }
  if (!filePath) { response.writeHead(404).end("Not found"); return; }
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) { response.writeHead(404).end("Not found"); return; }
    response.writeHead(200, {
      "Cache-Control": "no-store", "Content-Length": stat.size,
      "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(filePath).pipe(response);
  });
});
server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`Development UI preview: http://localhost:${port}/#/ui-preview\n`);
});
