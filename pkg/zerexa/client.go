// Package zerexa 调用 Zerexa 合作商入站 API（方向 A：feok 上架 fj.kg/awa.bz/ccp.tw）。
package zerexa

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	BaseURL   string
	PartnerID string
	APIKey    string
	HTTP      *http.Client
}

func New(baseURL, partnerID, apiKey string) *Client {
	if baseURL == "" {
		baseURL = "https://nic.fj.kg"
	}
	if partnerID == "" {
		partnerID = "lezidomains"
	}
	return &Client{BaseURL: strings.TrimRight(baseURL, "/"), PartnerID: partnerID, APIKey: apiKey,
		HTTP: &http.Client{Timeout: 15 * time.Second}}
}

func (c *Client) Configured() bool { return c.APIKey != "" }

type apiResp struct {
	Success           bool   `json:"success"`
	Available         *bool  `json:"available"`
	AlreadyRegistered bool   `json:"alreadyRegistered"`
	CanRegister       *bool  `json:"canRegister"`
	Message           string `json:"message"`
	Code              string `json:"code"`
}

func (c *Client) do(ctx context.Context, method, path string, body any, auth bool) (*apiResp, error) {
	var rdr io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		rdr = bytes.NewReader(b)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.BaseURL+path, rdr)
	if err != nil {
		return nil, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if auth {
		if c.APIKey == "" {
			return nil, fmt.Errorf("zerexa partner key not configured (ZEREXA_PARTNER_KEY)")
		}
		req.Header.Set("Authorization", "Bearer "+c.APIKey)
	}
	resp, err := c.HTTP.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	data, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	var out apiResp
	_ = json.Unmarshal(data, &out)
	if resp.StatusCode >= 300 || !out.Success {
		msg := out.Message
		if msg == "" {
			msg = out.Code
		}
		if msg == "" {
			msg = strings.TrimSpace(string(data))
		}
		return &out, fmt.Errorf("zerexa %s %s: HTTP %d %s", method, path, resp.StatusCode, msg)
	}
	return &out, nil
}

// CheckAvailable 公开可用性查询（无需 key）。
func (c *Client) CheckAvailable(ctx context.Context, subdomain, domain string) (bool, error) {
	q := url.Values{"subdomain": {subdomain}, "domain": {domain}}
	out, err := c.do(ctx, http.MethodGet, "/api/check-subdomain?"+q.Encode(), nil, false)
	if err != nil {
		return false, err
	}
	return out.Available != nil && *out.Available, nil
}

// Register 经合作商渠道注册；同邮箱重复提交幂等（alreadyRegistered）。
// nameservers 传 feok 自有 NS，解析留在 feok PowerDNS。
func (c *Client) Register(ctx context.Context, email, subdomain, domain string, nameservers []string) error {
	_, err := c.do(ctx, http.MethodPost, "/api/"+c.PartnerID+"/register", map[string]any{
		"email": email, "subdomain": subdomain, "domain": domain,
		"nameservers": nameservers, "whoisPrivacy": true,
	}, true)
	return err
}

// UpdateNameservers 修改上游委派 NS。
func (c *Client) UpdateNameservers(ctx context.Context, email, fqdn string, nameservers []string) error {
	_, err := c.do(ctx, http.MethodPost, "/api/"+c.PartnerID+"/update", map[string]any{
		"email": email, "fqdn": fqdn, "nameservers": nameservers,
	}, true)
	return err
}

// Delete 删除上游域名。
func (c *Client) Delete(ctx context.Context, email, fqdn string) error {
	_, err := c.do(ctx, http.MethodPost, "/api/"+c.PartnerID+"/delete", map[string]any{
		"email": email, "fqdn": fqdn,
	}, true)
	return err
}
