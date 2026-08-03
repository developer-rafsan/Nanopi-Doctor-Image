FROM node:22-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_MAX_UPLOAD_SIZE=2048
ARG NEXT_PUBLIC_MAX_UPLOAD_FILES=500
ENV NEXT_PUBLIC_MAX_UPLOAD_SIZE=$NEXT_PUBLIC_MAX_UPLOAD_SIZE
ENV NEXT_PUBLIC_MAX_UPLOAD_FILES=$NEXT_PUBLIC_MAX_UPLOAD_FILES
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
  adduser --system --uid 1001 nextjs && \
  mkdir -p /tmp/doctor-image && chown nextjs:nodejs /tmp/doctor-image

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV TEMP_DIR=/tmp/doctor-image

CMD ["node", "server.js"]
