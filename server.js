const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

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
    baseUrl: process.env.DEEPSEEK_BASE_URL || process.env.API_BASE_URL || "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY || process.env.API_KEY || "",
    model: process.env.DEEPSEEK_MODEL || process.env.API_MODEL || "deepseek-v4-flash"
  };
}

function isRealValue(value) {
  return Boolean(value && !/^replace-with-|^你的|^亲切教师音色|^活泼青年音色|^严肃提醒音色/i.test(String(value).trim()));
}

function ttsConfig() {
  const provider = (process.env.TTS_PROVIDER || "").trim().toLowerCase();
  return {
    provider,
    qwen: {
      apiKey: process.env.DASHSCOPE_API_KEY || "",
      baseUrl: process.env.QWEN_TTS_BASE_URL || "https://dashscope.aliyuncs.com/api/v1",
      model: process.env.QWEN_TTS_MODEL || "qwen3-tts-instruct-flash",
      voices: {
        teacher: process.env.QWEN_TTS_VOICE_TEACHER || "Cherry",
        youth: process.env.QWEN_TTS_VOICE_YOUTH || "Cherry",
        serious: process.env.QWEN_TTS_VOICE_SERIOUS || "Cherry"
      }
    },
    volcengine: {
      appId: process.env.VOLC_TTS_APP_ID || "",
      token: process.env.VOLC_TTS_TOKEN || "",
      cluster: process.env.VOLC_TTS_CLUSTER || "",
      baseUrl: process.env.VOLC_TTS_BASE_URL || "https://openspeech.bytedance.com/api/v1/tts",
      voices: {
        teacher: process.env.VOLC_TTS_VOICE_TEACHER || "",
        youth: process.env.VOLC_TTS_VOICE_YOUTH || "",
        serious: process.env.VOLC_TTS_VOICE_SERIOUS || ""
      }
    }
  };
}

function ttsConfigured(config = ttsConfig()) {
  if (config.provider === "qwen") return isRealValue(config.qwen.apiKey);
  if (config.provider === "volcengine") {
    return [config.volcengine.appId, config.volcengine.token, config.volcengine.cluster].every(isRealValue);
  }
  return false;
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
  if (!isRealValue(config.apiKey)) {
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

function resolveProsody(value) {
  if (value === "happy" || value === "开心") return "happy";
  if (value === "sad" || value === "悲伤") return "sad";
  if (value === "slow" || value === "慢速") return "slow";
  if (value === "strict" || value === "严厉") return "strict";
  return "natural";
}

function resolveLibrary(value) {
  if (value === "teacher" || value === "亲切教师") return "teacher";
  if (value === "youth" || value === "活泼青年") return "youth";
  if (value === "serious" || value === "严肃提醒") return "serious";
  return "teacher";
}

function ttsInstructions(nodeConfig = {}) {
  const prosody = resolveProsody(nodeConfig.prosodyKey || nodeConfig.prosody);
  const library = resolveLibrary(nodeConfig.libraryKey || nodeConfig.library);
  const mood = {
    happy: "语气开心、有活力，音调上扬，语速略快。",
    sad: "语气低落、柔和，音调偏低，停顿更明显。",
    slow: "语速明显放慢，吐字清晰，适合课堂讲解。",
    strict: "语气坚定、严肃，重音更清楚，节奏稳定。"
  }[prosody] || "自然、清晰。";
  const role = {
    teacher: "像亲切教师一样温和、耐心、清晰。",
    youth: "像活泼青年一样明亮、有互动感。",
    serious: "像严肃提醒一样沉稳、明确、有边界感。"
  }[library] || "自然中文朗读。";
  return `${role}${mood}`;
}

function voiceKey(library, libraryKey) {
  return resolveLibrary(libraryKey || library);
}

function speedRatio(prosody, prosodyKey) {
  const key = resolveProsody(prosodyKey || prosody);
  if (key === "slow") return 0.78;
  if (key === "happy") return 1.12;
  if (key === "sad") return 0.86;
  if (key === "strict") return 0.96;
  return 1;
}

async function handleTts(req, res) {
  const payload = JSON.parse(await readBody(req) || "{}");
  const text = String(payload.text || "").trim();
  if (!text) {
    sendJson(res, 400, { error: "text is required" });
    return;
  }

  const config = ttsConfig();
  if (!ttsConfigured(config)) {
    sendJson(res, 503, { error: "TTS is not configured." });
    return;
  }

  const nodeConfig = payload.config || {};
  if (config.provider === "qwen") {
    await handleQwenTts(res, config, text, nodeConfig);
    return;
  }
  if (config.provider === "volcengine") {
    await handleVolcengineTts(res, config, text, nodeConfig);
    return;
  }
  sendJson(res, 400, { error: `Unsupported TTS provider: ${config.provider}` });
}

async function handleQwenTts(res, config, text, nodeConfig) {
  const key = voiceKey(nodeConfig.library, nodeConfig.libraryKey);
  const voice = config.qwen.voices[key] || config.qwen.voices.teacher;
  let upstream;
  try {
    upstream = await fetch(`${config.qwen.baseUrl.replace(/\/$/, "")}/services/aigc/multimodal-generation/generation`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${config.qwen.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: config.qwen.model,
        input: {
          text,
          voice,
          language_type: "Chinese",
          instructions: ttsInstructions(nodeConfig),
          optimize_instructions: true
        }
      })
    });
  } catch (err) {
    sendJson(res, 502, {
      error: "Qwen TTS network request failed.",
      detail: err.message,
      cause: err.cause?.message || "",
      url: `${config.qwen.baseUrl.replace(/\/$/, "")}/services/aigc/multimodal-generation/generation`
    });
    return;
  }
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    sendJson(res, upstream.status, { error: data.message || data.error?.message || `Qwen TTS ${upstream.status}` });
    return;
  }
  const audioUrl = data.output?.audio?.url || data.output?.url || data.url;
  if (!audioUrl) {
    sendJson(res, 502, { error: "Qwen TTS did not return an audio URL.", raw: data });
    return;
  }
  sendJson(res, 200, {
    provider: "qwen",
    model: config.qwen.model,
    voice,
    instructions: ttsInstructions(nodeConfig),
    audioUrl
  });
}

