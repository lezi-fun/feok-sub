-- 方向 A：上架 Zerexa 合作后缀 fj.kg/awa.bz/ccp.tw。
-- 注册走对方 partner API，NS 指向 feok 自有四 NS，解析留在 feok PowerDNS。
-- 对方渠道不限量；本站定价与 feok.uk 一致 100 能量/年、1000 终身。
ALTER TABLE root_domains ADD COLUMN IF NOT EXISTS provider VARCHAR(20) NOT NULL DEFAULT 'local';

INSERT INTO root_domains (domain, description, nameservers, use_default_nameservers,
    is_active, is_new, priority, min_length, max_length, price_per_year, lifetime_price,
    is_free, min_user_level, provider)
VALUES
  ('fj.kg',  '合作后缀 · Zerexa 提供，解析由乐子Domain 托管', '["alpha.feok.uk","bravo.feok.uk","charlie.feok.uk","delta.feok.uk"]', TRUE, TRUE, TRUE, 90, 3, 63, 100, 1000, FALSE, 'normal', 'zerexa'),
  ('awa.bz', '合作后缀 · Zerexa 提供，解析由乐子Domain 托管', '["alpha.feok.uk","bravo.feok.uk","charlie.feok.uk","delta.feok.uk"]', TRUE, TRUE, TRUE, 80, 3, 63, 100, 1000, FALSE, 'normal', 'zerexa'),
  ('ccp.tw', '合作后缀 · Zerexa 提供，解析由乐子Domain 托管', '["alpha.feok.uk","bravo.feok.uk","charlie.feok.uk","delta.feok.uk"]', TRUE, TRUE, TRUE, 70, 3, 63, 100, 1000, FALSE, 'normal', 'zerexa')
ON CONFLICT (domain) DO UPDATE SET provider = 'zerexa', is_active = TRUE;
