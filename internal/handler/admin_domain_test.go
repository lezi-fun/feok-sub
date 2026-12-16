package handler

import (
	"fmt"
	"net/http"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"opendomain/internal/middleware"
	"opendomain/internal/models"
)

func TestAdminDomainLifetime(t *testing.T) {
	db := newTestDB(t)
	if err := db.AutoMigrate(&models.RootDomain{}, &models.Domain{}, &models.DomainScanSummary{}); err != nil {
		t.Fatal(err)
	}
	owner := createTestUser(t, db, "owner@example.org", true)
	// No configured nameservers: this test should not start an external DNS sync.
	root := &models.RootDomain{Domain: "example.org", IsActive: true}
	if err := db.Create(root).Error; err != nil {
		t.Fatal(err)
	}
	h := NewDomainHandler(db, testConfig())
	r := gin.New()
	r.Use(withUser(owner.ID))
	r.POST("/admin/domains", func(c *gin.Context) { c.Set("is_admin", c.GetHeader("Test-Role") == "admin") }, middleware.AdminMiddleware(), h.AdminCreateDomainForUser)
	r.GET("/admin/domains", h.ListAllDomains)
	r.GET("/admin/root-domains", h.ListAllRootDomains)
	r.GET("/domains", h.ListMyDomains)
	r.GET("/whois/:domain", h.WhoisDomain)
	r.POST("/domains/:id/renew", h.RenewDomain)
	data := gin.H{"user_id": owner.ID, "root_domain_id": root.ID, "subdomain": "studio", "is_lifetime": true}
	create := func(want int) map[string]any {
		t.Helper()
		code, body := doJSON(r, "POST", "/admin/domains", data, "Test-Role", "admin")
		if code != want {
			t.Fatalf("create %v returned %d %v", data, code, body)
		}
		if want != http.StatusOK {
			return nil
		}
		return body["domain"].(map[string]any)
	}
	if code, _ := doJSON(r, "POST", "/admin/domains", data); code != http.StatusForbidden {
		t.Fatal("expected admin check")
	}
	if code, roots := doJSON(r, "GET", "/admin/root-domains", nil); code != 200 || roots["supports_lifetime_grants"] != true {
		t.Fatalf("lifetime grants not advertised: %d %v", code, roots)
	}
	created := create(200)
	if created["is_lifetime"] != true || created["auto_renew"] != false {
		t.Fatalf("created: %v", created)
	}
	create(409)
	var saved models.Domain
	if err := db.First(&saved).Error; err != nil || !saved.IsLifetime() {
		t.Fatalf("saved: %+v, %v", saved, err)
	}
	for _, path := range []string{"/domains", "/admin/domains", "/whois/studio.example.org"} {
		code, body := doJSON(r, "GET", path, nil)
		if code != 200 {
			t.Fatalf("%s: %d %v", path, code, body)
		}
		if path != "/whois/studio.example.org" {
			body = body["domains"].([]any)[0].(map[string]any)
		}
		if body["is_lifetime"] != true {
			t.Fatalf("%s: %v", path, body)
		}
	}
	code, body := doJSON(r, "POST", fmt.Sprintf("/domains/%d/renew", saved.ID), gin.H{"years": 2})
	if code != 409 || body["code"] != "domain_is_lifetime" {
		t.Fatalf("renew: %d %v", code, body)
	}
	h.CleanupExpiredDomains(1)
	if err := db.First(&saved, saved.ID).Error; err != nil {
		t.Fatalf("cleanup: %v", err)
	}

	// Restore in both directions and verify the old duration is not inherited.
	id := saved.ID
	for _, years := range []int{1, 10, 0} {
		if err := db.Delete(&saved).Error; err != nil {
			t.Fatal(err)
		}
		data["is_lifetime"] = years == 0
		if years == 1 {
			delete(data, "years")
		} else {
			data["years"] = years
		}
		got := create(200)
		saved = models.Domain{}
		if err := db.First(&saved, id).Error; err != nil {
			t.Fatal(err)
		}
		if got["is_lifetime"] != (years == 0) || saved.IsLifetime() != (years == 0) {
			t.Fatalf("restore %d: %v", years, got)
		}
		if years > 0 && !saved.ExpiresAt.Equal(saved.RegisteredAt.AddDate(years, 0, 0)) {
			t.Errorf("expiry %s for %d years", saved.ExpiresAt, years)
		}
	}
	data["subdomain"] = "finite"
	data["is_lifetime"] = false
	data["years"] = 11
	create(400)
	data["years"] = 3
	got := create(200)
	expiry, err := time.Parse(time.RFC3339Nano, got["expires_at"].(string))
	registered, parseErr := time.Parse(time.RFC3339Nano, got["registered_at"].(string))
	if err != nil || parseErr != nil || !expiry.Equal(registered.AddDate(3, 0, 0)) || got["is_lifetime"] != false {
		t.Errorf("fixed term: %v", got)
	}
}
