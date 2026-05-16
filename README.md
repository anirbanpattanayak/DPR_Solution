# DPR Solution

A production-ready, full-stack authentication platform built as a TypeScript monorepo. Provides secure user signup, login, and profile management with a modern frontend and a hardened API backend, all orchestrated via Docker Compose.

## Overview

DPR Solution is a SaaS-ready authentication system designed to serve as the foundation for products that need secure onboarding out of the box. It solves the common challenge of bootstrapping a full-stack project with proper auth, validation, rate limiting, and deployment infrastructure from day one.

**Key goals:**

- Secure, JWT-based authentication with bcrypt password hashing
- Type-safe monorepo with shared database package
- One-command local development via Docker Compose
- CI/CD pipeline with automated linting, building, and validation
- Production deployment via Coolify

## Features

- **User Signup** — Name, email, and password with client-side and server-side validation
- **User Login** — JWT token issuance with configurable expiration
- **Profile Endpoint** — Protected `GET /api/auth/me` returns authenticated user data
- **Health Check** — `GET /api/health` for load balancer and orchestrator probes
- **Rate Limiting** — Global throttling via `@nestjs/throttler`
- **Security Hardening** — Helmet headers, CORS configuration, input whitelisting
- **Environment Validation** — Zod schema validates all backend env vars at startup
- **Client-Side Validation** — Real-time form validation (email format, password strength)
- **Database Seeding** — Admin user seeded via Prisma seed script
- **Role & Status System** — User model supports `ADMIN`/`USER` roles and `ACTIVE`/`INVITED`/`DISABLED` statuses
- **Standalone Next.js Output** — Optimized Docker image with standalone build

## Tech Stack

| Layer          | Technology                                      |
| -------------- | ----------------------------------------------- |
| Frontend       | Next.js 15, React 19, Tailwind CSS 4            |
| Backend        | NestJS 11, Passport, JWT, bcrypt, Helmet, Zod   |
| Database       | PostgreSQL 18, Prisma ORM 6                     |
| Language       | TypeScript 5.8+ (strict mode)                   |
| Runtime        | Node.js 22+                                     |
| Package Manager| npm 11 (workspaces)                             |
| Containerization| Docker, Docker Compose                         |
| CI/CD          | GitHub Actions                                  |
| Deployment     | Coolify (Compose-based)                         |

## Project Structure

```
dpr-solution/
├── apps/
│   ├── frontend/          # Next.js 15 application
│   │   ├── app/           # App Router pages (auth/login, auth/signup)
│   │   ├── components/    # UI components and auth forms
│   │   ├── lib/           # API client, validation utilities
│   │   └── public/        # Static assets
│   └── backend/           # NestJS 11 API server
│       └── src/
│           ├── auth/      # Auth module (controller, service, guards, strategies)
│           ├── users/     # Users module (service, module)
│           ├── profile/   # Profile controller (GET /auth/me)
│           ├── health/    # Health check endpoint
│           ├── prisma/    # Prisma service wrapper
│           ├── config/    # Zod env validation schema
│           └── common/    # Shared decorators and interfaces
├── packages/
│   └── db/                # Shared Prisma database package (@dpr/db)
│       ├── prisma/        # Schema, migrations, seed script
│       ├── src/           # Client export, env loader
│       └── scripts/       # Build and generation scripts
├── infra/
│   ├── docker/            # Multi-stage Dockerfiles (frontend, backend)
│   ├── scripts/           # Build orchestrator, env/docker validators, auth test
│   └── coolify.md         # Deployment documentation
├── .github/workflows/     # CI pipeline (ci.yml)
├── docker-compose.yml     # Full-stack orchestration
├── .env.example           # Environment variable template
├── tsconfig.base.json     # Shared TypeScript configuration
└── package.json           # Root workspace configuration
```

## Installation

### Prerequisites

- Node.js >= 22.0.0
- npm >= 11
- Docker and Docker Compose
- PostgreSQL 18 (provided via Docker)

### Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/your-org/dpr-solution.git
   cd dpr-solution
   ```

2. **Copy environment variables:**

   ```bash
   cp .env.example .env
   ```

3. **Update secrets in `.env`:**

   Replace placeholder values for `JWT_SECRET`, `POSTGRES_PASSWORD`, and `DATABASE_URL` with secure values.

4. **Start all services:**

   ```bash
   docker compose up --build
   ```

   This starts PostgreSQL, runs migrations, and launches both frontend and backend.

5. **Verify services are running:**

   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api/health
   - Database: localhost:5432

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run both frontend and backend from root
npm run dev:all
```

This starts the backend (port 3001) and frontend (port 3000) concurrently with prefixed log output.

To run services individually:

```bash
# Backend only (watch mode)
npm run dev

# Frontend only
npm run dev:frontend
```

## Usage

### Web Interface

- **Homepage:** http://localhost:3000 — Landing page with navigation to auth flows
- **Signup:** http://localhost:3000/auth/signup — Create a new account
- **Login:** http://localhost:3000/auth/login — Sign in with existing credentials

### API Examples

**Sign up a new user:**

```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "SecurePass1", "name": "John Doe"}'
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2026-05-13T00:00:00.000Z",
    "updatedAt": "2026-05-13T00:00:00.000Z"
  }
}
```

**Log in:**

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "SecurePass1"}'
```

**Get profile (authenticated):**

```bash
curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

