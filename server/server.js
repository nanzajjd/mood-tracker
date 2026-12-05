// Практикум 14. Найпростіший сервер на вбудованому модулі http, без зовнішніх залежностей.
// Роздає статичні файли застосунку (index.html, css, js) і JSON-дані настрою з одного порту,
// тому браузер не блокує запити через CORS.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = path.join(__dirname, "..");
const moodEntries = require("./data/mood-entries.json");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jsx": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

// Роздаються лише файли клієнтської частини: index.html, script.js і теки css, js, assets.
const PUBLIC_FILES = ["index.html", "script.js"];
const PUBLIC_DIRS = ["css", "js", "assets"];

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

// GET /api/mood-entries — усі демо-записи; GET /api/mood-entries?limit=N — останні N за датою.
function handleApi(url, res) {
  if (url.pathname !== "/api/mood-entries") {
    sendJson(res, 404, { error: "Не знайдено" });
    return;
  }

  const sorted = [...moodEntries].sort((a, b) => a.date.localeCompare(b.date));
  const limit = url.searchParams.get("limit");

  if (limit === null) {
    sendJson(res, 200, sorted);
    return;
  }

  const count = Number(limit);
  if (!Number.isInteger(count) || count < 1) {
    sendJson(res, 400, { error: "Параметр limit має бути цілим числом від 1" });
    return;
  }

  sendJson(res, 200, sorted.slice(-count));
}

// Віддає статичний файл; шляхи поза дозволеними теками (наприклад, ../ чи server/) отримують 404.
function serveStatic(url, res) {
  let relative;
  try {
    relative = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  } catch {
    sendJson(res, 400, { error: "Некоректний шлях" });
    return;
  }

  const filePath = path.join(ROOT, relative);
  const parts = path.relative(ROOT, filePath).split(path.sep);
  const allowed =
    (parts.length === 1 && PUBLIC_FILES.includes(parts[0])) || PUBLIC_DIRS.includes(parts[0]);
  const type = CONTENT_TYPES[path.extname(filePath)];

  if (!allowed || !type || parts.includes("..")) {
    sendJson(res, 404, { error: "Не знайдено" });
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(res, 404, { error: "Не знайдено" });
      return;
    }
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method !== "GET") {
    sendJson(res, 405, { error: "Метод не підтримується" });
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    handleApi(url, res);
  } else {
    serveStatic(url, res);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});
