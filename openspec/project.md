# 项目上下文

## 目标与用途
本项目 (`webapp-conversation`) 是一个基于对话的 Web 应用程序，可能是为简历相关或 AI 辅助对话（集成了 `dify-client`）制作的客户端系统。

## 技术栈
本项目主要使用以下技术和库：
- **核心框架:** Next.js (App Router), React, TypeScript
- **状态管理:** Zustand, ahooks, swr
- **样式与 UI:** Tailwind CSS, Headless UI, Floating UI, classnames, Sass
- **Markdown 与富文本:** React Markdown, remark/rehype 插件 (支持 GFM, math/katex)
- **其他关键依赖:** dify-client (AI 服务对接), Axios, Monaco Editor, i18next (国际化)

## 项目规范

### 代码风格
- 使用 ESLint 和 husky 配合 lint-staged 保证提交前的代码质量。
- 遵循 TypeScript 强类型规范。
- 样式使用 Tailwind CSS 的工具类风格。

### 架构模式
- 基于 Next.js 的 React Server Components 和 Client Components 混合架构。
- 使用 `app/` 目录组织路由，`components/`, `hooks/`, `utils/`, `service/` 隔离关注点。

### 测试策略
- 前端交互手工验证。
- 后台接口与模型对话功能需与 Dify 或相应的 AI 后端联调测试。

### Git 工作流
- 提交信息必须遵循 Git 常规规范（如 `feat:`, `fix:` 等），**并且必须使用中文**书写（根据用户规则）。
- 变更通过 `openspec` 进行需求提案和规格驱动的开发管理。

## 领域背景
本项目涉及 AI 文本生成、公式渲染（Katex）、代码高亮展示，主要依托 Next.js 实现高性能的互动式 Web 界面。

## 关键约束
- 【用户全局规则】**所有沟通及文档输出、提交记录都必须严格使用简体中文。**
- AI 对接必须考虑流式输出（使用 `eventsource-parser` 等）。
- 若涉及到小程序云函数开发，必须在任务后显式提示用户重新上传云函数（尽管目前看起来是个 Next.js Web 项目）。

## 外部依赖
- 可能依赖 Dify 或其大模型 API 层。