## Configuration

### Environment Variables

| Variable                   | Description                          | Default                     |
| -------------------------- | ------------------------------------ | --------------------------- |
| `NODE_ENV`                 | Runtime environment                  | `production`                |
| `FRONTEND_PORT`            | Frontend port                        | `3000`                      |
| `BACKEND_PORT`             | Backend port                         | `3001`                      |
| `DATABASE_URL`             | PostgreSQL connection string         | (required)                  |
| `JWT_SECRET`               | JWT signing secret (min 32 chars)    | (required)                  |
| `JWT_EXPIRES_IN`           | Token expiration duration            | `7d`                        |
| `CORS_ORIGIN`              | Allowed origins (comma-separated)    | `http://localhost:3000`     |
| `THROTTLE_TTL`             | Rate limit window (seconds)          | `60`                        |
| `THROTTLE_LIMIT`           | Max requests per window              | `100`                       |
| `NEXT_PUBLIC_API_BASE_URL` | Backend URL for browser requests     | `http://localhost:3001/api` |
| `POSTGRES_DB`              | Database name                        | `dpr_solution`              |
| `POSTGRES_USER`            | Database user                        | `postgres`                  |
| `POSTGRES_PASSWORD`        | Database password                    | (required)                  |
| `LOG_LEVEL`                | Logging verbosity                    | `info`                      |
| `TZ`                       | Timezone                             | `Asia/Kolkata`              |

## API Documentation

All endpoints are prefixed with `/api`.

| Method | Endpoint       | Auth     | Description              |
| ------ | -------------- | -------- | ------------------------ |
| POST   | `/auth/signup` | Public   | Register a new user      |
| POST   | `/auth/login`  | Public   | Authenticate and get JWT |
| GET    | `/auth/me`     | Bearer   | Get current user profile |
| GET    | `/health`      | Public   | Service health check     |

### Request/Response Schemas

**POST /auth/signup**

```json
// Request
{ "email": "string", "password": "string", "name": "string (optional)" }

// Response 201
{ "accessToken": "string", "user": { "id", "email", "name", "createdAt", "updatedAt" } }

// Response 409
{ "message": "Email is already in use" }
```

**POST /auth/login**

```json
// Request
{ "email": "string", "password": "string" }

// Response 200
{ "accessToken": "string", "user": { "id", "email", "name", "createdAt", "updatedAt" } }

// Response 401
{ "message": "Invalid email or password" }
```

## Scripts

| Command                    | Description                                    |
| -------------------------- | ---------------------------------------------- |
| `npm run build`            | Build backend via orchestrator script          |
| `npm run build:backend`    | Build backend TypeScript                       |
| `npm run build:frontend:fast` | Fast frontend build (skips lint)            |
| `npm run build:db`         | Generate Prisma client                         |
| `npm run dev`              | Start backend in watch mode                    |
| `npm run dev:frontend`     | Start frontend in dev mode                     |
| `npm run dev:all`          | Start backend and frontend concurrently        |
| `npm run lint`             | Type-check all workspaces                      |
| `npm run test`             | Run auth flow integration test                 |
| `npm run db:generate`      | Generate Prisma client                         |
| `npm run db:migrate`       | Deploy pending migrations                      |
| `npm run db:seed`          | Seed admin user                                |
| `npm run validate:env`     | Validate .env.example completeness             |
| `npm run validate:compose` | Validate docker-compose.yml syntax             |
| `npm run validate:docker`  | Validate Dockerfile structure                  |

## Testing

Run the auth flow integration test:

```bash
npm run test
```

This executes `infra/scripts/test-auth-flow.mjs` which validates the signup → login → profile flow against a running backend.

To run with services up:

```bash
docker compose up -d
npm run test
```

## Deployment

### Docker Compose (Recommended)

```bash
# Production build and start
docker compose up --build -d

# View logs
docker compose logs -f

# Stop services
docker compose down
```

### Coolify

1. Create a new Compose-based application in Coolify
2. Point it at the repository root `docker-compose.yml`
3. Add all variables from `.env.example` in Coolify environment settings
4. Persist the `db_data` volume
5. Expose frontend on port 3000 publicly
6. Keep backend internal unless public API access is needed
7. Verify health endpoints respond before switching traffic

See [`infra/coolify.md`](infra/coolify.md) for detailed instructions.

### CI/CD

GitHub Actions runs on pushes to `main`/`develop` and on pull requests:

1. Install dependencies
2. Generate Prisma client
3. Lint (type-check) all workspaces
4. Build backend
5. Build frontend
6. Validate environment example
7. Validate Docker Compose config
8. Validate Dockerfiles

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Make changes following the project's coding standards (see [RULES.md](RULES.md))
4. Ensure `npm run lint` passes
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/): `feat: add user avatar upload`
6. Push and open a Pull Request against `develop`
7. Ensure CI passes before requesting review

## License

This project is proprietary and unlicensed for public distribution. All rights reserved.

## Future Improvements

- Email verification flow with token-based confirmation
- Password reset / forgot password functionality
- Refresh token rotation for enhanced security
- Role-based access control (RBAC) middleware
- User management admin panel
- OAuth2 social login providers (Google, GitHub)
- API rate limiting per-user (not just global)
- OpenAPI/Swagger documentation generation
- End-to-end testing with Playwright
- Monitoring and observability (structured logging, metrics)
