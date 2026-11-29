# 0003. Hosting: nginx behind the host's proxy, DNS only, frozen after the deadline

Date: 29 November 2026.

## Context

The live site runs in a small nginx container behind the shared reverse proxy (Traefik) on the author's server.

## Decision

- DNS only, no CDN in front: no edge caching of 404s, no injected analytics script, status codes and headers reach
  the browser exactly as nginx sends them. TLS from Let's Encrypt.
- The container is read-only with a 64 MB memory cap; the proxy compresses responses.
- No commits, pushes or deploys after the submission deadline (30 Nov 2026 17:17 IST). The deploy script refuses to
  run after it, and the release that was submitted is the release that stays up.

## Known effects of the proxy

- Addresses with a broken percent-escape (`/%zz`, `/%`) are refused by the proxy with 400 before nginx sees them, so
  they never reach the theatre on the live site. Locally (`npm start`) and in nginx alone they get the 404 page and
  the "broken % code" explanation. A valid escape that isn't valid UTF-8 (`/%FF`) does reach the page live.
- The proxy merges double slashes, so `//cast` shows the cast page live instead of the "double slash" explanation.
