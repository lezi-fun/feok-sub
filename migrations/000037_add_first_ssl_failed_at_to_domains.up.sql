-- SSL 无效单独计时：满 30 天 suspend、满 90 天删除（与宕机 7/30 天计时分开）
ALTER TABLE domains ADD COLUMN IF NOT EXISTS first_ssl_failed_at TIMESTAMP NULL DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_domains_first_ssl_failed_at ON domains(first_ssl_failed_at);

-- 存量回填：当前 SSL 无效且网站在线的域名，从扫描历史中首次连续失败时间起算
-- （最近一次 SSL 成功之后的第一条失败记录；从未成功则取第一条失败记录）
UPDATE domains d
SET first_ssl_failed_at = (
    SELECT MIN(sc.scanned_at)
    FROM domain_scans sc
    WHERE sc.domain_id = d.id
      AND sc.scan_type = 'ssl'
      AND sc.status = 'failed'
      AND sc.scanned_at > COALESCE((
          SELECT MAX(sc2.scanned_at)
          FROM domain_scans sc2
          WHERE sc2.domain_id = d.id
            AND sc2.scan_type = 'ssl'
            AND sc2.status = 'success'
      ), '1970-01-01'::timestamp)
)
WHERE d.first_ssl_failed_at IS NULL
  AND EXISTS (
      SELECT 1 FROM domain_scan_summaries s
      WHERE s.domain_id = d.id
        AND s.ssl_status = 'invalid'
        AND s.http_status = 'online'
  );
