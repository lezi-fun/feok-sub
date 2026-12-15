package scanner

import (
	"testing"

	"opendomain/internal/models"
)

func TestClassifyRecordsMailOnly(t *testing.T) {
	// new.feok.uk 实际记录形态：纯邮件，无根域网站记录
	p := classifyRecords([]models.DNSRecord{
		{Name: "@", Type: "MX", IsActive: true, SyncedToPowerDNS: true},
		{Name: "@", Type: "TXT", IsActive: true, SyncedToPowerDNS: true},
		{Name: "_dmarc", Type: "TXT", IsActive: true, SyncedToPowerDNS: true},
		{Name: "_carddavs._tcp", Type: "SRV", IsActive: true, SyncedToPowerDNS: true},
		{Name: "x._domainkey", Type: "CNAME", IsActive: true, SyncedToPowerDNS: true},
	})
	if !p.hasAny || !p.hasSynced {
		t.Fatalf("mail-only domain should count as active: %+v", p)
	}
	if p.hasWebApex || p.hasWebWWW {
		t.Fatalf("mail-only domain must not require web check: %+v", p)
	}
}

func TestClassifyRecordsWeb(t *testing.T) {
	p := classifyRecords([]models.DNSRecord{
		{Name: "www", Type: "CNAME", IsActive: true, SyncedToPowerDNS: true},
	})
	if p.hasWebApex || !p.hasWebWWW {
		t.Fatalf("www-only profile wrong: %+v", p)
	}
	p = classifyRecords([]models.DNSRecord{
		{Name: "@", Type: "A", IsActive: true},
		{Name: "@", Type: "MX", IsActive: false},
	})
	if !p.hasWebApex {
		t.Fatalf("apex A profile wrong: %+v", p)
	}
	if p := classifyRecords(nil); p.hasAny {
		t.Fatalf("empty domain must stay inactive: %+v", p)
	}
}
