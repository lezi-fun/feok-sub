package scanner

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"crypto/x509/pkix"
	"math/big"
	"testing"
	"time"
)

// 证书名称不匹配（如 sss.feok.uk 拿到 m.qqovo.cn 的证书）必须判 invalid，
// 不能只看有效期就报 valid。
func TestVerifyPeerCertificateHostnameMismatch(t *testing.T) {
	caKey, _ := rsa.GenerateKey(rand.Reader, 2048)
	caTpl := &x509.Certificate{
		SerialNumber:          big.NewInt(1),
		Subject:               pkix.Name{CommonName: "test-ca"},
		NotBefore:             time.Now().Add(-time.Hour),
		NotAfter:              time.Now().Add(24 * time.Hour),
		IsCA:                  true,
		KeyUsage:              x509.KeyUsageCertSign,
		BasicConstraintsValid: true,
	}
	caDER, err := x509.CreateCertificate(rand.Reader, caTpl, caTpl, &caKey.PublicKey, caKey)
	if err != nil {
		t.Fatal(err)
	}
	caCert, _ := x509.ParseCertificate(caDER)
	roots := x509.NewCertPool()
	roots.AddCert(caCert)

	leafKey, _ := rsa.GenerateKey(rand.Reader, 2048)
	leafTpl := &x509.Certificate{
		SerialNumber: big.NewInt(2),
		Subject:      pkix.Name{CommonName: "m.example.cn"},
		DNSNames:     []string{"m.example.cn"},
		NotBefore:    time.Now().Add(-time.Hour),
		NotAfter:     time.Now().Add(24 * time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	leafDER, err := x509.CreateCertificate(rand.Reader, leafTpl, caCert, &leafKey.PublicKey, caKey)
	if err != nil {
		t.Fatal(err)
	}
	leaf, _ := x509.ParseCertificate(leafDER)

	if err := verifyPeerCertificate("m.example.cn", []*x509.Certificate{leaf}, roots, time.Now()); err != nil {
		t.Fatalf("matching hostname should verify: %v", err)
	}
	if err := verifyPeerCertificate("sss.feok.uk", []*x509.Certificate{leaf}, roots, time.Now()); err == nil {
		t.Fatal("hostname mismatch must not verify")
	}
}

// SSL 无效的网站域名整体降 degraded；纯邮件（ssl none）仍 healthy。
func TestComputeOverallHealthSSL(t *testing.T) {
	cases := []struct {
		dns, http, ssl, want string
	}{
		{"resolved", "online", "valid", "healthy"},
		{"resolved", "online", "invalid", "degraded"}, // sss 形态：证书名称不匹配
		{"resolved", "skipped", "none", "healthy"},    // new 纯邮件形态
		{"resolved", "offline", "invalid", "degraded"},
		{"failed", "offline", "none", "down"},
	}
	for _, c := range cases {
		if got := computeOverallHealth(c.dns, c.http, c.ssl, "safe", "clean"); got != c.want {
			t.Fatalf("computeOverallHealth(%q,%q,%q)=%q want %q", c.dns, c.http, c.ssl, got, c.want)
		}
	}
}
