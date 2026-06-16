# Vercel 一键上线说明

本项目已经包含 Vercel 所需的最小结构：

- `index.html`：网页入口。
- `api/config.mjs`：线上配置检测接口。
- `api/chat.mjs`：DeepSeek 对话代理。
- `api/tts.mjs`：Qwen / 火山 TTS 代理。
- `lib/vercel-shared.mjs`：线上 API 公共逻辑。
- `vercel.json`：Vercel 函数配置。

## 推荐方式：Vercel 网页导入仓库

1. 打开 <https://vercel.com/> 并登录。
2. 新建项目，导入代码仓库。
3. 如果 Vercel 不能直接导入 Gitee，请先把当前仓库同步到 GitHub，再从 GitHub 导入。
4. Framework Preset 选择 `Other`。
5. Build Command 留空。
6. Output Directory 留空。
7. Install Command 留空或使用默认。
8. 在 Environment Variables 中添加下面配置。
9. 点击 Deploy。

## 必填环境变量

```env
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_API_KEY=你的 DeepSeek Key
DEEPSEEK_MODEL=deepseek-v4-flash

TTS_PROVIDER=qwen
DASHSCOPE_API_KEY=你的阿里云 DashScope Key
QWEN_TTS_MODEL=qwen3-tts-instruct-flash
QWEN_TTS_VOICE_TEACHER=Cherry
QWEN_TTS_VOICE_YOUTH=Cherry
QWEN_TTS_VOICE_SERIOUS=Cherry
```

## 部署后检查

假设 Vercel 给出的域名是：

```text
https://你的项目名.vercel.app
```

先打开：

```text
https://你的项目名.vercel.app/api/config
```

如果看到：

```json
{
  "configured": true,
  "tts": {
    "provider": "qwen",
    "configured": true
  }
}
```

说明后端代理和环境变量已经生效。

然后打开：

```text
https://你的项目名.vercel.app/
```

即可直接体验网页。

## 注意

- 不要把 `app.env` 上传到公开仓库，真实密钥只填到 Vercel 的 Environment Variables。
- 麦克风识别依赖浏览器 Web Speech API，推荐使用新版 Edge 或 Chrome。
- Vercel 会自动提供 HTTPS，浏览器麦克风权限会比 `file://` 或普通 HTTP 稳定。
