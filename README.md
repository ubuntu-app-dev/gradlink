# GradLink

## Test Accounts

Created by the seed (see [Commands](#commands)). **Password for all accounts:** `Demo1234`

- Graduates sign in at `/login`.
- Department and university coordinators sign in at `/coordinator/login`.

### Graduates
| Email | Name | Program | Department |
|-------|------|---------|------------|
| `maria.santos@gradlink.test` | Maria Santos | BS Information Technology | CICS |
| `jon.reyes@gradlink.test` | Jon Reyes | BS Nursing | Nursing |
| `ana.cruz@gradlink.test` | Ana Cruz | BS Pharmacy | Pharmacy |

### Department Coordinators
| Email | Department |
|-------|------------|
| `coord.cics@gradlink.test` | College of Information and Computing Studies |
| `coord.nursing@gradlink.test` | College of Nursing |
| `coord.pharmacy@gradlink.test` | College of Pharmacy |

### University Coordinator
| Email | Role |
|-------|------|
| `coord.university@gradlink.test` | University Coordinator |

### Larger roster (40 graduates per department)
The seed also creates 40 graduates per department ([prisma/seed-roster.ts](prisma/seed-roster.ts)), all with password `Demo1234`:
- **Student numbers** `YYYY-D###` (D = 1 CICS, 2 Nursing, 3 Pharmacy), e.g. `2021-1029`.
- **Emails** `first.last.D###@gradlink.test`, e.g. `clarisse.gutierrez.1029@gradlink.test`.
- About 60% are **claimed** (can sign in, with employment records and a tracer survey).
- 3 per department are **waiting** in that coordinator's Pending Claims.
- The rest are **not claimed yet**: use their student number, last name and year at `/register` to test claiming.

### Testing notes
- Five wrong passwords for the same email locks that email out for 15 minutes.
- Re-running the seed resets these accounts and the sample graduates' data (profile, employment, surveys, saved jobs, notifications).
- **Claim flow:** the three sample graduates have already claimed their records, so to test registration:
  1. As the university coordinator, import a CSV on **Graduates** (use the **Template** button for the format).
  2. Register one of those student numbers at `/register`.
  3. As that department's coordinator, approve it on **Pending Claims**. The graduate can then sign in.
- **Approval flow:** jobs and announcements posted by a department coordinator stay hidden from graduates until the university coordinator approves them on **Approvals**.
- **New department coordinators:** created by the university coordinator on **Departments**. The temporary password is shown once and must be changed on first sign-in.

## Routes

### Graduate Dashboard (`/graduate`)
- `/graduate` — Dashboard
- `/graduate/profile` — Profile management
- `/graduate/employment` — Employment records
- `/graduate/employment/history` — Employment history
- `/graduate/surveys` — Tracer surveys
- `/graduate/surveys/[id]` — Survey detail
- `/graduate/jobs` — Job board
- `/graduate/events` — Alumni events
- `/graduate/announcements` — Announcements
- `/graduate/notifications` — Notifications
- `/graduate/settings` — Account settings

### Department Coordinator Dashboard (`/department`)
- `/department` — Dashboard with stats & recent claims
- `/department/analytics` — Analytics (graduates, employment, surveys, claims)
- `/department/graduates` — Graduate management
- `/department/employment` — Employment reports
- `/department/surveys` — Survey assignments & responses
- `/department/claims` — Pending claim approvals
- `/department/announcements` — Department announcements
- `/department/events` — Alumni events management
- `/department/jobs` — Job opportunities management
- `/department/settings` — Account settings

### University Coordinator Dashboard (`/university`)
- `/university` — Dashboard (includes the pending-approvals reminder)
- `/university/approvals` — Approve or reject department jobs and announcements
- `/university/departments` — Departments and department coordinator accounts
- `/university/graduates` — All graduate records and the registrar CSV import
- `/university/employment` — Employment reports
- `/university/jobs` — Job opportunities (university-wide and departments')
- `/university/announcements` — University announcements
- `/university/events` — Alumni events
- `/university/analytics` — Analytics
- `/university/settings` — Account settings

### Authentication
- `/login` — Graduate login
- `/coordinator/login` — Coordinator login
- `/register` — Graduate registration

## Database (Supabase)

The app uses a Supabase Postgres database. Set both URLs in `.env` (Supabase → **Connect** → **ORMs** → **Prisma**):

| Variable | Supabase connection | Used by |
|----------|---------------------|---------|
| `DATABASE_URL` | Transaction pooler, port **6543**, ending in `?pgbouncer=true` | The running app ([lib/prisma.ts](lib/prisma.ts)) |
| `DIRECT_URL` | Session pooler, port **5432** | Prisma CLI: migrations and seed ([prisma7.config.ts](prisma7.config.ts)) |

**Security:** Supabase exposes every table in `public` through its REST API. GradLink doesn't use that API, so every
GradLink table has Row Level Security on with no policies, and the `anon`/`authenticated` roles have no access
(migration `20261128050000_lock_down_supabase_api`). **Any new table needs the same**: see
[prisma/enable-rls.sql](prisma/enable-rls.sql).

## Commands
```bash
npx prisma migrate deploy --config prisma7.config.ts  # Apply database migrations (Supabase)
npx prisma migrate dev --config prisma7.config.ts     # Create a new migration while developing
npx prisma db seed --config prisma7.config.ts         # Seed database with test accounts
npx next dev           # Start development server
npx next build --webpack  # Production build (webpack required for Tailwind CSS 4)
```