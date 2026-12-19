DELETE FROM root_domains WHERE domain IN ('fj.kg','awa.bz','ccp.tw') AND provider = 'zerexa';
ALTER TABLE root_domains DROP COLUMN IF EXISTS provider;
