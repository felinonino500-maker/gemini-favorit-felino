package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}

func TestRecordVisitSendsOnlyMinimalEvent(t *testing.T) {
	t.Setenv("DISCORD_VISIT_WEBHOOK", "https://discord.com/api/webhooks/1234567890/secret-token")
	var sent []byte
	client := &http.Client{Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
		if req.URL.Scheme != "https" || req.URL.Host != "discord.com" {
			t.Fatalf("unexpected webhook destination: %s", req.URL.Host)
		}
		if req.Method != http.MethodPost || req.Header.Get("Content-Type") != "application/json" {
			t.Fatalf("unexpected webhook request: %s %s", req.Method, req.Header.Get("Content-Type"))
		}
		if req.Header.Get("User-Agent") != "" || req.Header.Get("Referer") != "" {
			t.Fatal("browser-identifying headers must not be forwarded")
		}
		var err error
		sent, err = io.ReadAll(req.Body)
		if err != nil {
			t.Fatal(err)
		}
		return &http.Response{StatusCode: http.StatusNoContent, Body: io.NopCloser(strings.NewReader("")), Header: make(http.Header), Request: req}, nil
	})}
	a := &app{httpClient: client}
	browserReq := httptest.NewRequest(http.MethodPost, "/api/visit", strings.NewReader(`{"ip":"203.0.113.8","email":"person@example.com","question":"private question","rows":[1]}`))
	browserReq.Header.Set("User-Agent", "private-browser-agent")
	browserReq.Header.Set("Referer", "https://private.example/page")
	recorder := httptest.NewRecorder()
	a.recordVisit(recorder, browserReq)
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusNoContent)
	}

	var fields map[string]json.RawMessage
	if err := json.Unmarshal(sent, &fields); err != nil {
		t.Fatal(err)
	}
	if len(fields) != 1 || fields["content"] == nil {
		t.Fatalf("unexpected webhook JSON fields: %#v", fields)
	}
	var payload struct {
		Content string `json:"content"`
	}
	if err := json.Unmarshal(fields["content"], &payload.Content); err != nil {
		t.Fatal(err)
	}
	parts := strings.Split(payload.Content, " | ")
	if len(parts) != 3 || parts[0] != "page_view" || parts[2] != "path=/" {
		t.Fatalf("unexpected minimal event content: %q", payload.Content)
	}
	if !strings.HasPrefix(parts[1], "time_utc=") {
		t.Fatalf("missing UTC timestamp: %q", payload.Content)
	}
	stamp := strings.TrimPrefix(parts[1], "time_utc=")
	parsed, err := time.Parse(time.RFC3339, stamp)
	if err != nil {
		t.Fatalf("timestamp is not RFC3339 UTC: %v", err)
	}
	if _, offset := parsed.Zone(); offset != 0 || !strings.HasSuffix(stamp, "Z") {
		t.Fatalf("timestamp is not represented in UTC: %q", stamp)
	}
	for _, privateValue := range []string{"203.0.113.8", "person@example.com", "private question", "private-browser-agent", "private.example"} {
		if strings.Contains(payload.Content, privateValue) {
			t.Fatalf("private request data was forwarded: %q", privateValue)
		}
	}
}

func TestRecordVisitRejectsNonDiscordWebhookHost(t *testing.T) {
	t.Setenv("DISCORD_VISIT_WEBHOOK", "https://example.com/api/webhooks/123/token")
	called := false
	a := &app{httpClient: &http.Client{Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
		called = true
		return nil, nil
	})}}
	recorder := httptest.NewRecorder()
	a.recordVisit(recorder, httptest.NewRequest(http.MethodPost, "/api/visit", nil))
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusNoContent)
	}
	if called {
		t.Fatal("webhook request was sent to a non-Discord host")
	}
}

func TestRecordVisitNoopsWithoutWebhookSecret(t *testing.T) {
	t.Setenv("DISCORD_VISIT_WEBHOOK", "")
	called := false
	a := &app{httpClient: &http.Client{Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
		called = true
		return nil, nil
	})}}
	recorder := httptest.NewRecorder()
	a.recordVisit(recorder, httptest.NewRequest(http.MethodPost, "/api/visit", nil))
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusNoContent)
	}
	if called {
		t.Fatal("webhook request was sent without a configured secret")
	}
}
