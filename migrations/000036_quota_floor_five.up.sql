-- 每人额度下限提升到 5：等级默认额度与存量用户同步提升（只升不降）
UPDATE system_settings SET setting_value = '5'
 WHERE setting_key IN ('quota_normal', 'quota_basic')
   AND setting_value ~ '^[0-9]+$' AND setting_value::int < 5;
UPDATE users SET domain_quota = 5 WHERE domain_quota < 5;
ALTER TABLE users ALTER COLUMN domain_quota SET DEFAULT 5;
