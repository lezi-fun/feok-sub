package scanner

import (
	"testing"
	"time"
)

func TestVTScanDue(t *testing.T) {
	now := time.Date(2026, 12, 17, 12, 0, 0, 0, time.UTC)

	if !vtScanDue(nil, "", now) {
		t.Fatal("never scanned must be due")
	}

	recent := now.Add(-time.Hour)
	if vtScanDue(&recent, "success", now) {
		t.Fatal("scanned 1h ago must not be due")
	}

	almost := now.Add(-23*time.Hour - 59*time.Minute)
	if vtScanDue(&almost, "not_found", now) {
		t.Fatal("scanned just under 24h ago must not be due")
	}

	exact := now.Add(-24 * time.Hour)
	if !vtScanDue(&exact, "success", now) {
		t.Fatal("scanned exactly 24h ago must be due")
	}

	old := now.Add(-48 * time.Hour)
	if !vtScanDue(&old, "failed", now) {
		t.Fatal("scanned 48h ago must be due")
	}

	// quota_exceeded 没有真正调用 API，配额恢复后立即重试
	if !vtScanDue(&recent, "quota_exceeded", now) {
		t.Fatal("quota_exceeded must be due immediately")
	}
}
