# 乐子Domain Next.js 前端

`web-next` 使用 Next.js 16 App Router、React 19 和 TypeScript，接入同一套 Go API。它目前承载首页、NodeLoc 登录及回调、管理员邮箱登录、邮件验证与密码恢复、用户概览、域名列表、DNS 记录管理和 DNSSEC。域名查询依照现有 API 要求登录，用户输入会在登录往返后恢复。

结账、订单、续期、转移、名称服务器设置、账户资料、公开内容页与管理后台由现有 Vue 应用处理。Next.js 在同一站点下代理这些路径，因此旧页面可继续读取原有登录状态。新版域名页通过 `/domains?d=<id>&legacy=1` 进入完整设置。旧的 `/domains/<id>/dns` 链接会跳转到新版对应域名。

## 运行

需要 Node.js 20.9 或更高版本。先运行已有 Go API，以下示例假设其监听 8000 端口。若是 Docker Compose 默认映射，将 API 源地址改为 `http://127.0.0.1:18000`。

在一个终端准备 Vue 应用，以便同时访问尚在迁移的页面。

```bash
cd web
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 3000 --strictPort
```

在另一个终端启动 Next.js。

```bash
cd web-next
cp .env.example .env.local
npm ci
npm run dev
```

打开 `http://localhost:3001`。通过 NodeLoc 登录时，Go 的 `FRONTEND_URL` 设为新版站点的对外地址，OAuth 服务端的回调仍指向现有的 `/api/auth/nodeloc/callback`。测试时可使用原有管理员邮箱入口 `/login?admin=1`。

`FEOK_API_ORIGIN` 指向 Go API，`FEOK_LEGACY_ORIGIN` 指向提供 Vue 构建产物的独立 HTTP 服务。部署新版前，在构建环境配置这两个源地址，运行 `npm run build` 后使用 `npm run start`。两个上游都需要能够从 Next.js 服务访问。既有 Docker Compose 仍可按原方式启动后端。
