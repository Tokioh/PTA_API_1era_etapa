# ==============================================================================
# TechStore API (NestJS) - Dockerfile Multi-Stage
# ==============================================================================

FROM oven/bun:1-alpine AS bun-bin

FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

# Instalar dependencias de compilación de forma reproducible
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copiar código fuente y compilar NestJS hacia dist/
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN bun run build

# ==============================================================================
# Etapa de ejecución ligera para producción
# ==============================================================================
FROM oven/bun:1-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY --from=builder /app/dist ./dist

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health || exit 1

CMD ["bun", "dist/main.js"]
