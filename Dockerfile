FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY --chown=node:node backend/server.cjs backend/registration-store.cjs backend/sms-gateway-config.cjs ./backend/
COPY --chown=node:node backend/views/ ./backend/views/
COPY --chown=node:node frontend/ ./frontend/
COPY --chown=node:node .env.example ./.env.example

RUN mkdir -p /app/data && chown node:node /app/data
USER node

EXPOSE 3000
CMD ["node", "backend/server.cjs"]
