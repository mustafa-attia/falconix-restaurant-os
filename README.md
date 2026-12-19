# FalconiX Restaurant OS

FalconiX Restaurant OS is a multi-tenant restaurant and cafe SaaS platform with customer
ordering, POS, kitchen display, order management, menu management, expenses, reports,
role-based permissions, and a FalconiX super-admin foundation.

## Technology

- Next.js 16, React 19, and TypeScript
- Tailwind CSS and shadcn/Radix UI components
- Prisma 6 and PostgreSQL/Supabase
- Supabase Storage and Realtime integrations
- Zod, React Hook Form, Decimal.js, ExcelJS, Recharts

## Local setup

1. Install Node.js 22+.
2. Create a Supabase PostgreSQL project.
3. Copy `.env.example` to `.env.local` and replace every placeholder.
4. Set `DATABASE_URL`, `DIRECT_URL`, and `AUTH_SECRET`. Configure
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY` for Supabase-backed features. Set `DEMO_PASSWORD`
   before running the development seed. Keep the service-role key server-side;
   never expose it as a `NEXT_PUBLIC_` variable.
5. Run `npm install`.
6. Run `npm run db:generate`.
7. Run `npm run db:migrate`.
8. Run `npm run db:seed`.
9. Run `npm run dev`.
10. Open `http://localhost:3000`.

## Development seed

The seed creates demo accounts such as `owner@falconix.demo`. Set a unique
`DEMO_PASSWORD` in `.env.local` before running it. Do not use demo accounts or
the development password in production.

## Database commands

- Create migration: `npm run db:migrate`
- Apply migrations: `npm run db:deploy`
- Seed development data: `npm run db:seed`
- Generate Prisma client: `npm run db:generate`

## Vercel deployment

Set `DATABASE_URL`, `DIRECT_URL`, and `AUTH_SECRET` in Vercel. Add
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` when using Supabase-backed features. Set
`NEXT_PUBLIC_APP_URL` to the deployed app's URL. Generate a unique `AUTH_SECRET`
(at least 16 characters); never reuse a sample value. Use the Supabase pooled
`DATABASE_URL` with `pgbouncer=true&connection_limit=1`; use `DIRECT_URL` for
migrations. Review and apply migrations deliberately with `npm run db:deploy`
before deployment; do not run migrations or seeds automatically during build.

## Known MVP limitations

- Live Supabase Auth Storage and Realtime require external credentials.
- Cash is implemented; card, wallet, and online integrations are prepared but not simulated as real payments.
- PDF export and automated inventory accounting remain future work.
- Report exports require a configured database and authorized server sessions.
