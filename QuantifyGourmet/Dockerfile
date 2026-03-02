# ===========================================================
# La Posada Frontend — Multi-stage Dockerfile (Dokploy-ready)
# ===========================================================

# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --frozen-lockfile 2>/dev/null || npm install

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# NEXT_PUBLIC_* se queman en el bundle en build time.
# En Dokploy: agregar en "Build Time Arguments" (no en Environment).
# Si no se pasa, el build igual funciona gracias al fallback en lib/config.ts.
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

RUN echo "Building with NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}"
RUN npm run build

# Stage 3: Runner (production-minimal)
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Next.js standalone necesita escuchar en 0.0.0.0 para Dokploy
ENV HOSTNAME=0.0.0.0

# Puerto configurable via ENV en runtime — Dokploy lo inyecta al container
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Static files (icons, sw.js, images, etc.)
COPY --from=builder /app/public ./public

# Pre-render cache directory
RUN mkdir .next && chown nextjs:nodejs .next

# Standalone server + static chunks
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Healthcheck — $PORT se resuelve en runtime via shell
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD sh -c "wget --no-verbose --tries=1 --spider http://127.0.0.1:${PORT}/ || exit 1"

CMD ["node", "server.js"]
