# ==============================================================================
# TechStore Web Client (React + Vite + TypeScript) - Dockerfile Multi-Stage
# ==============================================================================

FROM oven/bun:1-alpine AS bun-bin

FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY src ./src

ARG VITE_API_BASE_URL=http://localhost:3000/api/v1
ARG VITE_SWAGGER_URL=http://localhost:3000/api/docs
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_SWAGGER_URL=${VITE_SWAGGER_URL}

RUN bun run build

# ==============================================================================
# Servidor estático Nginx con soporte SPA (React Router)
# ==============================================================================
FROM nginx:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
