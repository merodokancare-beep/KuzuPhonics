# ==============================================================================
# KUZU PHONICS STATEWIDE PLATFORM - PRODUCTION DOCKERFILE (MOD-06)
# Target: Sikkim State Data Centre (SDC) / MeghRaj GI Cloud / Render / Linux VPS
# Hardened: Non-root execution (USER node)
# ==============================================================================

FROM node:20-alpine

WORKDIR /usr/src/kuzu-phonics

# Copy backend package manifests
COPY backend/package*.json ./backend/

# Install production dependencies
RUN cd backend && npm install --omit=dev

# Copy backend source and mobile-app client
COPY backend ./backend
COPY mobile-app ./mobile-app
COPY capacitor.config.json ./

# Create persistent directories and transfer ownership to non-root node user
RUN mkdir -p backend/public/uploads backend/data \
    && chown -R node:node /usr/src/kuzu-phonics

USER node

EXPOSE 5000

ENV NODE_ENV=production
ENV PORT=5000

CMD ["node", "backend/src/server.js"]
