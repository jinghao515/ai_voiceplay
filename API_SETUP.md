# API 配置申请与填写指南

本项目已经配置好后端代理：

- `/api/chat` 调用 DeepSeek，负责生成回复文本。
- `/api/tts` 调用 Qwen3 TTS 或火山引擎 TTS，负责生成真实音频。
- 如果云端 TTS 未配置或调用失败，网页会自动回退到浏览器内置朗读。

## 1. 创建 app.env

在项目根目录复制模板：

```powershell
cd "D:\桌面\初中ppt new\voice-flow-lab"
copy app.env.example app.env
```

然后只编辑 `app.env`。不要把真实密钥写进 `app.env.example`，也不要提交 `app.env`。

## 2. DeepSeek API 申请与填写

用途：让左侧 AI 对话像正常助手一样回答问题。

申请步骤：

1. 打开 DeepSeek Platform：https://platform.deepseek.com/
2. 注册或登录账号。
3. 进入 API Keys / API 密钥页面。
4. 新建 API Key。
5. 复制生成的密钥。

填写到 `app.env`：

```env
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_API_KEY=你的DeepSeek密钥
DEEPSEEK_MODEL=deepseek-v4-flash
```

官方文档说明 DeepSeek 使用 OpenAI 兼容接口，`base_url` 为 `https://api.deepseek.com`，当前推荐模型包含 `deepseek-v4-flash` 和 `deepseek-v4-pro`。

## 3. Qwen3 TTS 申请与填写

用途：让“语音库”和“韵律处理”节点真正影响云端合成音频。

推荐优先使用 Qwen3 TTS，因为它支持 `instructions`，适合把“开心、悲伤、慢速、严厉”和“亲切教师、活泼青年、严肃提醒”转成声音描述。

申请步骤：

1. 打开阿里云百炼控制台：https://bailian.console.aliyun.com/
2. 登录阿里云账号。
3. 开通百炼 / Model Studio。
4. 进入 API Key 页面。
5. 新建或复制 API Key。
6. 确认所在地域支持 Qwen3 TTS。北京和新加坡地域的 API Key 可能不同。

填写到 `app.env`：

```env
TTS_PROVIDER=qwen

DASHSCOPE_API_KEY=你的阿里云百炼APIKey
QWEN_TTS_BASE_URL=https://dashscope.aliyuncs.com/api/v1
QWEN_TTS_MODEL=qwen3-tts-instruct-flash
QWEN_TTS_VOICE_TEACHER=Cherry
QWEN_TTS_VOICE_YOUTH=Cherry
QWEN_TTS_VOICE_SERIOUS=Cherry
```

音色说明：

- `QWEN_TTS_VOICE_TEACHER` 对应网页节点“亲切教师”。
- `QWEN_TTS_VOICE_YOUTH` 对应网页节点“活泼青年”。
- `QWEN_TTS_VOICE_SERIOUS` 对应网页节点“严肃提醒”。

如果你暂时不知道可用音色，先都填 `Cherry`，验证通路后再换成官方音色列表里的 voice 参数。

## 4. 火山引擎 TTS 申请与填写

用途：使用火山引擎 / 豆包语音真实音色。

申请步骤：

1. 打开火山引擎控制台：https://console.volcengine.com/
2. 搜索并进入“语音技术”或“豆包语音”。
3. 开通语音合成能力。
4. 创建应用，获取 `AppID`、`Token`、`Cluster`。
5. 在音色管理或接口文档中找到可用的 `voice_type`。
6. 为三个课堂节点分别选择音色 ID。

填写到 `app.env`：

```env
TTS_PROVIDER=volcengine

VOLC_TTS_APP_ID=你的AppID
VOLC_TTS_TOKEN=你的Token
VOLC_TTS_CLUSTER=你的Cluster
VOLC_TTS_BASE_URL=https://openspeech.bytedance.com/api/v1/tts
VOLC_TTS_VOICE_TEACHER=亲切教师音色voice_type
VOLC_TTS_VOICE_YOUTH=活泼青年音色voice_type
VOLC_TTS_VOICE_SERIOUS=严肃提醒音色voice_type
```

火山引擎 HTTP 非流式接口使用 `https://openspeech.bytedance.com/api/v1/tts`。注意它的认证头格式是 `Authorization: Bearer;你的Token`，项目代码已经按这个格式处理。

## 5. 启动和检查

保存 `app.env` 后，重新启动服务：

```powershell
cd "D:\桌面\初中ppt new\voice-flow-lab"
.\start_server.ps1
```

如果你已经安装并配置了 Node.js，也可以运行 `node server.js`。如果提示 `node` 无法识别，请使用 `start_server.ps1` 或双击 `start_server.bat`。

打开：

```text
http://localhost:8123/
```

检查后端配置：

```text
http://localhost:8123/api/config
```

配置 DeepSeek 成功时应看到：

```json
{
  "configured": true,
  "model": "deepseek-v4-flash"
}
```

配置 Qwen3 TTS 成功时还会看到：

```json
{
  "tts": {
    "provider": "qwen",
    "configured": true,
    "model": "qwen3-tts-instruct-flash"
  }
}
```

配置火山 TTS 成功时会看到：

```json
{
  "tts": {
    "provider": "volcengine",
    "configured": true
  }
}
```

## 6. 常见问题

如果 DeepSeek 不生效：

- 确认 `app.env` 文件和 `server.js` 在同一目录。
- 确认启动后访问的是 `http://localhost:8123/`，不是直接双击 HTML。
- 打开 `http://localhost:8123/api/config` 看 `configured` 是否为 `true`。

如果 Qwen3 TTS 不生效：

- 确认 `TTS_PROVIDER=qwen`。
- 确认 `DASHSCOPE_API_KEY` 是百炼 / Model Studio 的 API Key。
- 确认 API Key 的地域支持 `qwen3-tts-instruct-flash`。
- 先把三个 voice 都填 `Cherry` 测通，再换成其他音色。

如果火山 TTS 不生效：

- 确认 `TTS_PROVIDER=volcengine`。
- 确认 AppID、Token、Cluster 都来自同一个应用。
- 确认三个 `VOLC_TTS_VOICE_*` 填的是可用的 `voice_type`，不是显示名称。
- 火山接口返回错误时，网页会回退浏览器朗读，终端会显示更具体的错误信息。
