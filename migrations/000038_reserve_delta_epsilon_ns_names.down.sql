-- 回滚：从保留名单移除 delta/epsilon
UPDATE system_settings
SET setting_value = (
  SELECT string_agg(DISTINCT trim(x), ',' ORDER BY trim(x))
  FROM unnest(string_to_array(setting_value, ',')) AS x
  WHERE trim(x) <> '' AND trim(x) NOT IN ('delta', 'epsilon')
), updated_at = NOW()
WHERE setting_key = 'subdomain_blacklist';
