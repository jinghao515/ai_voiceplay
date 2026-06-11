# 语音识别与语音合成流程交互实验

这是一个面向课堂演示的静态网页。左侧是类豆包语音对话界面，右侧是语音识别、对话处理与语音合成的节点连线实验区。

## 使用方式

1. 推荐在本目录运行后端代理服务后打开页面：双击 `start_server.bat`，或在 PowerShell 运行 `.\start_server.ps1`，再访问 `http://localhost:8123/`。不要直接用 `file://` 打开，否则浏览器可能反复询问麦克风权限。
2. 右侧画布初始为空。先从“节点信息简介”中拖入节点，再从节点右侧圆点连到下一个节点左侧圆点。
3. 也可以点击“自动搭建推荐流程”进行教师快速演示。
4. 点击“开始流动”，观察数据如何从声音变成文字，再从文字变成语音。
5. 测试数据在页面底部，展开后点击每个数据卡右侧方框选择测试样例。一次只能选择一个样例。
6. 左侧点击麦克风按钮，允许一次麦克风权限后会保持对话会话：用户说完约 5 秒后自动处理，朗读结束后自动恢复监听，直到点击结束按钮。
7. 在流程画布中按住 `Ctrl` 并滚动鼠标滚轮，可以缩放画布，便于整体预览或查看单个节点。
8. 信息变化日志只记录整次流程。点击某次流程日志后，所有节点会临时展开该次输入、输出、配置和耗时，关闭日志后恢复原来的节点位置。

## API 配置

详细申请步骤见 [API_SETUP.md](API_SETUP.md)。你只需要复制 `app.env.example` 为 `app.env`，再填入 DeepSeek、Qwen3 TTS 或火山 TTS 的真实配置。

网页不再显示 API Key 输入框。需要调用 DeepSeek 时，把 `app.env.example` 复制为 `app.env`，填写：

```env
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_API_KEY=你的密钥
DEEPSEEK_MODEL=deepseek-v4-flash
```

`app.env` 和 `.env` 已加入 `.gitignore`，不要提交真实密钥。纯前端静态网页在 Gitee Pages 上无法安全保存私密 API Key；公开部署时建议增加后端代理，由后端读取环境变量并转发模型请求。

本项目已内置一个本地后端代理 `server.js`：

```bash
node server.js
```

如果 PowerShell 提示 `node` 不是可识别命令，说明 Node.js 没有加入系统 PATH。可以改用：

```powershell
.\start_server.ps1
```

或直接双击：

```text
start_server.bat
```

打开 `http://localhost:8123/` 后，网页会优先检测 `/api/config`，再通过 `/api/chat` 调用 DeepSeek。这样 API Key 留在后端环境变量或 `app.env` 中，不会出现在网页输入框里。

如果只用 Gitee Pages 这类静态托管，后台环境变量不会自动被网页读取，页面会回退到本地规则回复。要在线体验真实 API，需要把 `server.js` 部署到支持 Node.js 的服务器，或提供等价的后端代理地址。

## 语音能力说明

- 语音识别：使用浏览器 Web Speech API，Chrome/Edge 在 `localhost` 或 HTTPS 下更稳定。
- 语音合成：使用浏览器 SpeechSynthesis API。
- 语音合成：如果 `app.env` 配置了 Qwen3 TTS 或火山 TTS，网页会优先播放云端合成音频；未配置或调用失败时回退浏览器 SpeechSynthesis。
- 节点选择会影响前端演示：特征提取会改变右侧识别置信度与说明；韵律处理会改变云端 TTS 指令或浏览器朗读参数；语音库会映射到“亲切教师、活泼青年、严肃提醒”对应音色。
