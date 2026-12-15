package handler

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestOAuthProgress(t *testing.T) {
	response := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(response)
	c.Request = httptest.NewRequest(http.MethodGet, "/api/auth/nodeloc/callback", nil)
	c.Request.Header.Set("Accept", "text/html,application/xhtml+xml")

	finish := beginOAuthProgress(c, "https://example.test")
	start := response.Body.String()
	if !response.Flushed || !strings.Contains(start, "正在完成 NodeLoc 授权") || strings.Contains(start, "location.replace") {
		t.Fatal("expected a flushed progress page before the exchange finishes")
	}
	if response.Header().Get("Cache-Control") != "no-store" || response.Header().Get("Referrer-Policy") != "no-referrer" {
		t.Fatal("missing callback privacy headers")
	}

	finish("https://example.test/auth/callback?token=foo&extra=</script><script>injected()")
	body := response.Body.String()
	if !strings.Contains(body, "/auth/callback?token=foo") || !strings.Contains(body, "location.replace") || strings.Contains(body, "<script>injected()") {
		t.Fatal("expected an escaped destination and automatic navigation")
	}
}

func TestOAuthProgressNonHTML(t *testing.T) {
	response := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(response)
	c.Request = httptest.NewRequest(http.MethodGet, "/api/auth/nodeloc/callback", nil)
	target := "/login?error=exchange_failed"
	beginOAuthProgress(c, "")(target)
	if response.Code != http.StatusFound || response.Header().Get("Location") != target {
		t.Fatal("non-HTML clients should receive the original redirect")
	}
}
