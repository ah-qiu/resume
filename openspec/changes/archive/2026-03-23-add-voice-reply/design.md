## Context
用户期望 AI 回复内容能被自动朗读。需引入 TTS（文字转语音）能力，使用火山引擎作为合成服务。
项目架构为 Next.js App Router，服务端 API 放在 `app/api/` 下，前端为 React + Hooks。

## Goals / Non-Goals
- Goals:
  - AI 每次回复完成后，如果全局开关打开，自动调用 TTS 朗读内容
  - 用户可在 Header 切换全局语音开/关，偏好存入 localStorage
  - 每条 AI 回复旁有播放/暂停按钮，可手动触发朗读
- Non-Goals:
  - 不做语音输入（STT）
  - 不做实时流式 TTS（第一版使用 V1 非流式接口，简单可靠）
  - 不做多语种/多音色切换 UI（音色通过环境变量配置即可）

## Decisions

### 1. 选用火山引擎 V1 HTTP 非流式接口
- 接口地址: `https://openspeech.bytedance.com/api/v1/tts`
- 原因: 最简单，一次请求返回完整音频 Base64，前端解码后即可播放
- 替代方案: V3 WebSocket 流式接口延迟更低，但实现复杂度高，留待后续优化

### 2. 服务端代理模式
- TTS 密钥（AppID / Token）仅存放在服务端环境变量中，不暴露给浏览器
- 前端调用 `/api/tts`，服务端转发到火山引擎

### 3. 前端音频播放
- 使用 Web Audio API 的 `Audio` 对象播放 mp3 数据
- 用 `useTTS` Hook 管理：`idle | loading | playing | paused` 四状态
- 全局开关状态用 Zustand store 或简单 React Context + localStorage 持久化

### 4. 文本截断
- 火山 V1 接口单次限制（通常 1000 字以内），如果 AI 回复超长，前端截取前 800 字进行合成
- 添加提示："内容较长，仅朗读前 800 字"

## Risks / Trade-offs
- V1 非流式接口在长文本时延迟较高 → 先截断限制，后续可升级 V3
- 火山引擎返回 Base64 编码音频，体积较大 → mp3 格式压缩率足够
- 多条消息快速生成时可能同时播放 → useTTS 维护单例 Audio，新播放会先停止旧的

## Open Questions
- 用户是否需要可选音色切换？（本版本暂不实现）
