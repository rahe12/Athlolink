# ─────────────────────────────────────────────────────────────────────────────
# AthloLink — Multi-Stage Docker Build
# Stage 1: Install dependencies (uses full node image for native modules)
# Stage 2: Build Next.js application
# Stage 3: Lean production runtime (alpine)
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: Dependency Installation ─────────────────────────────────────────
FROM node:20-alpine AS deps

# Install build tools needed for native Node modules
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy package files first to leverage Docker layer caching
COPY package.json package-lock.json* ./

# Install ALL dependencies (including devDependencies for build)
RUN npm ci --no-audit --no-fund --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=300000

# ── Stage 2: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy all source files
COPY . .

# Build Next.js for production
# Environment variables needed at build time (non-secret)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN npm run build

# ── Stage 3: Production Runtime ───────────────────────────────────────────────
FROM node:20-alpine AS runner

# Local OCR for passport / ID images and scanned PDFs. No identity document is
# sent to an external OCR provider; Tesseract and Poppler run inside this container.


WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create a non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public assets
COPY --from=builder /app/public ./public

# Copy pre-built Next.js output with correct ownership
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

# Start the server
CMD ["node", "server.js"]
