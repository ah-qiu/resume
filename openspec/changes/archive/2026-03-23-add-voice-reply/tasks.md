## 1. 环境配置
- [x] 1.1 在 `.env.example` 和 `.env.local` 中添加 `VOLC_TTS_APPID`、`VOLC_TTS_TOKEN`、`VOLC_TTS_VOICE_TYPE` 环境变量

## 2. 服务端 TTS API
- [x] 2.1 新建 `app/api/tts/route.ts`，实现 POST handler 接收文本、调用火山引擎 V1 TTS 接口、返回音频 Base64

## 3. 前端 Hook
- [x] 3.1 新建 `hooks/use-tts.ts`，封装 TTS 请求 + Audio 播放 + 状态管理（idle/loading/playing/paused）

## 4. 全局语音开关
- [x] 4.1 修改 `app/components/header.tsx`，增加语音开/关切换按钮（默认开启），状态存 localStorage
- [x] 4.2 修改 `app/components/index.tsx`，将语音开关状态通过 props 传到 Chat 和 Answer 组件

## 5. AI 回复语音播放
- [x] 5.1 修改 `app/components/chat/answer/index.tsx`，增加播放/暂停按钮调用 useTTS
- [x] 5.2 实现"回复完成时自动播放"逻辑：当 `isResponding` 从 true 变为 false、且全局开关开启时，自动调用 TTS

## 6. 验证
- [ ] 6.1 本地启动 `pnpm dev`，发送一条消息，验证 AI 回复后自动朗读
- [ ] 6.2 点击 Header 语音开关关闭，再发消息，验证不再自动朗读
- [ ] 6.3 手动点击某条回复旁的播放按钮，验证可手动触发播放/暂停
