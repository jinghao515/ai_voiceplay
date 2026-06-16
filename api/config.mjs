import { apiConfig, isRealValue, json, preflight, ttsConfig, ttsConfigured } from "../lib/vercel-shared.mjs";

export const config = { runtime: "nodejs" };

export default async function handler(request) {
  const cors = preflight(request);
  if (cors) return cors;

  const config = apiConfig();
  const tts = ttsConfig();
  return json({
    configured: isRealValue(config.apiKey),
    model: config.model,
    tts: {
      provider: tts.provider || "browser",
      configured: ttsConfigured(tts),
      model: tts.provider === "qwen" ? tts.qwen.model : undefined
    }
  });
}
