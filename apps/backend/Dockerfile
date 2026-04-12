FROM node:22-alpine AS base

WORKDIR /app
RUN apk add --no-cache libc6-compat

FROM base AS deps

WORKDIR /app
COPY package.json tsconfig.json tsconfig.build.json nest-cli.json ./
RUN corepack enable && npm install

FROM deps AS build

WORKDIR /app
# The shared @dpr/db workspace package is expected to exist when the monorepo is assembled.
COPY src ./src
RUN npm run build

FROM base AS runtime

ENV NODE_ENV=production
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

EXPOSE 3000

CMD ["node", "dist/main.js"]
