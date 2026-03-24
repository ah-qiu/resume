# Change: Add Voice-to-Text Input Feature

## Why
用户希望能够通过语音直接输入对话内容，从而提升在移动端或不方便打字场景下的使用体验。另外，基于跨平台一致性和稳定性考虑，需要摒弃浏览器原生的语音识别，改用火山引擎服务端短语音识别接口。

## What Changes
- 在聊天输入框区域（`app/components/chat/index.tsx`）保留/新增一个麦克风按钮。
- 在前端使用 `MediaRecorder` API 获取用户的录音（音频流）。
- 新增 Next.js API 路由 `app/api/stt/route.ts`，接收前端传来的音频并代理调用火山引擎语音识别（ASR/STT）API。
- 将火山引擎返回的文本结果填充至现有聊天输入框中。

## Impact
- Affected specs: `voice-input`
- Affected code: `app/components/chat/index.tsx`, `app/api/stt/route.ts` (NEW), `.env.local` (NEW variables)
