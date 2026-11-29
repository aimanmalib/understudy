# 0002. A static site with a little JavaScript, no framework

Date: 29 November 2026.

## Context

The page has to load fast on a slow connection, work without JavaScript, return a real 404 from the server, and
stay readable as a repository. It also has to survive judging weeks after the event with nobody touching it.

## Decision

- Plain HTML pages rendered at build time from `pages/*.html` with copy from `content/i18n/*.json`.
- Small ES modules in `src/` bundled by esbuild into one hashed JS file and one hashed CSS file. No runtime
  dependencies.
- nginx serves the files. Real routes are listed explicitly in `deploy/nginx.conf`; everything else falls through to
  `return 404`, and `error_page 404 /404.html` serves the theatre with the 404 status intact. `/404.html` itself is
  `internal`, so asking for it directly is also a 404.
- `server.js` reproduces the same rules with Node's standard library for local runs, so `npm start` behaves like
  production.
- Everything a non-programmer may want to change (routes, synonyms, robot probes, words the understudy won't wear,
  every sentence on the site, the costumes' lines) lives in `content/`. Code reads it; code doesn't hold it.

## Consequences

- First load of the 404 is about 34 KB compressed (HTML, CSS and JS together), plus two small font subsets added
  later (51 KB, see `docs/MEASURED.md`); no images or audio files.
- The drawings are SVG built from data (`src/costume/art.js` returns shapes; `src/stage.js` draws them), so the
  costume logic is testable in Node without a browser.
- No server-side rendering of the requested path: the page reads `location.pathname` in the browser. Without
  JavaScript the strip still explains in general terms and offers Home and Search.
