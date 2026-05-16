# Environment File Review

## Files Reviewed
- `.env` (root)
- `.env.example` (root)
- `apps/backend/.env.example`
- `apps/frontend/.env.example`
- `packages/db/.env.example`

## Summary
The repository currently uses one active root `.env` for local development and several `.env.example` templates for different layers.

### Key findings
- `d:\MERN\DPR Solution\.env` contains local development values for PostgreSQL, JWT, CORS, and ports.
- Root `.env.example` is more production/Supabase oriented but still contains hard-coded secrets and actual-looking Supabase values.
- `apps/backend/.env.example` and `packages/db/.env.example` both target Supabase connection strings with placeholders.
- `apps/frontend/.env.example` exposes only public frontend variables, which is correct for Next.js public env vars.

### Risks / cleanup recommendations
- Avoid committing real secrets or long-lived keys in example files.
- Replace actual service keys and secret values with placeholder tokens such as `your-service-role-key`, `your-anon-key`, and `replace-with-a-long-random-secret`.
- Keep `NEXT_PUBLIC_*` variables in frontend examples only for values safe to expose.
- Consider aligning root and backend env naming if the same runtime is expected to use both.

## Recommended Fresh Templates

### Root `.env.example`
```env
# Core
APP_NAME=dpr-solution
NODE_ENV=development
TZ=Asia/Kolkata

# Public URLs
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api

# Ports
FRONTEND_PORT=3000
BACKEND_PORT=3001
POSTGRES_PORT=5432

# Database
POSTGRES_DB=dpr_solution
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dpr_solution?schema=public

# Auth
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12

# Security
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
CORS_CREDENTIALS=false
THROTTLE_TTL=60
THROTTLE_LIMIT=100
LOG_LEVEL=info

# Postgres tuning (Docker only)
POSTGRES_INITDB_ARGS=--encoding=UTF8 --lc-collate=C --lc-ctype=C
```

### `apps/backend/.env.example`
```env
NODE_ENV=development
PORT=3001
APP_NAME=DPR Solution API
API_PREFIX=api

# Database
DATABASE_URL=postgresql://postgres:[password]@localhost:5432/dpr_solution?schema=public
DIRECT_DATABASE_URL=postgresql://postgres:[password]@localhost:5432/dpr_solution

# Optional Supabase / managed DB fallback
# DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
# DIRECT_DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres

SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Auth
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12

# Security
THROTTLE_TTL=60
THROTTLE_LIMIT=20
CORS_ORIGIN=http://localhost:3000
CORS_CREDENTIALS=false
```

### `apps/frontend/.env.example`
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api
NEXT_PUBLIC_SUPABASE_URL=https://[project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### `packages/db/.env.example`
```env
DATABASE_URL=postgresql://postgres:[password]@localhost:5432/dpr_solution?schema=public
DIRECT_DATABASE_URL=postgresql://postgres:[password]@localhost:5432/dpr_solution

# Seed admin credentials for local development only
SEED_ADMIN_EMAIL=admin@dpr.local
SEED_ADMIN_PASSWORD=ChangeMe123!
```

## Notes
- If the project is intended to run in local Docker, keep root example values aligned with Docker defaults.
- If the project is intended to run against Supabase, maintain a separate env example or switch examples to placeholder values only.
- Do not commit actual production secrets or Supabase service keys.
