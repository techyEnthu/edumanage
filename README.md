This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Supabase admin authentication

1. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` using the values from the Supabase project's API settings. Do not put a service-role or secret key in browser-visible environment variables.
2. Before applying migrations, provision the base database tables and their required columns, keys, and relationships in Supabase. The four migrations in `supabase/migrations/` do not create the base tables; they assume the required schema already exists. This repository does not include a base-schema migration.
3. In the Supabase SQL Editor, apply the migrations in this order:
   1. [`20261215162300_admin_auth.sql`](./supabase/migrations/20261215162300_admin_auth.sql)
   2. [`20261215205000_students_admin_rls.sql`](./supabase/migrations/20261215205000_students_admin_rls.sql)
   3. [`20261216130000_teachers_admin_rls.sql`](./supabase/migrations/20261216130000_teachers_admin_rls.sql)
   4. [`20261216183948_courses_batches_attendance_enrollments_rls.sql`](./supabase/migrations/20261216183948_courses_batches_attendance_enrollments_rls.sql)

   These migrations add access policies, grants, and the admin-signup trigger to the pre-existing schema; they do not create the base tables.
4. Enable email/password sign-in in Supabase Auth. Add the local and deployed `/auth/callback` URLs to the Supabase Auth redirect URL allow list if email confirmation is enabled.

The signup flow creates an Auth user with only the admin's name and institute name as metadata. A database trigger creates the institute, profile, and fixed `admin` membership in the same transaction. Client-provided role or membership values are never used. Dashboard pages retain their mock data and are protected by a server-side membership check.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
