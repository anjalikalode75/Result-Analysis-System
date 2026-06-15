# 🔒 Role-Based Access Control – What Changed

UI, CSS, animations, routing, Firebase config, CRUD, charts, analytics and
every existing feature are **unchanged**. Only authentication / authorization
was hardened.

## Files modified
1. **`signup.html`** – removed the "Register as" Admin/Student dropdown. Signup
   form now only collects name, email, password. The submit handler calls
   `signup(name, email, password)` (no role argument) and always redirects to
   the student dashboard.
2. **`js/auth.js`** – core RBAC logic:
   - New constant `ADMIN_EMAIL = 'admin@resultanalysis.com'` (change to your
     real admin email).
   - `signup()` no longer accepts a role. It always writes `role: "student"`.
   - Signing up with `ADMIN_EMAIL` is blocked with a friendly error.
   - `getUserProfile()` self-heals the predefined admin (creates/repairs the
     `users/{uid}` doc with `role:"admin"`).
   - Any non-admin email that somehow has `role:"admin"` in Firestore is
     downgraded to `student` on the client side.
   - `requireAuth('admin')` shows **"Access Denied"** and redirects students
     to `profile.html` if they manually open `dashboard.html`, `students.html`,
     `results.html`, or `analytics.html`.

## Files added
3. **`firestore.rules`** – server-side enforcement (deploy with
   `firebase deploy --only firestore:rules`):
   - `users/{uid}`: self-create only with `role:"student"`; users cannot change
     their own role; only admin can change roles or delete profiles.
   - `students/{id}` & `results/{id}`: read/write restricted to admin; each
     student can read only their own row (matched by email).

## How to set up the single admin
1. Set `ADMIN_EMAIL` in `js/auth.js` to your admin email.
2. In Firebase Console → Authentication → **Add user**, create that account
   with a password.
3. Log in once with that account – `getUserProfile()` will automatically create
   `users/{uid}` with `role:"admin"` and redirect to `dashboard.html`.

## Login flow (unchanged UI)
- `role === "admin"` → `dashboard.html`
- `role === "student"` → `profile.html`

## Protected pages (already wired via `requireAuth('admin')`)
`dashboard.html`, `students.html`, `results.html`, `analytics.html` all call
`requireAuth('admin')` in their JS modules, so students get "Access Denied"
and bounce to `profile.html`.

`profile.html` calls `requireAuth()` (any signed-in user) so students can view
their own profile, results, analytics and download their own result – exactly
as before.
