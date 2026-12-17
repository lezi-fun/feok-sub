DROP INDEX IF EXISTS idx_domains_partner_id;
ALTER TABLE domains DROP COLUMN IF EXISTS partner_note;
ALTER TABLE domains DROP COLUMN IF EXISTS partner_id;
DROP TABLE IF EXISTS partner_api_keys;
DELETE FROM system_settings WHERE setting_key = 'partner_api_enabled';
