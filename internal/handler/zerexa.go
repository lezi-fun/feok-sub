package handler

import (
	"context"
	"fmt"

	"gorm.io/gorm"

	"opendomain/internal/config"
	"opendomain/internal/models"
	"opendomain/pkg/zerexa"
)

// isZerexaRoot 合作方后缀（fj.kg/awa.bz/ccp.tw）：注册走 Zerexa API，
// NS 指向 feok 自有四 NS，DNS 记录继续在 feok PowerDNS 管理。
func isZerexaRoot(rd *models.RootDomain) bool {
	return rd != nil && rd.Provider == "zerexa"
}

func zerexaClient(cfg *config.Config) *zerexa.Client {
	return zerexa.New(cfg.Zerexa.BaseURL, cfg.Zerexa.PartnerID, cfg.Zerexa.APIKey)
}

// zerexaCheckAvailable 上游可用性（本地无记录时才调用）。
func zerexaCheckAvailable(cfg *config.Config, subdomain, root string) (bool, error) {
	return zerexaClient(cfg).CheckAvailable(context.Background(), subdomain, root)
}

// zerexaRegisterUpstream 支付成功后在上游注册（幂等：同邮箱重复提交
// 返回 alreadyRegistered）。失败则整个支付事务回滚，回调重试可恢复。
func zerexaRegisterUpstream(tx *gorm.DB, cfg *config.Config, order *models.Order, rd *models.RootDomain) error {
	if !isZerexaRoot(rd) {
		return nil
	}
	var user models.User
	if err := tx.First(&user, order.UserID).Error; err != nil {
		return fmt.Errorf("zerexa register: load user: %w", err)
	}
	ns := cfg.DNS.DefaultNameservers()
	if err := zerexaClient(cfg).Register(context.Background(), user.Email, order.Subdomain, rd.Domain, ns); err != nil {
		return fmt.Errorf("zerexa register %s: %w", order.FullDomain, err)
	}
	return nil
}

// ensureDomainZone 默认 NS 建 zone：合作后缀只建 child（委派在上游），
// 自有后缀建 child 并发布父区委派。
func ensureDomainZone(h interface {
	EnsureZone(string, []string) error
	EnsureDelegatedZone(string, string, []string) error
}, domain *models.Domain, ns []string) error {
	if isZerexaRoot(domain.RootDomain) {
		return h.EnsureZone(domain.FullDomain, ns)
	}
	return h.EnsureDelegatedZone(domain.FullDomain, domain.RootDomain.Domain, ns)
}
