# Serve the built site with nginx. Build first (npm ci && npm run build), then from the repository root:
#   docker build -f deploy/Dockerfile -t understudy .
#   docker run --rm -p 8080:8080 understudy      →  http://localhost:8080/anything
FROM nginx:1.30.7-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/headers.inc /etc/nginx/conf.d/headers.inc
COPY dist/ /srv/site/
EXPOSE 8080
