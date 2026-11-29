#!/bin/bash
# Rebuild src/fonts/permanent-marker-subset.woff2 (cardboard lettering) from the @fontsource package: only the
# characters the costumes use, so the 404 page downloads about 19 KB instead of 30 KB. Needs uv (or pip fonttools).
set -eu
cd "$(dirname "$0")/.."
uvx --quiet --from 'fonttools[woff]==4.55.0' pyftsubset \
  node_modules/@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2 \
  --unicodes='U+0020-007E,U+2019,U+201C,U+201D,U+2026,U+2022,U+2192,U+2191,U+00E9' \
  --flavor=woff2 --layout-features='kern,liga' --output-file=src/fonts/permanent-marker-subset.woff2
ls -la src/fonts/permanent-marker-subset.woff2

# Display face for the playbill headings: IM Fell English (SIL Open Font License 1.1), only the characters headings use.
uvx --quiet --from 'fonttools[woff]==4.55.0' pyftsubset \
  node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff2 \
  --text='0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?’“”…–—·&()/' \
  --flavor=woff2 --layout-features='kern' --output-file=src/fonts/im-fell-english-subset.woff2
ls -la src/fonts/im-fell-english-subset.woff2
