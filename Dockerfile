# Multi-Stage Production Dockerfile for AquaFlow
FROM node:20-alpine AS builder

WORKDIR /app

# 1. Build Client
COPY client/package*.json ./client/
RUN cd client && npm ci
COPY client/ ./client/
RUN cd client && npm run build

# 2. Setup Server
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

COPY server/package*.json ./server/
RUN cd server && npm ci --only=production

COPY server/ ./server/
COPY --from=builder /app/client/dist ./client/dist

# Generate Prisma Client in server
RUN cd server && npx prisma generate

EXPOSE 5000

CMD ["node", "server/server.js"]
