const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT || 8123);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml; charset=utf-8"
};

function loadEnvFile(file) {
  const target = path.join(root, file);
  if (!fs.existsSync(target)) return;
  const text = fs.readFileSync(target, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(".env");
loadEnvFile("app.env");

function apiConfig() {
  return {
    baseUrl: process.env.DEEPSEEK_BASE_URL || process.env.API_BASE_URL || "https://api.deepseek.com/v1",
    apiKey: process.env.DEEPSEEK_API_KEY || process.env.API_KEY || "",
    model: process.env.DEEPSEEK_MODEL || process.env.API_MODEL || "deepseek-v4-flash"
  };
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error("request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function handleChat(req, res) {
  const config = apiConfig();
  if (!config.apiKey) {
    sendJson(res, 503, { error: "DeepSeek API key is not configured." });
    return;
  }

  const payload = JSON.parse(await readBody(req) || "{}");
  const message = String(payload.message || "").trim();
  if (!message) {
    sendJson(res, 400, { error: "message is required" });
    return;
  }

  const nodeConfig = payload.config || {};
  const upstream = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: "system",
          content: `你是一个自然、准确、适合初中课堂演示的中文语音助手。正常回答用户问题；当用户询问语音识别、语音合成或节点流程时，用简洁教学语言解释。当前流程节点配置：特征提取=${nodeConfig.feature || "未选择"}，韵律处理=${nodeConfig.prosody || "未选择"}，语音库=${nodeConfig.library || "未选择"}。`
        },
        { role: "user", content: message }
      ],
      temperature: 0.7
    })
  });

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    sendJson(res, upstream.status, { error: data.error?.message || `DeepSeek API ${upstream.status}` });
    return;
  }

  sendJson(res, 200, {
    model: config.model,
    reply: data.choices?.[0]?.message?.content?.trim() || ""
  });
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const target = path.normalize(path.join(root, pathname));
  if (!target.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(target, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": mime[path.extname(target).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url.startsWith("/api/config")) {
      const config = apiConfig();
      sendJson(res, 200, { configured: Boolean(config.apiKey), model: config.model });
      return;
    }
    if (req.method === "POST" && req.url.startsWith("/api/chat")) {
      await handleChat(req, res);
      return;
    }
    serveStatic(req, res);
  } catch (err) {
    sendJson(res, 500, { error: err.message || "server error" });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Voice flow lab: http://localhost:${port}/`);
});
