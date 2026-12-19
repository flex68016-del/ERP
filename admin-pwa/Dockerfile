# syntax=docker/dockerfile:1
# CHIMACO — Admin PWA (React + Vite, build statique servi par nginx:alpine)
# Contexte de build : admin-pwa/ (cf. infra/docker-compose.yml)

FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.27-alpine AS runner
# Config nginx inline : sert dist/ avec fallback SPA
RUN printf '%s\n' \
  'server {' \
  '    listen 80;' \
  '    server_name _;' \
  '    root /usr/share/nginx/html;' \
  '    index index.html;' \
  '    location / {' \
  '        try_files $uri $uri/ /index.html;' \
  '    }' \
  '    location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|webp)$ {' \
  '        expires 30d;' \
  '        add_header Cache-Control "public, immutable";' \
  '    }' \
  '}' > /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
