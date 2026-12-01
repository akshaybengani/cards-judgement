# Deploying

Target: **https://cards-judgement.akshaybengani.com**, served from a container
on the home server and reached through a Cloudflare Tunnel. No inbound ports
are opened.

```
push to main ─▶ GitHub Actions builds the image
             ─▶ ghcr.io/akshaybengani/cards-judgement:latest  (+ :sha-<commit>)
             ─▶ Portainer webhook ─▶ server pulls and restarts the stack
```

The server never builds anything, and a bad deploy is undone by changing one
tag.

## One-time setup

### 1. Let the server pull the image

GitHub creates the package as **private** on the first push. Either:

- make it public: GitHub → your profile → Packages → `cards-judgement` →
  Package settings → Change visibility → Public (the code is public anyway), or
- keep it private and log the server in once with a token that has
  `read:packages`:

  ```bash
  echo <token> | docker login ghcr.io -u akshaybengani --password-stdin
  ```

### 2. Create the tunnel route

Cloudflare Zero Trust → Networks → Tunnels.

- **New tunnel:** create it, copy its token into a `.env` next to
  `docker-compose.yml` as `TUNNEL_TOKEN=…`, then add a public hostname
  `cards-judgement.akshaybengani.com` → `HTTP` → `cards-judgement:8080`.
- **Existing tunnel already running on the server:** delete the `cloudflared`
  service from `docker-compose.yml`, put the `judgement` service on that
  tunnel's Docker network, and add the same public hostname to the existing
  tunnel.

Cloudflare creates the DNS record for the hostname itself.

### 3. Create the stack in Portainer

Stacks → Add stack → paste `docker-compose.yml` → add `TUNNEL_TOKEN` as an
environment variable → Deploy.

Then turn on the stack's webhook (Stacks → the stack → Webhook), copy the URL,
and add it to the GitHub repo as an Actions secret named `PORTAINER_WEBHOOK`.
Until that secret exists the workflow simply skips the redeploy step.

### 4. Cloudflare settings for the hostname

- SSL/TLS: **Full (strict)**, or leave the tunnel default.
- **Always Use HTTPS**: on.
- Caching: the default is fine. The page is sent with `Cache-Control:
  no-cache`, so a deploy shows up on the next visit; icons cache for 30 days.

## Everyday deploy

Push to `main`. That's it.

Without the webhook, on the server:

```bash
docker compose pull && docker compose up -d
```

## Rollback

Every build is also tagged `sha-<short commit>`. In the stack, change

```yaml
image: ghcr.io/akshaybengani/cards-judgement:latest
```

to the previous good tag, for example `:sha-1a2b3c4`, and redeploy. Switch back
to `:latest` once a fixed build has gone out.

## Checking a deploy

```bash
curl -s https://cards-judgement.akshaybengani.com/healthz          # ok
curl -sI https://cards-judgement.akshaybengani.com/ | grep -i content-security-policy
curl -s https://cards-judgement.akshaybengani.com/ | grep -o '<title>[^<]*</title>'
```

The CSP hash must match the deployed page. If the app ever loads blank with a
CSP error in the console, the image was built from a different `index.html`
than the one being served, so rebuild instead of editing files on the server.

## When you change the service worker

`web/sw.js` caches the app under the name `judgement-v1`. The page is fetched
network first, so ordinary changes to `index.html` reach users without
touching it. If you add new files to the offline cache, bump the name to
`judgement-v2` so old caches are cleared.

## Never commit

No IP addresses, internal hostnames, MAC addresses or LAN ports from the home
network, and never the tunnel token. `.env` is git-ignored.
