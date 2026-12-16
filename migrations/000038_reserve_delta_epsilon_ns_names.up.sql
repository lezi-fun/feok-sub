-- 保留 delta/epsilon：后续 NS 节点计划（alpha/bravo/charlie 之后按希腊字母顺序）
UPDATE system_settings
SET setting_value = (
  SELECT string_agg(DISTINCT trim(x), ',' ORDER BY trim(x))
  FROM unnest(string_to_array(setting_value || ',delta,epsilon', ',')) AS x
  WHERE trim(x) <> ''
), updated_at = NOW()
WHERE setting_key = 'subdomain_blacklist';
