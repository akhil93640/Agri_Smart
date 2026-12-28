// Local PC preview server ONLY (zero dependencies).
// DO NOT upload serve.js to ESP32 LittleFS — only index.html, styles.css, and app.js belong on the ESP32!
// Usage: node serve.js

const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const ALLOWED_FILES = new Set(["/index.html", "/styles.css", "/app.js"]);

const server = http.createServer((req, res) => {
  const reqPath = (req.url || "/").split("?")[0];
  const target = reqPath === "/" ? "/index.html" : reqPath;

  if (!ALLOWED_FILES.has(target)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const filePath = path.join(ROOT, target);
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Server error");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  console.log("=====================================================");
  console.log("AGRI SMART - Live ESP32 Dashboard");
  console.log(`URL: http://${HOST}:${PORT}`);
  console.log("MODE: Live REST API polling");
  console.log("Press Ctrl+C to stop.");
  console.log("=====================================================");
});
