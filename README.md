# Veriflow

## Testing tools

| Tool | `adapterType` | What it tests | Run `config` |
|---|---|---|---|
| Playwright | `PLAYWRIGHT` | Target URL in a headless browser: HTTP/JS/console errors, broken links and images | none |
| Trivy | `TRIVY` | Container image CVEs | `{ scanTarget: "alpine:3.15" }` |
| Semgrep | `SEMGREP` | Static code analysis of a public git repo (shallow clone) | `{ repoUrl: "https://…" }` required, `ruleset` (default `p/default`), `ref` |
| OWASP ZAP | `ZAP` | Baseline web scan of the target URL: spider + passive rules, no active attacks | `{ spiderMinutes: 1-10 }` (default 2) |
| k6 | `K6` | Load test of the target URL: p95 latency and error rate | `{ vus: 1-50, durationSeconds: 5-120, p95Ms: 50-60000 }` (defaults 5, 30, 1000) |

The worker image installs Trivy, Semgrep, k6 and git. ZAP runs as the `zap` service in `docker-compose.yml`; the worker reaches it through `ZAP_API_URL` and `ZAP_API_KEY`. Semgrep repo URLs get the same SSRF check as targets. Only load-test or scan sites you own or have permission to test.
