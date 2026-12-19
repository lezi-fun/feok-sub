package zerexa

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestCheckAndRegister(t *testing.T) {
	var gotAuth, gotPath string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAuth, gotPath = r.Header.Get("Authorization"), r.URL.Path
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/api/check-subdomain" {
			_, _ = w.Write([]byte(`{"success":true,"available":true}`))
			return
		}
		_, _ = w.Write([]byte(`{"success":true,"alreadyRegistered":true}`))
	}))
	defer srv.Close()
	c := New(srv.URL, "lezidomains", "pt_test")
	ok, err := c.CheckAvailable(context.Background(), "hello", "fj.kg")
	if err != nil || !ok {
		t.Fatalf("check: %v %v", ok, err)
	}
	if err := c.Register(context.Background(), "u@example.com", "hello", "fj.kg", []string{"alpha.feok.uk", "bravo.feok.uk"}); err != nil {
		t.Fatal(err)
	}
	if gotPath != "/api/lezidomains/register" || gotAuth != "Bearer pt_test" {
		t.Fatalf("path/auth: %s %q", gotPath, gotAuth)
	}
	if err := New(srv.URL, "", "").Register(context.Background(), "u@example.com", "x", "fj.kg", nil); err == nil {
		t.Fatal("missing key should error")
	}
}
