# Secondary DNS 同步用户 zone（历史方案，已被在线签名取代）

> 2026-12-15 起生产已改为三节点共享数据库在线签名，见
> [online-signing.md](online-signing.md)。AXFR presigned secondary
> 无法给 LUA 合成答案签名，DNSSEC + 根域 CNAME 会间歇 bogus，
> 本页仅保留作回滚参考。

面板为每个子域名创建独立的 delegated zone（父区里有 NS delegation）。
要让 secondary 能回答这些 zone（尤其是根域 CNAME），注意两个坑：

## 1. supermasters 登记名必须与 zone 的 NS 一致

PowerDNS autosecondary 收到未知 zone 的 NOTIFY 后，会向 supermaster
查询该 zone 的 NS，只有 `supermasters` 表里登记的 nameserver 名字
出现在 NS 列表中才愿意托管。NS 改名后必须同步更新登记，否则日志报
`Unable to find backend willing to host ... for potential supermaster`：

```sql
UPDATE supermasters SET nameserver='alpha.ns.example.com'
WHERE ip='<primary-ip>';
```

## 2. 根域 LUA CNAME 的 zone 无法靠 autosecondary 创建

根域 CNAME 用 LUA 记录拉平。autosecondary 检查 NS 时，NS 查询会被
合成的 CNAME 回答，找不到 NS，zone 建不出来（日志
`did not find NS for ... at: <primary>`）。

解决办法是在每台 secondary 上跑一个对账脚本（systemd timer，
每 2 分钟一次）：

1. 从 primary AXFR 父区，解析出 delegation 到本组 NS 的子 zone 列表
   （delegation 到外部 NS 的子域名自动排除）；
2. 本地缺失的 zone 用 `pdnsutil create-secondary-zone` 补建，
   设置 `AXFR-MASTER-TSIG` metadata，`pdns_control rediscover`
   后 `pdns_control retrieve`（不 rediscover 的话运行中的 pdns
   不认识新 zone，只会回 referral）；
3. 本地有但父区已无 delegation 的 zone，连续 3 次对账都缺失后删除
   （防误删的宽限期）。

AXFR 前先校验父区 SOA 存在，AXFR 失败时什么都不做。
primary 侧需把 secondary IP 加入 `allow-axfr-ips` 并对每个 zone
设置 `TSIG-ALLOW-AXFR`，secondary 侧 `enable-lua-records=yes`
才能合成根域 CNAME 回答。

新用户 zone 最迟一个对账周期（2 分钟）同步到所有 secondary；
删除后约 6 分钟清理。
