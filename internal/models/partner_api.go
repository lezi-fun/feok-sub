package models

import "time"

// PartnerAPIKey 合作方专用服务账号的 API key（方向 B：合作方服务端调用本站）。
// 明文 key 只在后台生成时返回一次，库里只存 SHA-256 哈希。
type PartnerAPIKey struct {
	ID            uint       `gorm:"primarykey" json:"id"`
	PartnerID     string     `gorm:"size:50;not null;index" json:"partner_id"`
	Name          string     `gorm:"size:100" json:"name"`
	KeyHash       string     `gorm:"size:64;not null;uniqueIndex" json:"-"`
	KeyPrefix     string     `gorm:"size:20;not null" json:"key_prefix"`
	ServiceUserID uint       `gorm:"not null;index" json:"service_user_id"`
	CreatedBy     *uint      `json:"created_by,omitempty"`
	LastUsedAt    *time.Time `json:"last_used_at,omitempty"`
	RevokedAt     *time.Time `json:"revoked_at,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

func (PartnerAPIKey) TableName() string {
	return "partner_api_keys"
}
