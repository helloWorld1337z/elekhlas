# GarageFlow — Deployment Guide

## Prerequisites

- Node.js 20+
- A Supabase project (free tier works)
- A Vercel account (or any Next.js hosting)

---

## 1. Supabase Setup

### 1.1 Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Note your **Project URL** and **anon public key** from Settings → API.

### 1.2 Run Migration SQL

1. In the Supabase Dashboard, go to **SQL Editor**.
2. Open `src/lib/db/migration.sql` from this repository.
3. Paste the entire file and run it.
4. Confirm no errors in the output.

This creates:
- 29+ tables (profiles, customers, vehicles, job_cards, estimates, invoices, etc.)
- 20+ indexes
- 75+ Row-Level Security policies
- Storage bucket for inspection photos
- Seed data for center_settings

### 1.3 Configure Authentication

1. Go to **Authentication → Settings**.
2. Under **Redirect URLs**, add:
   - `http://localhost:3000/[lang]/auth/callback` (dev)
   - `https://your-domain.vercel.app/ar/auth/callback` (production)
   - `https://your-domain.vercel.app/en/auth/callback` (production)
3. Under **Email Auth**, ensure it's enabled (default).

### 1.4 Create the First Admin User

1. Go to **Authentication → Users → Invite user**.
2. Enter the admin email and send the invite.
3. After the user accepts, go to **SQL Editor** and run:

```sql
insert into profiles (id, full_name, role)
values (
  (select id from auth.users where email = 'admin@example.com' limit 1),
  'Admin Name',
  'admin'
);
```

4. Replace `admin@example.com` and `Admin Name` with actual values.

### 1.5 Configure Storage Bucket

The migration SQL already creates the `inspection-photos` bucket, but verify:

1. Go to **Storage → Buckets**.
2. Confirm `inspection-photos` exists and is **public**.
3. Policies should be set (created by migration SQL):
   - Authenticated users can upload
   - Authenticated users can read

### 1.6 Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

## 2. Local Development

```bash
npm install
npm run dev
# Opens at http://localhost:3000
```

Default route is `/ar/dashboard` (Arabic). Switch to `/en/dashboard` for English.

## 3. Vercel Deployment

### 3.1 Prepare the Repository

```bash
git add .
git commit -m "Ready for deployment"
git push
```

### 3.2 Import to Vercel

1. Go to [vercel.com](https://vercel.com) and import your GitHub repository.
2. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `next build`
   - **Output Directory**: `.next`

### 3.3 Environment Variables

Add these in Vercel → Project Settings → Environment Variables:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service_role key (Settings → API → service_role key) |

### 3.4 Deploy

Click **Deploy**. The app will be live at `https://your-project.vercel.app`.

## 4. Post-Deployment Checks

- [ ] Visit `https://your-project.vercel.app` — should redirect to `/ar/dashboard`
- [ ] Login with the admin email — should redirect to dashboard
- [ ] Visit `/en/dashboard` — should display in English (LTR)
- [ ] Visit `/ar/dashboard` — should display in Arabic (RTL)
- [ ] Create a customer, vehicle, appointment
- [ ] Create a job card, inspection, estimate
- [ ] Create an invoice and record a payment
- [ ] Verify inspection photo upload works

## 5. Troubleshooting

| Problem | Solution |
|---------|----------|
| Login redirects back to login | Check `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| "Account Not Set Up" | Admin has not created profile in Supabase yet — run the INSERT query from step 1.4 |
| 404 on pages | Ensure all routes exist in `src/app/[lang]/` |
| RLS errors on insert | Run the migration SQL — some policies may be missing |
| Storage upload fails | Check `inspection-photos` bucket exists and is public |
