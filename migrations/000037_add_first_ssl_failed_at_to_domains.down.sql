DROP INDEX IF EXISTS idx_domains_first_ssl_failed_at;
ALTER TABLE domains DROP COLUMN IF EXISTS first_ssl_failed_at;
