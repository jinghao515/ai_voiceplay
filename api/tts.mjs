import { randomUUID } from "node:crypto";
import { isRealValue, json, preflight, readJson, speedRatio, ttsConfig, ttsConfigured, ttsInstructions, voiceKey } from "../lib/vercel-shared.mjs";

export const config = { runtime: "nodejs", maxDuration: 30 };

export default async function handler(request) {
  const cors = preflight(request);
  if (cors) return cors;
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);

  const payload = await readJson(request);
  const text = String(payload.text || "").trim();
  if (!text) return json({ error: "text is required" }, 400);

  const config = ttsConfig();
  if (!ttsConfigured(config)) {
    return json({ error: "TTS is not configured." }, 503);
  }

  const nodeConfig = payload.config || {};
  if (config.provider === "qwen") {
    const key = voiceKey(nodeConfig.library, nodeConfig.libraryKey);
    const voice = config.qwen.voices[key] || config.qwen.voices.teacher;
    const upstream = await fetch(`${config.qwen.baseUrl.replace(/\/$/, "")}/services/aigc/multimodal-generation/generation`, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${config.qwen.apiKey}`,
        "content-type": "application/json"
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
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return json({ error: data.message || data.error?.message || `Qwen TTS ${upstream.status}` }, upstream.status);
    }
    const audioUrl = data.output?.audio?.url || data.output?.url || data.url;
    if (!audioUrl) return json({ error: "Qwen TTS did not return an audio URL.", raw: data }, 502);
    return json({
      provider: "qwen",
      model: config.qwen.model,
      voice,
      instructions: ttsInstructions(nodeConfig),
      audioUrl
    });
  }

  if (config.provider === "volcengine") {
    const key = voiceKey(nodeConfig.library, nodeConfig.libraryKey);
    const voice = config.volcengine.voices[key] || config.volcengine.voices.teacher;
    if (!isRealValue(voice)) return json({ error: "Volcengine voice_type is not configured." }, 503);
    const reqid = randomUUID();
    const upstream = await fetch(config.volcengine.baseUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer;${config.volcengine.token}`,
        "content-type": "application/json"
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
      return json({ error: data.message || `Volcengine TTS ${upstream.status}`, raw: data }, upstream.status || 502);
    }
    const audioBase64 = data.data || data.audio || data.result?.data;
    if (!audioBase64) return json({ error: "Volcengine TTS did not return audio data.", raw: data }, 502);
    return json({
      provider: "volcengine",
      voice,
      reqid,
      audioBase64,
      mime: "audio/mpeg"
    });
  }

  return json({ error: `Unsupported TTS provider: ${config.provider}` }, 400);
}
