# Supabase

Push On stores accounts, groups and workouts in a Supabase project (free plan).

- `public-config.json` holds the project URL and **publishable** key. Both are meant to ship
  inside the web app; the row level security rules in `schema.sql` are what keep data private.
- **Never commit a secret key** (`sb_secret_...`) or the database password. The web app does not need them.
- `schema.sql` is the database setup. It has already been run on the project (2026-12-10).
  Changes to the database should go in new files (for example `migrations/002-....sql`) so the
  history stays clear.

Dashboard: https://supabase.com/dashboard/project/yzocrbwyvluyjaxckqjt
