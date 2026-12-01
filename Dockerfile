# ---- CSP --------------------------------------------------------------------
# Hash the app's inline script so the policy allows exactly that code.
FROM node:22-alpine AS csp
WORKDIR /build
COPY tools/csp.mjs web/index.html ./
RUN node csp.mjs index.html > csp.conf

# ---- serve ------------------------------------------------------------------
# The unprivileged image runs nginx as a non-root user on port 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY docker/nginx.conf   /etc/nginx/conf.d/default.conf
COPY docker/headers.conf /etc/nginx/snippets/headers.conf
COPY --from=csp /build/csp.conf /etc/nginx/snippets/csp.conf
COPY web/ /usr/share/nginx/html/

# Fail the build now, not on the server, if the config is broken.
RUN nginx -t

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

EXPOSE 8080
