# 三节点在线签名（共享数据库）

## 为什么不用 AXFR secondary

根域 CNAME 用 PowerDNS LUA 记录现场合成。LUA 合成答案只能在持有
DNSSEC 私钥的服务器上在线签名，AXFR 同步过去的 presigned zone
在 secondary 上合成的 CNAME 没有 RRSIG。用户子域名同时开 DNSSEC
和根域 CNAME 时，验证型解析器轮到 secondary 就判 bogus
（间歇 SERVFAIL）。

## 现行架构（2026-12-15 起）

三台 NS 共用同一份 PowerDNS 数据库，各自在线签名：

- alpha（primary 节点）：面板只写它的 PowerDNS API；MariaDB
  （gmysql 后端）是唯一数据源，53 端口对外应答并在线签名。
- bravo / charlie：PowerDNS 5.1 native 模式（`primary=no`、
  `secondary=no`），`launch=gmysql` 经 Tailscale 直连 alpha 的
  MariaDB（tailnet IP:13306，专用账号按来源 IP 授权）。
- zone 数据、DNSSEC 密钥（cryptokeys 表）都在共享库里，新 zone、
  新密钥、新记录自动对三台生效，不需要 AXFR/NOTIFY/对账脚本；
  `zone-cache-refresh-interval=30`，新 zone 最迟约 30 秒在
  bravo/charlie 可答。
- charlie 公网 53 前有 dnsdist 分流：feok.uk → authoritative
  (5300)，loc/nodeloc → 链 DNS (5353)，其余 → recursor (5354)。

节点配置要点：

```ini
launch=gmysql
gmysql-host=<alpha tailnet IP>
gmysql-port=13306
gmysql-user=pdnsnode
gmysql-password=<专用密码>
gmysql-dbname=pdns
gmysql-dnssec=yes
gmysql-ssl=no
primary=no
secondary=no
enable-lua-records=yes
expand-alias=yes
zone-cache-refresh-interval=30
query-cache-ttl=20
negquery-cache-ttl=20
cache-ttl=20
```

注意：

- 三台 PowerDNS 版本保持一致（现行 5.1.x，PowerDNS 官方源
  auth-51），避免 schema 差异。
- MariaDB 只绑 127.0.0.1 与 tailnet IP，账号按节点 tailnet IP
  分别授权；alpha 宕机时 bravo/charlie 仍可应答已有数据
  （连接池有缓存），但新记录无法写入。
- 旧的 AXFR secondary 配置、SQLite 库与 feok-reconcile 对账
  timer 已停用；回滚 = 恢复旧 pdns.conf（gsqlite3 + secondary）
  并重新启用对账 timer。见 docs/secondary-dns.md（历史方案）。
