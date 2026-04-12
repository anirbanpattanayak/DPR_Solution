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

FROM deps AS build
COPY . .
ENV NEXT_DISABLE_ESLINT=1
ENV SKIP_ENV_VALIDATION=1
RUN node node_modules/next/dist/bin/next build apps/frontend --no-lint

FROM base AS runtime
ENV NODE_ENV=production
WORKDIR /repo/apps/frontend
COPY --from=deps /repo/node_modules /repo/node_modules
COPY --from=build /repo/apps/frontend/.next/standalone ./
COPY --from=build /repo/apps/frontend/.next/static ./.next/static
COPY --from=build /repo/apps/frontend/package.json ./package.json
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD curl -fsS http://127.0.0.1:3000/ || exit 1
CMD ["dumb-init", "node", "server.js"]
