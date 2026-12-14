package handler

import "testing"

func TestValidateDNSRecord(t *testing.T) {
	cases := []struct {
		typ     string
		content string
		ok      bool
	}{
		{"A", "192.0.2.10", true},
		{"A", "999.1.1.1", false},
		{"A", "not-an-ip", false},
		{"AAAA", "2001:db8::1", true},
		{"AAAA", "192.0.2.1", false}, // v4 not allowed for AAAA
		{"AAAA", "gggg::1", false},
		{"CNAME", "target.example.com", true},
		{"CNAME", "target.example.com.", true}, // trailing dot tolerated
		{"CNAME", "", false},
		{"CNAME", "bad host", false},
		{"CNAME", "under_score.example.com", false},
		{"MX", "mail.example.com", true},
		{"MX", "-bad.example.com", false},
		{"NS", "ns1.example.com", true},
		{"TXT", "v=spf1 include:example.com ~all", true},
		{"TXT", "", false},
	}
	for _, c := range cases {
		err := validateDNSRecord(c.typ, c.content)
		if (err == nil) != c.ok {
			t.Errorf("validateDNSRecord(%q, %q) err=%v, want ok=%v", c.typ, c.content, err, c.ok)
		}
	}
}

func TestIsValidHostname(t *testing.T) {
	valid := []string{"example.com", "a.b.c", "xn--fiq228c.com", "my-host.example"}
	invalid := []string{"", "-a.com", "a-.com", "a..b", "a_b.com", "a b.com", "tld."}
	for _, h := range valid {
		if !isValidHostname(h) {
			t.Errorf("isValidHostname(%q) = false, want true", h)
		}
	}
	for _, h := range invalid {
		if isValidHostname(h) {
			t.Errorf("isValidHostname(%q) = true, want false", h)
		}
	}
}
