"""End-to-end test: generate synthetic data via POST, then load dashboard."""
import urllib.request
import urllib.parse

BASE = "http://localhost:5000"

# 1. POST to /generate with default settings
data = urllib.parse.urlencode({
    "n_areas": "15",
    "total_supply": "",
    "alpha": "0.5",
    "beta": "0.3",
    "gamma": "0.2",
}).encode()

req = urllib.request.Request(f"{BASE}/generate", data=data, method="POST")
# Follow redirect manually
try:
    resp = urllib.request.urlopen(req)
except urllib.error.HTTPError as e:
    if e.code in (301, 302, 303):
        print(f"Generate: HTTP {e.code} -> redirect (expected)")
    else:
        print(f"Generate: HTTP {e.code} ERROR")
        raise

# Use a redirect handler
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = urllib.request.build_opener(NoRedirect)
try:
    resp = opener.open(req)
    print(f"Generate: HTTP {resp.status}")
except urllib.error.HTTPError as e:
    if e.code in (301, 302, 303):
        redirect_url = e.headers.get("Location", "")
        print(f"Generate: HTTP {e.code} -> {redirect_url} (redirect OK)")
    else:
        print(f"Generate: HTTP {e.code} ERROR: {e.read().decode()[:200]}")
        raise

# 2. Now GET the dashboard (the server should have data in app_state)
# We need a session-aware approach since Flask uses cookies for flash messages
import http.cookiejar
cj = http.cookiejar.CookieJar()
opener2 = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

# POST to generate
req2 = urllib.request.Request(f"{BASE}/generate", data=data, method="POST")
resp2 = opener2.open(req2)
dashboard_html = resp2.read().decode("utf-8")
print(f"Dashboard: HTTP {resp2.status}, {len(dashboard_html)} bytes")

# Check for key elements
checks = [
    ("Summary cards", "Total Supply" in dashboard_html),
    ("Metrics table", "metrics-comparison-table" in dashboard_html or "Fairness" in dashboard_html),
    ("Chart containers", "chart-allocation-comparison" in dashboard_html),
    ("Allocation table", "allocation-detail" in dashboard_html or "Area Name" in dashboard_html or "area_name" in dashboard_html),
    ("Folium map", "leaflet" in dashboard_html.lower() or "folium" in dashboard_html.lower()),
]

print("\nDashboard content checks:")
all_pass = True
for name, ok in checks:
    status = "PASS" if ok else "FAIL"
    if not ok:
        all_pass = False
    print(f"  [{status}] {name}")

print(f"\nOverall: {'ALL TESTS PASSED' if all_pass else 'SOME TESTS FAILED'}")
