-- 回滚等级默认额度与列默认值；存量用户已提升的额度不回收
UPDATE system_settings SET setting_value = '2' WHERE setting_key = 'quota_normal';
UPDATE system_settings SET setting_value = '3' WHERE setting_key = 'quota_basic';
ALTER TABLE users ALTER COLUMN domain_quota SET DEFAULT 2;
