FROM node:22-bookworm AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm AS backend-build
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --no-audit --no-fund
COPY backend/ ./
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app/backend
ENV NODE_ENV=production
COPY --from=backend-build /app/backend/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=backend-build /app/backend/dist ./dist
COPY --from=backend-build /app/backend/src ./src
COPY --from=backend-build /app/backend/.env.example ./.env.example
COPY --from=backend-build /app/backend/data ./data
COPY --from=frontend-build /app/frontend/dist ./public
COPY Assets /app/Assets

EXPOSE 4000
CMD ["node", "dist/server.js"]
