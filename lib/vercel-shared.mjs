export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,authorization"
    }
  });
}

export function preflight(request) {
  return request.method === "OPTIONS" ? json({ ok: true }) : null;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function isRealValue(value) {
  return Boolean(value && !/^replace-with-/i.test(String(value).trim()));
}

export function apiConfig() {
  return {
    baseUrl: process.env.DEEPSEEK_BASE_URL || process.env.API_BASE_URL || "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY || process.env.API_KEY || "",
    model: process.env.DEEPSEEK_MODEL || process.env.API_MODEL || "deepseek-v4-flash"
  };
}

export function ttsConfig() {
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

export function ttsConfigured(config = ttsConfig()) {
  if (config.provider === "qwen") return isRealValue(config.qwen.apiKey);
  if (config.provider === "volcengine") {
    return [config.volcengine.appId, config.volcengine.token, config.volcengine.cluster].every(isRealValue);
  }
  return false;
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

export function ttsInstructions(nodeConfig = {}) {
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

export function voiceKey(library, libraryKey) {
  return resolveLibrary(libraryKey || library);
}

export function speedRatio(prosody, prosodyKey) {
  const key = resolveProsody(prosodyKey || prosody);
  if (key === "slow") return 0.78;
  if (key === "happy") return 1.12;
  if (key === "sad") return 0.86;
  if (key === "strict") return 0.96;
  return 1;
}
