# voice-reply Specification

## Purpose
TBD - created by archiving change add-voice-reply. Update Purpose after archive.
## Requirements
### Requirement: 全局语音回复开关
系统 MUST 在 Header 提供一个语音回复的全局切换按钮，默认状态为"开启"。用户的偏好 MUST 持久化到 localStorage。

#### Scenario: 默认开启语音回复
- **WHEN** 用户首次访问网站
- **THEN** 语音回复开关处于开启状态

#### Scenario: 用户关闭语音回复
- **WHEN** 用户点击 Header 的语音开关按钮将其关闭
- **THEN** AI 的后续回复不再自动朗读，且偏好被保存到 localStorage

### Requirement: AI 回复自动朗读
当全局语音开关为开启状态时，系统 MUST 在 AI 回复完成后自动将回复文本发送至 TTS 服务进行语音合成并播放。

#### Scenario: 回复完成后自动播放语音
- **WHEN** AI 回复流式传输结束且全局语音开关为开启
- **THEN** 系统自动调用火山引擎 TTS API 将回复文本转为语音并播放

#### Scenario: 全局语音关闭时不自动播放
- **WHEN** AI 回复流式传输结束且全局语音开关为关闭
- **THEN** 系统不自动播放语音

### Requirement: 单条回复手动播放控制
系统 MUST 在每条 AI 回复消息旁显示一个播放/暂停按钮，用户可手动触发或暂停当前回复的语音朗读。

#### Scenario: 用户手动播放某条回复
- **WHEN** 用户点击某条 AI 回复旁的播放按钮
- **THEN** 系统调用 TTS API 合成该条回复的语音并开始播放，按钮变为暂停图标

#### Scenario: 用户暂停播放
- **WHEN** 语音正在播放中，用户点击暂停按钮
- **THEN** 语音暂停播放，按钮变回播放图标

### Requirement: TTS 服务端代理
系统 MUST 通过 Next.js API 路由代理调用火山引擎 TTS 接口，密钥不暴露给浏览器端。

#### Scenario: 前端请求 TTS
- **WHEN** 前端发送 POST 请求到 `/api/tts`，包含待合成的文本
- **THEN** 服务端使用环境变量中配置的火山引擎凭证调用 TTS 接口，返回音频数据