async function handleVolcengineTts(res, config, text, nodeConfig) {
  const key = voiceKey(nodeConfig.library, nodeConfig.libraryKey);
  const voice = config.volcengine.voices[key] || config.volcengine.voices.teacher;
  if (!voice) {
    sendJson(res, 503, { error: "Volcengine voice_type is not configured." });
    return;
  }
  const reqid = crypto.randomUUID();
  const upstream = await fetch(config.volcengine.baseUrl, {
    method: "POST",
    headers: {
      "Authorization": `Bearer;${config.volcengine.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      app: {
        appid: config.volcengine.appId,
        token: config.volcengine.token,
        cluster: config.volcengine.cluster
      },
      user: { uid: "voice-flow-lab" },
      audio: {
        voice_type: voice,
        encoding: "mp3",
        speed_ratio: speedRatio(nodeConfig.prosody, nodeConfig.prosodyKey)
      },
      request: {
        reqid,
        text,
        operation: "query"
      }
    })
  });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || data.code) {
    sendJson(res, upstream.status || 502, { error: data.message || `Volcengine TTS ${upstream.status}`, raw: data });
    return;
  }
  const audioBase64 = data.data || data.audio || data.result?.data;
  if (!audioBase64) {
    sendJson(res, 502, { error: "Volcengine TTS did not return audio data.", raw: data });
    return;
  }
  sendJson(res, 200, {
    provider: "volcengine",
    voice,
    reqid,
    audioBase64,
    mime: "audio/mpeg"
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
      const tts = ttsConfig();
      sendJson(res, 200, {
        configured: isRealValue(config.apiKey),
        model: config.model,
        tts: {
          provider: tts.provider || "browser",
          configured: ttsConfigured(tts),
          model: tts.provider === "qwen" ? tts.qwen.model : undefined
        }
      });
      return;
    }
    if (req.method === "POST" && req.url.startsWith("/api/chat")) {
      await handleChat(req, res);
      return;
    }
    if (req.method === "POST" && req.url.startsWith("/api/tts")) {
      await handleTts(req, res);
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
