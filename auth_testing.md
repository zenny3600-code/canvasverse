# Auth testing (Emergent-managed Clerk, dev instance on preview)
Clerk bot protection blocks headless sign-up / password sign-in — expected, not a bug.
Backend token: `cd /app/backend/tests && python clerk_token.py jane` (user jane+clerk_test@example.com) → Bearer JWT, 10 min.
Browser: `python clerk_token.py jane ticket` → open /sign-in, wait window.Clerk.loaded, then
  const si = await Clerk.client.signIn.create({strategy:"ticket", ticket}); await Clerk.setActive({session: si.createdSessionId});
Protected routes return 401 without a token; user B (bob) gets 404 on user A's verse ids.
