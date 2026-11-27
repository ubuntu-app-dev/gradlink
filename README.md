# GradLink

## Test Accounts

**Password for all accounts:** `Demo1234`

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

### Authentication
- `/login` — Graduate login
- `/coordinator/login` — Coordinator login
- `/register` — Graduate registration

## Commands
```bash
npx prisma db seed     # Seed database with test accounts
npx next dev           # Start development server
npx next build --webpack  # Production build (webpack required for Tailwind CSS 4)
```