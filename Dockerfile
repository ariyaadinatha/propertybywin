# ── Stage 1: install deps (needs build tools for better-sqlite3) ──
FROM node:22-alpine AS deps
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# ── Stage 2: runtime image ──
FROM node:22-alpine
WORKDIR /app

# Copy compiled node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source (no .env, no data, no uploads)
COPY server ./server
COPY public ./public
COPY package.json ./

# Persistent directories (overridden by volumes at runtime)
RUN mkdir -p data public/uploads

EXPOSE 3000
CMD ["node", "server/index.js"]
