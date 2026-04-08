# 个人知识库 Web 应用（MVP）

一个面向个人用户的轻量级知识库系统，支持知识采集、AI 加工、语义检索问答、复盘导出。

## 技术栈

- Next.js 16（App Router）
- TypeScript
- Tailwind CSS 4
- Markdown 渲染：`react-markdown` + `remark-gfm`
- 图标：`lucide-react`
- 数据存储：浏览器 `localStorage`

## 当前功能清单

### 账号与基础

- 登录/注册（本地最小鉴权）
- 仪表盘统计（总数 / 已加工 / 收藏）
- 夜间模式切换（本地持久化）
- 移动端底部导航 + 主要页面返回按钮

### 知识库

- 新建知识（文本 / 链接）
- 正文支持直接粘贴图片（Ctrl+V）
- 支持选择本地图片上传并预览
- 知识详情支持编辑与保存（标题、链接、正文、图片）
- 图片点击放大预览
- 删除知识（含确认）
- 列表支持搜索、状态筛选、标签与图片标识

### AI 能力

- AI 摘要与自动标签
- 问答（RAG）：结论 + 证据引用 + 来源链接
- 语义检索：
	- 优先使用外部 Embedding 向量召回
	- 失败自动降级本地语义检索
- Embedding 失败冷却机制（避免重复无效请求）

### 复盘输出

- 自动生成每周复盘 Markdown
- 页面展示“渲染后的 Markdown”
- 一键复制 Markdown
- 导出 `.md` 文件

## 外部模型配置

在“设置”页可配置：

- API Key
- 对话模型（如 `gpt-4.1-mini` / 供应商兼容模型）
- Embedding 模型（如 `text-embedding-3-small`）
- Base URL（OpenAI 兼容）

> 说明：Base URL 推荐填写“基础路径”，例如：`https://api.openai.com/v1` 或 `https://open.bigmodel.cn/api/paas/v4`。

## 本地数据说明

当前版本所有数据保存在浏览器本地，不会提交到仓库：

- `pkb_users`
- `pkb_session`
- `pkb_items`
- `pkb_qa_logs`
- `pkb_settings`

因此：换浏览器或清理站点数据会丢失本地数据。

## 启动方式

```bash
npm install
npm run dev
```

打开：http://localhost:3000

## 质量检查

```bash
npm run lint
npm run build
```

> 为兼容 Windows 中文路径，脚本使用了 `--webpack`。

## 后续建议

- 接入 Supabase/PostgreSQL + `pgvector`
- 将 `localStorage` 迁移为服务端持久化存储
- 增加 URL 正文抓取、PDF/OCR 导入
- 增加多端同步与权限控制
