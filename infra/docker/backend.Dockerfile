# syntax=docker/dockerfile:1.7

ARG NODE_VERSION=22.14.0

FROM node:${NODE_VERSION}-alpine AS base
RUN apk add --no-cache curl dumb-init
WORKDIR /repo
ENV npm_config_update_notifier=false

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/frontend/package.json apps/frontend/package.json
COPY apps/backend/package.json apps/backend/package.json
COPY packages/db/package.json packages/db/package.json
RUN --mount=type=cache,id=npm-cache,target=/root/.npm npm ci --include=dev
RUN npm ls @types/bcrypt || true

FROM deps AS build
COPY . .
ARG DATABASE_URL=postgresql://placeholder:placeholder@localhost:5432/placeholder?schema=public
ENV DATABASE_URL=$DATABASE_URL
RUN npm run prisma:generate --workspace=packages/db
RUN npm run build --workspace=packages/db
RUN npm run build --workspace=apps/backend

FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=deps /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages/db ./packages/db
COPY --from=build /repo/apps/backend/dist ./apps/backend/dist
COPY --from=build /repo/apps/backend/package.json ./apps/backend/package.json
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 CMD curl -fsS http://127.0.0.1:3001/api/health || exit 1
CMD ["dumb-init", "sh", "-c", "npx --yes wait-on tcp:db:5432 && node apps/backend/dist/main.js"]
