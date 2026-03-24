## 1. Implementation
- [x] 1.1 撤销 `app/components/chat/index.tsx` 中原先基于 Web Speech API 的粗糙实现，保留麦克风按钮的 UI 交互（"正在录音"状态切换）。
- [x] 1.2 在前端使用 `navigator.mediaDevices.getUserMedia` 和 `MediaRecorder` 采集麦克风音频，并将其导出为可上传格式（如 Base64 或 Blob）。
- [x] 1.3 编写 Next.js 后端接口 `app/api/stt/route.ts`，接收前端传来的录音数据，并组装请求调用火山引擎短语音识别 (ASR) 接口。
- [x] 1.4 配置前后端联调，将后端返回的语音识别文本自动追加到聊天框内的文字状态（`query`）中。
- [x] 1.5 在 `.env.example` 和 `.env.local` 中补充 `VOLC_STT_APPID` 和 `VOLC_STT_TOKEN` 等配置项，并在后端代码中兼容旧的 TTS 凭证（Fallback）。
