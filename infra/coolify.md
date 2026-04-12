# Coolify Deployment Notes

Use the repository root `docker-compose.yml` as the stack entrypoint.

1. Create a new Compose-based application in Coolify.
2. Point it at this repository and select the root compose file.
3. Add the variables from `.env.example` in Coolify secrets or environment settings.
4. Persist the Postgres volume by keeping the `db_data` named volume enabled.
5. Expose the frontend service publicly on port `3000`; keep the backend service internal unless you intentionally want a public API surface.
6. Ensure the backend health endpoint responds at `/api/health` and the frontend responds at `/` before switching traffic.

Recommended production values:

- `NODE_ENV=production`
- `JWT_SECRET` as a long random secret
- `DATABASE_URL` pointing at the `db` service inside the compose network
- `NEXT_PUBLIC_API_BASE_URL` set to the public backend URL if the browser needs direct API access
- `CORS_ORIGIN` set to the exact frontend origin
