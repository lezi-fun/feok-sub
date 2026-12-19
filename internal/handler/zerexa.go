package handler

import (
	"context"
	"encoding/json"
	"fmt"

	"gorm.io/gorm"

	"opendomain/internal/config"
	"opendomain/internal/models"
	"opendomain/pkg/powerdns"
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

// zerexaOwnerEmail 取域名所有者邮箱（上游接口以邮箱标识账户）。
func zerexaOwnerEmail(db *gorm.DB, domain *models.Domain) (string, error) {
	var owner models.User
	if err := db.First(&owner, domain.UserID).Error; err != nil {
		return "", err
	}
	return owner.Email, nil
}

// zerexaDeleteUpstream 删除上游域名释放名字；未配置 key 时报错不静默。
func zerexaDeleteUpstream(db *gorm.DB, cfg *config.Config, domain *models.Domain) error {
	if !isZerexaRoot(domain.RootDomain) {
		return nil
	}
	email, err := zerexaOwnerEmail(db, domain)
	if err != nil {
		return fmt.Errorf("zerexa delete %s: load owner: %w", domain.FullDomain, err)
	}
	if err := zerexaClient(cfg).Delete(context.Background(), email, domain.FullDomain); err != nil {
		return fmt.Errorf("zerexa delete %s: %w", domain.FullDomain, err)
	}
	return nil
}

// zerexaSetSuspended 合作域名真停解析/恢复：
//   - 默认 NS：child zone 全部记录 disabled（委派在上游不动），恢复启用。
//   - 自定义 NS：suspend 时把上游委派切回 feok 默认 NS 并停 child zone
//     （本地 Nameservers 字段保留原自定义列表）；恢复时切回原列表。
func zerexaSetSuspended(db *gorm.DB, cfg *config.Config, pdns *powerdns.Client, domain *models.Domain, suspended bool) error {
	if !isZerexaRoot(domain.RootDomain) {
		return nil
	}
	defaultNS := cfg.DNS.DefaultNameservers()
	if domain.UseDefaultNameservers {
		if err := pdns.EnsureZone(domain.FullDomain, defaultNS); err != nil {
			return err
		}
		return pdns.SetChildZoneSuspended(domain.FullDomain, suspended)
	}
	email, err := zerexaOwnerEmail(db, domain)
	if err != nil {
		return err
	}
	if suspended {
		if err := pdns.EnsureZone(domain.FullDomain, defaultNS); err != nil {
			return err
		}
		if err := pdns.SetChildZoneSuspended(domain.FullDomain, true); err != nil {
			return err
		}
		return zerexaClient(cfg).UpdateNameservers(context.Background(), email, domain.FullDomain, defaultNS)
	}
	var custom []string
	if err := json.Unmarshal([]byte(domain.Nameservers), &custom); err != nil || len(custom) == 0 {
		custom = defaultNS
	}
	if err := zerexaClient(cfg).UpdateNameservers(context.Background(), email, domain.FullDomain, custom); err != nil {
		return err
	}
	return pdns.SetChildZoneSuspended(domain.FullDomain, false)
}
