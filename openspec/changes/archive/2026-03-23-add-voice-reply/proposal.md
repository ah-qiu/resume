# Change: 添加语音回复功能（火山引擎 TTS）

## Why
当前应用只支持文字对话。用户希望 AI 返回文字后能自动朗读出来，提升交互体验（类似"有声对话"），尤其适合不方便看屏幕的场景。

## What Changes
- 新增服务端 TTS API 路由 (`app/api/tts/route.ts`)，对接火山引擎语音合成 V1 HTTP 接口，将文本转为音频返回给前端。
- 新增前端 `useTTS` Hook，封装调用 TTS API → 播放音频 → 控制播放状态的逻辑。
- 修改 AI 回复组件 (`app/components/chat/answer/index.tsx`)，每条 AI 回复旁增加"播放/暂停"语音按钮。
- 修改 Header 组件 (`app/components/header.tsx`)，增加全局语音开关按钮（默认开启），控制是否自动朗读 AI 回复。
- 新增环境变量 `VOLC_TTS_APPID`、`VOLC_TTS_TOKEN`、`VOLC_TTS_VOICE_TYPE` 用于火山引擎认证和音色配置。
- 修改 `.env.example` 增加这些新环境变量的模板。

## Impact
- Affected specs: `voice-reply`（新增）
- Affected code:
  - `app/api/tts/route.ts`（新增）
  - `hooks/use-tts.ts`（新增）
  - `app/components/chat/answer/index.tsx`（修改）
  - `app/components/header.tsx`（修改）
  - `app/components/index.tsx`（修改：传递语音开关状态）
  - `.env.example`、`.env.local`（修改）
  - `config/index.ts`（修改：导出新配置）
