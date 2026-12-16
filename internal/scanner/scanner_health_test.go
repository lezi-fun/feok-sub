package scanner

import (
	"testing"

	"opendomain/internal/models"
)

func TestClassifyRecordsMailOnly(t *testing.T) {
	// new.feok.uk 实际记录形态：纯邮件，无根域网站记录
	p := classifyRecords([]models.DNSRecord{
		{Name: "@", Type: "MX", Content: "smtp.foundermail.mx", IsActive: true, SyncedToPowerDNS: true},
		{Name: "@", Type: "TXT", IsActive: true, SyncedToPowerDNS: true},
		{Name: "_dmarc", Type: "TXT", IsActive: true, SyncedToPowerDNS: true},
		{Name: "_carddavs._tcp", Type: "SRV", Content: "0 1 443 carddav.example.com", IsActive: true, SyncedToPowerDNS: true},
		{Name: "x._domainkey", Type: "CNAME", IsActive: true, SyncedToPowerDNS: true},
	})
	if p.hasWebApex || p.hasWebWWW || len(p.subWebHosts) != 0 {
		t.Fatalf("mail-only domain must not require web check: %+v", p)
	}
	if len(p.mxTargets) != 1 || p.mxTargets[0] != "smtp.foundermail.mx" {
		t.Fatalf("mx target not extracted: %+v", p)
	}
	if len(p.srvTargets) != 1 || p.srvTargets[0].port != 443 {
		t.Fatalf("srv target not extracted: %+v", p)
	}
}

func TestClassifyRecordsTXTOnlyNotActive(t *testing.T) {
	// gomg 形态：只有 TXT，不算在用，没有任何可连通目标
	p := classifyRecords([]models.DNSRecord{
		{Name: "@", Type: "TXT", Content: "hello", IsActive: true, SyncedToPowerDNS: true},
		{Name: "@", Type: "CAA", Content: "0 issue letsencrypt.org", IsActive: true, SyncedToPowerDNS: true},
	})
	if len(p.mxTargets) != 0 || len(p.srvTargets) != 0 || p.hasWebApex || p.hasWebWWW || len(p.subWebHosts) != 0 {
		t.Fatalf("TXT-only domain must have no connectivity target: %+v", p)
	}
}

func TestClassifyRecordsWeb(t *testing.T) {
	p := classifyRecords([]models.DNSRecord{
		{Name: "www", Type: "CNAME", IsActive: true, SyncedToPowerDNS: true},
	})
	if p.hasWebApex || !p.hasWebWWW {
		t.Fatalf("www-only profile wrong: %+v", p)
	}
	// abc 形态：仅子记录 A，算指向服务器
	p = classifyRecords([]models.DNSRecord{
		{Name: "app", Type: "A", Content: "203.0.113.10", IsActive: true, SyncedToPowerDNS: true},
	})
	if len(p.subWebHosts) != 1 || p.subWebHosts[0] != "app" {
		t.Fatalf("sub-record A profile wrong: %+v", p)
	}
	p = classifyRecords([]models.DNSRecord{
		{Name: "@", Type: "A", IsActive: true},
		{Name: "@", Type: "MX", Content: "mail.example.com", IsActive: false, SyncedToPowerDNS: true},
	})
	if !p.hasWebApex || len(p.mxTargets) != 0 {
		t.Fatalf("apex A profile wrong: %+v", p)
	}
	if p := classifyRecords(nil); p.hasAny {
		t.Fatalf("empty domain must stay inactive: %+v", p)
	}
}

func TestParseMXAndSRV(t *testing.T) {
	if got := parseMXTarget("10 mail.example.com."); got != "mail.example.com" {
		t.Fatalf("mx parse: %q", got)
	}
	if got := parseMXTarget("."); got != "" {
		t.Fatalf("null MX must not count: %q", got)
	}
	if _, ok := parseSRVTarget("0 0 0 ."); ok {
		t.Fatalf("null SRV must not count")
	}
	if tgt, ok := parseSRVTarget("1 8448 matrix.example.com"); !ok || tgt.port != 8448 {
		t.Fatalf("srv 3-field parse wrong: %+v %v", tgt, ok)
	}
}

func TestDialAnyGuardedBlocksPrivate(t *testing.T) {
	if dialAnyGuarded([]dialTarget{{host: "127.0.0.1", ports: []int{25}}}) {
		t.Fatalf("loopback must be blocked")
	}
	if checkMailConnectivity(nil) {
		t.Fatalf("no MX target must be unhealthy")
	}
}

func TestSSLCountdownAction(t *testing.T) {
	cases := []struct {
		days      int
		suspended bool
		want      string
	}{
		{0, false, "monitor"},
		{29, false, "monitor"},
		{30, false, "suspend"},
		{30, true, "monitor"},
		{60, true, "monitor"},
		{85, true, "warn"},
		{88, true, "warn"},
		{89, true, "monitor"},
		{90, true, "delete"},
		{120, false, "delete"},
	}
	for _, c := range cases {
		if got := sslCountdownAction(c.days, c.suspended); got != c.want {
			t.Fatalf("sslCountdownAction(%d,%v)=%q want %q", c.days, c.suspended, got, c.want)
		}
	}
}

func TestIsSSLSuspendReason(t *testing.T) {
	ssl := "SSL certificate invalid for 30 days"
	down := "Domain down for 7 days"
	if !isSSLSuspendReason(&ssl) {
		t.Fatalf("ssl reason not recognized")
	}
	if isSSLSuspendReason(&down) || isSSLSuspendReason(nil) {
		t.Fatalf("non-ssl reason must not match")
	}
}

func TestComputeOverallHealthSSLInvalidDegraded(t *testing.T) {
	if got := computeOverallHealth("resolved", "online", "invalid", "safe", "clean"); got != "degraded" {
		t.Fatalf("ssl invalid online must be degraded, got %q", got)
	}
	if got := computeOverallHealth("resolved", "online", "valid", "safe", "clean"); got != "healthy" {
		t.Fatalf("ssl valid online must be healthy, got %q", got)
	}
	if got := computeOverallHealth("resolved", "skipped", "none", "safe", "clean"); got != "healthy" {
		t.Fatalf("mail-only must stay healthy, got %q", got)
	}
}
