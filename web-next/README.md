# 乐子Domain

全站使用 Next.js 16 App Router 和 React 19，公开页面、用户工作区、结账、支付回调、域名设置和管理后台都由 `web-next` 提供。前端仅向 Go 服务转发 `/api/*` 和 `/health`。原 `web` 目录保留历史实现，构建与运行均不依赖它。

## 本地开发

使用 Node.js 22 或 24，在本目录执行以下命令。

```bash
cp .env.example .env.local
npm ci
npm run dev
```

打开 http://127.0.0.1:3001 。默认 Go API 为 http://127.0.0.1:18000 。直接运行 Go 时，按实际地址修改 `FEOK_API_ORIGIN`。此值在构建时写入转发配置，修改后需要重新构建。前端与 Go API 无需分别对浏览器开放跨域访问。

```bash
npm run build
npm run typecheck
npm start
```

`npm start` 将静态资源复制到独立运行目录，默认监听 `127.0.0.1:3001`。可以使用 `FEOK_BIND_HOST` 和 `PORT` 调整监听地址。Docker 直接运行独立服务，静态资源已在构建阶段复制。

## 生产部署

在项目根目录配置 `.env`，将 `FRONTEND_URL` 设为不带尾斜杠的公开站点地址，并为 NodeLoc 配置同一站点下的 `/api/auth/nodeloc/callback`。已有环境可以用 `docker compose up -d --build app frontend` 更新两项服务。前端容器经 Compose 网络访问 `http://app:8000`，宿主机默认端口分别为前端 3001、API 18000。

将原来指向静态站点的根路径改为反向代理。下面的 Nginx 片段放在已有的 HTTPS 站点配置内，保留已有证书配置。若上游单独代理 `/api/`，也要在该路径关闭缓冲，以便授权回调在完成前显示进度。

```nginx
location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
}
```

上线后检查首页、`/dashboard`、`/admin`、`/pages/documentation` 和 `/health`。管理员邮箱登录入口为 `/login?admin=1`。旧的 `/domains/<id>/dns` 链接会转到同一域名的管理页。用户仍可通过 `/domains?d=<id>` 定位具体域名。
