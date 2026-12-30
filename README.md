# Deskmate

**Premium school and office stationery, with smart inventory for schools and offices.**

Deskmate is an online stationery business in Nigeria. Customers browse supplies and order on WhatsApp. Schools and offices use their own dashboard to track what they have, what they use and what they spend, and get warned before they run out.

> This README describes the planned v1. Update it as features are built, so it always matches the code.

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Brand](#brand)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Supabase setup](#supabase-setup)
- [Google sign-in](#google-sign-in)
- [Creating the admin](#creating-the-admin)
- [Scripts](#scripts)
- [How the business logic works](#how-the-business-logic-works)
- [Security and privacy](#security-and-privacy)
- [Testing](#testing)
- [Deployment](#deployment)
- [Coding conventions](#coding-conventions)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

## Features

### Storefront

- Catalog with categories, search and filters
- Pack sizes (unit, pack, box, ream) and bulk price tiers
- Back-to-school and office starter bundles
- Order list, **Order on WhatsApp** and quote requests
- No online payment or checkout

### Customer dashboard (`/app`)

- Inventory with reorder levels and locations
- Usage logging and stock-in
- Low-stock alerts (in app and email) with one-tap WhatsApp reorder
- Spending and usage reports, with run-out forecasts
- Order history and receipts

### Admin dashboard (`/admin`)

- Overview: revenue, expenses, profit, cash flow and low stock
- Spreadsheet-style inventory and product uploads
- Customers, sales and automatic receipts
- Expense tracker, analytics, WhatsApp click logs and audit log
- Settings, including the low-stock level and WhatsApp number
- A confirmation modal before every important action

## Tech stack

| Area      | Tools                                             |
| --------- | ------------------------------------------------- |
| Framework | Next.js (App Router), TypeScript                  |
| UI        | Tailwind CSS, shadcn/ui, lucide-react             |
| Backend   | Supabase (Postgres, Auth, Storage, RLS, Realtime) |
| Animation | GSAP, Framer Motion, Lenis                        |
| Data      | Recharts, TanStack Table                          |
| Forms     | React Hook Form, Zod                              |
| Email     | Resend                                            |
| Receipts  | `@react-pdf/renderer`, `html-to-image`            |
| Hosting   | Vercel and Supabase                               |

## Brand

| Token        | Hex       | Use                      |
| ------------ | --------- | ------------------------ |
| Ink          | `#1C1A4A` | Primary text and buttons |
| Deep ink     | `#17153B` | Dark sections            |
| Copper       | `#C8744A` | The only accent          |
| Light copper | `#E39A74` | Accent on dark           |
| Ivory        | `#FAF6EE` | Page background          |
| Sand         | `#EDE6D8` | Cards and dividers       |
| Graphite     | `#20202C` | Body text                |
| Slate        | `#7B7A8A` | Secondary text           |

- **Fonts:** Cormorant Garamond (headlines), Manrope (interface and body)
- **Logos:** `public/brand/Deskmate_Logo.png`, `Deskmate_Logo_Light.png`, `Deskmate_Icon.svg`
- **Style:** generous space, copper hairlines, slow and smooth motion. Respect reduced-motion settings.

## Project structure

```
deskmate/
├── public/brand/              # logo files
├── src/
│   ├── app/
│   │   ├── (public)/          # storefront
│   │   ├── (auth)/            # sign in and sign up
│   │   ├── (customer)/app/    # customer dashboard
│   │   ├── (admin)/admin/     # admin dashboard
│   │   └── api/               # tracking, cron, webhooks
│   ├── components/            # ui, shared, layout, motion
│   ├── features/              # catalog, sales, receipts, alerts, expenses...
│   ├── lib/                   # supabase clients, formatting, whatsapp
│   ├── hooks/  config/  types/  styles/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── tests/
└── docs/
```

Each folder in `features/` holds its own `components/`, `hooks/`, `actions.ts`, `queries.ts`, `schemas.ts` and `types.ts`.

## Getting started

**You need:** Node.js (current LTS), pnpm, a Supabase account, and the Supabase CLI. Docker is needed only if you run Supabase locally.

```bash
git clone <your-repository-url> deskmate
cd deskmate
pnpm install
cp .env.example .env.local    # then fill in the values
pnpm dev
```

Open http://localhost:3000.

## Environment variables

| Variable                        | Purpose                                    | Secret  |
| ------------------------------- | ------------------------------------------ | ------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                       | No      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (anon) key                          | No      |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only admin key                      | **Yes** |
| `NEXT_PUBLIC_SITE_URL`          | Site address, e.g. `http://localhost:3000` | No      |
| `RESEND_API_KEY`                | Sends alert emails                         | **Yes** |
| `ALERTS_FROM_EMAIL`             | Sender address for alerts                  | No      |
| `CRON_SECRET`                   | Protects the scheduled alert job           | **Yes** |

Never commit `.env.local`, and never expose the service-role key in the browser.

## Supabase setup

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
supabase gen types typescript --linked > src/types/database.ts
```

For local development, `supabase start` runs a local copy, and `supabase db reset` reapplies migrations and `seed.sql`. Never run a reset against production data.

Storage buckets: `product-images` (public read, admin write) and `expense-receipts` (private).

## Google sign-in

1. In Google Cloud Console, create a project and set up the OAuth consent screen.
2. Create an OAuth client ID of type **Web application**.
3. Add your site addresses as authorized JavaScript origins.
4. Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
5. In Supabase, go to **Authentication**, enable **Google**, and paste the client ID and secret.
6. In Supabase URL configuration, add `<site-url>/auth/callback` to the redirect URLs.
7. Publish the Google app before launch, so it is not limited to test users.

## Creating the admin

There is no public admin sign-up.

1. In Supabase, go to **Authentication**, then **Users**, and add a user with email and password.
2. Copy the user's ID.
3. In the SQL editor, run:

```sql
insert into admins (user_id) values ('<user-id>');
```

4. Sign in at `/admin/login`, then set the WhatsApp number and low-stock level in Settings.

## Scripts

| Command          | What it does                 |
| ---------------- | ---------------------------- |
| `pnpm dev`       | Run the development server   |
| `pnpm build`     | Build for production         |
| `pnpm start`     | Run the production build     |
| `pnpm lint`      | Check code quality           |
| `pnpm typecheck` | Check TypeScript types       |
| `pnpm test`      | Run unit and component tests |
| `pnpm test:e2e`  | Run end-to-end tests         |

Define these in `package.json` when the project is scaffolded.

## How the business logic works

- **Ordering:** the site builds a WhatsApp message. It does not reduce stock.
- **Sales:** the admin records each sale. One database transaction reduces stock, saves prices and costs, and creates a receipt (`DM-YYYY-0001`).
- **Customer inventory:** purchases can be added automatically to a registered customer's inventory, with their agreement.
- **Low stock:** quantity is at or below the reorder level.
- **Voiding:** restores stock and marks the receipt `VOID`. Sales are never deleted.

| Measure      | Formula                                     |
| ------------ | ------------------------------------------- |
| Revenue      | Amounts paid on active sales                |
| Gross profit | Revenue minus cost of items sold            |
| Net profit   | Gross profit minus expenses                 |
| Cash flow    | Money in minus stock purchases and expenses |
| Days left    | Quantity divided by average daily usage     |

## Security and privacy

- Row Level Security on every table. Customers see only their own organization's data.
- Admin routes are checked in middleware and again on the server.
- Public receipts use long random links and are hidden from search engines.
- Visitor tracking stores no names, phone numbers or IP addresses in the app's database.
- Customers are told what the admin can see and can turn off inventory sharing.

## Testing

Cover at least:

- One customer cannot read another's data
- Sales reduce stock, and insufficient stock is rejected
- Voiding restores stock
- Low-stock alerts trigger at the right level
- Profit formulas are correct
- Guarded actions show a confirmation modal

## Deployment

1. Push the code to GitHub.
2. Import the repository into Vercel and add the environment variables.
3. Run `supabase db push` against the production project.
4. Set the Supabase Site URL and redirect URLs to your live domain.
5. Schedule the low-stock alert job and protect it with `CRON_SECRET`.
6. Turn on database backups where your Supabase plan offers them, and export important data regularly.
7. Test on a real phone: browse, order on WhatsApp, sign in, record a sale and open a receipt.

## Coding conventions

- TypeScript strict, no `any`
- Server Components by default
- Components under about 150 lines, with no business logic in JSX
- Zod validation on every input
- Colors come from design tokens, not hard-coded hex values
- Kebab-case file names, PascalCase component names
- Small commits on feature branches

## Troubleshooting

| Problem                                   | Fix                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| `redirect_uri_mismatch` on Google sign-in | The redirect URI in Google must exactly match the Supabase callback URL |
| Signed in but sent to the wrong site      | Check the Supabase Site URL and redirect URLs                           |
| Empty product list                        | Check that products are published and RLS policies are applied          |
| `/admin` keeps redirecting                | Confirm your user ID is in the `admins` table                           |
| Alert emails not arriving                 | Check the Resend key, sender domain and scheduled job                   |

## Roadmap

- **Phase 1:** brand, database and storefront
- **Phase 2:** admin dashboard, sales, receipts and expenses
- **Phase 3:** customer dashboard and low-stock alerts
- **Phase 4:** analytics, polish and launch before school resumption
- **Later ideas:** quotes and invoices, team accounts for schools, online payments

---

**Contact:** WhatsApp +234 906 911 5484
**Owner:** Fatai Omoyemi Jabar. All rights reserved.
