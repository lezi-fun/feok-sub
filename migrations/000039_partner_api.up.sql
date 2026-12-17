-- 方向 B 合作方 API：专用服务账号 key（只存哈希）+ 域名合作方标记
CREATE TABLE IF NOT EXISTS partner_api_keys (
    id BIGSERIAL PRIMARY KEY,
    partner_id VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL DEFAULT '',
    key_hash VARCHAR(64) NOT NULL UNIQUE,
    key_prefix VARCHAR(20) NOT NULL,
    service_user_id BIGINT NOT NULL REFERENCES users(id),
    created_by BIGINT REFERENCES users(id),
    last_used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_partner_api_keys_partner_id ON partner_api_keys(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_api_keys_service_user_id ON partner_api_keys(service_user_id);

ALTER TABLE domains ADD COLUMN IF NOT EXISTS partner_id VARCHAR(50) NOT NULL DEFAULT '';
ALTER TABLE domains ADD COLUMN IF NOT EXISTS partner_note TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_domains_partner_id ON domains(partner_id);

-- 合作方接入总开关，默认关闭；后台生成第一把 key 时自动开启
INSERT INTO system_settings (setting_key, setting_value, description, created_at, updated_at)
VALUES ('partner_api_enabled', 'false', '合作方 API（方向 B）总开关', NOW(), NOW())
ON CONFLICT (setting_key) DO NOTHING;
