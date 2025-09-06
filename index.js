const http = require("http");


let items = [];
let nextId = 1;

function sendJSON(res, status, payload, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...extraHeaders,
  };
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;
  const method = req.method;

  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  const readBody = () =>
    new Promise((resolve) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => resolve(body));
    });

  if (method === "GET" && pathname === "/items") {
    return sendJSON(res, 200, { ok: true, data: items });
  }

  const idMatch = pathname.match(/^\/items\/(\d+)$/);

  if (method === "GET" && idMatch) {
    const id = Number(idMatch[1]);
    const item = items.find((it) => it.id === id);
    if (!item) return sendJSON(res, 404, { ok: false, error: "NOT_FOUND" });
    return sendJSON(res, 200, { ok: true, data: item });
  }

  if (method === "POST" && pathname === "/items") {
    return readBody().then((body) => {
      try {
        const data = body ? JSON.parse(body) : {};
        if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
          return sendJSON(res, 400, { ok: false, error: 'Invalid "name"' });
        }
        const newItem = { id: nextId++, name: data.name.trim() };
        items.push(newItem);
        return sendJSON(res, 201, { ok: true, data: newItem });
      } catch {
        return sendJSON(res, 400, { ok: false, error: "Invalid JSON" });
      }
    });
  }

  if (method === "PUT" && idMatch) {
    const id = Number(idMatch[1]);
    return readBody().then((body) => {
      try {
        const data = body ? JSON.parse(body) : {};
        const idx = items.findIndex((it) => it.id === id);
        if (idx === -1) return sendJSON(res, 404, { ok: false, error: "NOT_FOUND" });

        if (data.name !== undefined) {
          if (typeof data.name !== "string" || !data.name.trim()) {
            return sendJSON(res, 400, { ok: false, error: 'Invalid "name"' });
          }
          items[idx].name = data.name.trim();
        }

        return sendJSON(res, 200, { ok: true, data: items[idx] });
      } catch {
        return sendJSON(res, 400, { ok: false, error: "Invalid JSON" });
      }
    });
  }

  if (method === "DELETE" && idMatch) {
    const id = Number(idMatch[1]);
    const idx = items.findIndex((it) => it.id === id);
    if (idx === -1) return sendJSON(res, 404, { ok: false, error: "NOT_FOUND" });
    const deleted = items.splice(idx, 1)[0];
    return sendJSON(res, 200, { ok: true, data: deleted });
  }

  return sendJSON(res, 404, { ok: false, error: "Route not found" });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
