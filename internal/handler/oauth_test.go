package handler

import (
	"testing"

	"opendomain/internal/models"
)

func TestNodelocReloginKeepsBonusQuota(t *testing.T) {
	db := newTestDB(t)
	if err := db.AutoMigrate(&models.SystemSetting{}); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	h := NewOAuthHandler(db, testConfig())

	cases := []struct {
		name      string
		fromLevel string
		toLevel   string
		quota     int
		want      int
	}{
		{"same level", "basic", "basic", 3 + 3, 3 + 3},
		{"upgrade", "basic", "member", 3 + 3, 5 + 3},
		{"downgrade", "member", "basic", 5 + 3, 3 + 3},
	}
	for i, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			oauthID := string(rune('a' + i))
			u := createTestUser(t, db, tc.name+"@example.com", true, func(u *models.User) {
				u.Provider = "nodeloc"
				u.OAuthID = &oauthID
				u.UserLevel = tc.fromLevel
				u.DomainQuota = tc.quota
			})

			if _, err := h.findOrCreateOAuthUser("nodeloc", oauthID, u.Email, u.Username, "", "127.0.0.1", tc.toLevel, GetQuotaForLevel(db, tc.toLevel)); err != nil {
				t.Fatalf("login: %v", err)
			}

			var got models.User
			db.First(&got, u.ID)
			if got.DomainQuota != tc.want || got.UserLevel != tc.toLevel {
				t.Fatalf("got quota %d level %s, want %d %s", got.DomainQuota, got.UserLevel, tc.want, tc.toLevel)
			}
		})
	}
}

func TestNodelocCallbackBindsAdmin(t *testing.T) {
	db := newTestDB(t)
	if err := db.AutoMigrate(&models.SystemSetting{}); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	cfg := testConfig()
	cfg.OAuth.NodelocAdminUsernames = "lezi-fun, Boss"
	h := NewOAuthHandler(db, cfg)

	// 已有用户（手动管理员）在白名单内：回调后保持管理员，返回结构体同步
	oid1 := "1001"
	u1 := createTestUser(t, db, "lezi@example.com", true, func(u *models.User) {
		u.Provider = "nodeloc"
		u.OAuthID = &oid1
		u.IsAdmin = false
	})
	got, err := h.findOrCreateOAuthUser("nodeloc", oid1, u1.Email, "lezi-fun", "", "127.0.0.1", "basic", GetQuotaForLevel(db, "basic"))
	if err != nil || !got.IsAdmin {
		t.Fatalf("whitelisted relogin: admin=%v err=%v", got.IsAdmin, err)
	}
	var dbUser models.User
	db.First(&dbUser, u1.ID)
	if !dbUser.IsAdmin {
		t.Fatal("whitelisted relogin: db is_admin not set")
	}

	// 白名单外手动管理员：回调回收
	oid2 := "1002"
	u2 := createTestUser(t, db, "other@example.com", true, func(u *models.User) {
		u.Provider = "nodeloc"
		u.OAuthID = &oid2
		u.IsAdmin = true
	})
	got, err = h.findOrCreateOAuthUser("nodeloc", oid2, u2.Email, "someone", "", "127.0.0.1", "basic", GetQuotaForLevel(db, "basic"))
	if err != nil || got.IsAdmin {
		t.Fatalf("non-whitelisted relogin: admin=%v err=%v", got.IsAdmin, err)
	}
	dbUser = models.User{}
	db.First(&dbUser, u2.ID)
	if dbUser.IsAdmin {
		t.Fatal("non-whitelisted relogin: db is_admin not revoked")
	}

	// 新用户白名单内（大小写不敏感）：创建即管理员
	got, err = h.findOrCreateOAuthUser("nodeloc", "1003", "boss@example.com", "boss", "", "127.0.0.1", "basic", GetQuotaForLevel(db, "basic"))
	if err != nil || !got.IsAdmin {
		t.Fatalf("whitelisted new user: admin=%v err=%v", got.IsAdmin, err)
	}

	// 非 NodeLoc provider 不受白名单影响
	got, err = h.findOrCreateOAuthUser("github", "2001", "gh@example.com", "lezi-fun", "", "127.0.0.1", "normal", GetQuotaForLevel(db, "normal"))
	if err != nil || got.IsAdmin {
		t.Fatalf("github same name: admin=%v err=%v", got.IsAdmin, err)
	}
}
