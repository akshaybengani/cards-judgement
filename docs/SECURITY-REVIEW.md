# Security review

Reviewed 1 December 2026, before the first public deploy, against the image
built from this repository and run with the same flags as
`docker-compose.yml`.

## What there is to attack

Very little, by design. It's a static page with no backend, no accounts, no
forms that submit anywhere and no third-party scripts, fonts or images. The
only data is each player's own games, held in their own browser's
`localStorage`. So the review focused on three things:

1. Can anything injected into the page run as script?
2. Can a bad saved game break or hijack the page?
3. Is the container and web server as small a target as it can be?

## Findings and fixes

### 1. Saved data was trusted on load (fixed)

**Before:** `load()` checked only that the saved JSON had the right shape, then
used it as is. Numbers such as calls, card counts and IDs were written into the
page as HTML without escaping, on the assumption they were numbers. Names were
escaped, but a save where a call was the string `<img onerror=…>` would have
been inserted as markup.

Getting a payload into another person's `localStorage` needs code already
running on this origin, so this was a defence in depth gap, not a remote hole.
It still mattered, because the page renders with `innerHTML` throughout.

**Fix:** every value read from storage now goes through a validator
(`cleanSetup`, `cleanGame`, `cleanHistory` in `web/index.html`) that coerces it
to the exact type and range the app uses: integers are clamped, IDs must match
`[a-z0-9]{1,24}`, colours must be one of the seven known keys, names are cut to
16 characters and stay escaped, and anything else falls back to a default.
Duplicate colours are repaired.

**Test:** planted a save with `<script>`, `onerror=`, `onmouseover=` and
`<svg onload>` in every field (names, IDs, colours, calls, suits, durations,
the timer and history totals), then reloaded and opened History. Result: no
script ran, no `on*` attribute or `<script>` element existed anywhere in the
rendered app, the malicious name showed as literal text, and the out of range
numbers were clamped.

### 2. Inline script needed a CSP without `unsafe-inline` (fixed)

The app is a single HTML file, so its JavaScript is inline. The usual shortcut,
`script-src 'unsafe-inline'`, would let any injected script run, which would
make finding 1 exploitable again if escaping were ever missed.

**Fix:** `tools/csp.mjs` runs in the Docker build, hashes every inline script
with SHA-256 and writes a header that allows exactly those bytes. Change the
script and the hash changes on the next build. The policy:

```
default-src 'none';
script-src 'self' 'sha256-…';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
connect-src 'self'; manifest-src 'self'; worker-src 'self';
base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

`style-src` keeps `unsafe-inline` because each player's colour is set through a
`style` attribute. CSS can't execute code, so that's an accepted trade. `data:`
and `blob:` images are the generated scoreboard picture and its download.

**Test:** played a round, generated and shared the scoreboard image, and
registered the service worker under this policy in Chrome. Zero
`securitypolicyviolation` events and no console errors.

### 3. Web server hardening (done)

| Check | Result |
|---|---|
| Runs as root? | No. `nginxinc/nginx-unprivileged`, uid 101, port 8080. |
| Writable filesystem? | No. `read_only: true`, with only `/tmp` as tmpfs. |
| Linux capabilities | All dropped; `no-new-privileges` set. |
| Exposed ports | None published. Reachable only through the Cloudflare Tunnel. |
| `POST`, `PUT`, `DELETE`, `OPTIONS`, `TRACE` | All `405`. |
| `/../../etc/passwd`, `/%2e%2e/%2e%2e/etc/passwd` | `400`. |
| `/.git/config`, `/.env`, `/Dockerfile` | `404`. None of them are in the image. |
| Server version disclosed? | No, `server_tokens off`. |
| Security headers on error pages? | Yes; every location includes `docker/headers.conf`, so the 404 page carries the CSP too. |
| Request body limit | 1 KB. |

Headers on every response: `Content-Security-Policy`, `X-Content-Type-Options:
nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`,
`Cross-Origin-Resource-Policy: same-origin`, `Strict-Transport-Security`, and a
`Permissions-Policy` that turns off camera, microphone, location, payment and
device APIs. Clipboard and the share sheet stay allowed because the app uses
them.

## Privacy

- No network requests after the page loads. No analytics, no fonts from a CDN,
  no external images.
- Games never leave the device unless a player shares the image or CSV
  themselves.
- The service worker only caches this site's own files and ignores every other
  origin.

## Not covered

- **TLS** ends at Cloudflare. Use "Full (strict)" or the tunnel default, and
  keep "Always Use HTTPS" on for the hostname.
- **Rate limiting and DDoS** are left to Cloudflare; a static page has nothing
  worth brute forcing.
- **Shared devices:** anyone holding the phone can see that browser's game
  history. That's the trade for having no accounts.

## Re-running the checks

```bash
docker build -t cards-judgement .
docker run -d --name cj -p 127.0.0.1:8080:8080 --read-only --tmpfs /tmp \
  --cap-drop ALL --security-opt no-new-privileges:true cards-judgement
curl -sI http://127.0.0.1:8080/ | grep -i 'content-security\|x-frame\|strict-transport'
for m in POST PUT DELETE; do curl -s -o /dev/null -w "$m %{http_code}\n" -X $m http://127.0.0.1:8080/; done
docker exec cj id        # uid=101(nginx)
docker rm -f cj
```
