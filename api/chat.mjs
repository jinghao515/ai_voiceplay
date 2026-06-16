import { apiConfig, isRealValue, json, preflight, readJson } from "../lib/vercel-shared.mjs";

export const config = { runtime: "nodejs", maxDuration: 30 };

export default async function handler(request) {
  const cors = preflight(request);
  if (cors) return cors;
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);

  const config = apiConfig();
  if (!isRealValue(config.apiKey)) {
    return json({ error: "DeepSeek API key is not configured." }, 503);
  }

  const payload = await readJson(request);
  const message = String(payload.message || "").trim();
  if (!message) return json({ error: "message is required" }, 400);

  const nodeConfig = payload.config || {};
  const upstream = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${config.apiKey}`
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
    return json({ error: data.error?.message || `DeepSeek API ${upstream.status}` }, upstream.status);
  }

  return json({
    model: config.model,
    reply: data.choices?.[0]?.message?.content?.trim() || ""
  });
}
