# Known Limitations

Being honest about limits is part of good engineering. These are the real ones in this version.

**Product / design**
1. **Simultaneous first alerts can create two incidents.** Alerts after the first are always counted correctly (the counter update is atomic and this is tested). But if two *brand-new* identical alerts arrive within a few milliseconds, both may find nothing to group with and each creates an incident. Fixing it fully needs a database-level unique rule on "active incident per fingerprint", which MongoDB's partial indexes cannot express for "status is not resolved" on older versions.
2. **Severity classification is rule-based.** It uses keyword matching plus repeat counts. It is a heuristic, not machine learning, and may misjudge unusual wording.
3. **The grouping window slides.** An incident keeps absorbing a repeating alert as long as each repeat arrives within the window of the previous one. A problem that repeats every 29 minutes (with a 30-minute window) stays one incident forever until resolved.
4. **The status page shows current health only.** There is no uptime history, past-incident list or subscriptions.
5. **Service health is derived only from incidents.** PulseOps does not ping or probe anything; "monitoring" means receiving alerts you send. It is a simulation, not infrastructure monitoring.
6. **Notifications (email, Slack) are not implemented.** The prompt marked this module optional.
7. **No password reset or email verification.** An admin can deactivate accounts, but a forgotten password cannot be recovered by email. Anyone can self-register as a developer.
8. **Notes cannot be edited or deleted**, and deleting an incident is permanent.
9. **Search uses text matching on the server**, which is fine for thousands of records but is not a full-text search engine.

**Security**
10. **Logout does not invalidate a stolen token.** Logging out deletes the cookie, but the signed token itself stays valid until it expires (7 days). Deactivating a user does block them immediately because the user is checked on every request. A production system would add refresh tokens or a revocation list.
11. **Rate limits are per IP address**, not per API key or user.
12. **Cross-site cookies in production.** With the frontend on Vercel and the backend on Render, the login cookie belongs to a different "site" than the page. It is configured correctly (`SameSite=None; Secure`), but some browsers' strict privacy modes block such cookies and login will appear to fail. The robust fix is to put both under one domain, or have Vercel forward `/api` calls to Render (explained in the deployment guide).

**Hosting**
13. **Render's free plan sleeps** after inactivity, so the first request after a pause can take about a minute.
14. **MongoDB Atlas free tier** has limited storage and requires allowing your IP address (or 0.0.0.0/0 for demos) in Network Access.

**Testing**
15. Backend tests were verified on Mongoose 7 / MongoDB 4.0 by the author; run them on your machine to confirm for the Mongoose 8 setup.
16. Frontend tests use a fake API. They prove the screens behave correctly given certain responses; the Postman collection and manual checklist prove the real API does.
17. No automated browser (end-to-end) tests and no coverage report. Visual design and mobile layout were not inspected in a real browser by the author.
18. **The deployment settings (Render, Vercel, the `/api` proxy option and `TRUST_PROXY_HOPS=2`) follow those services' documentation but were not tested on real accounts by the author.** Use the verification checklist in `docs/DEPLOYMENT.md` after deploying.
19. **Only one kind of origin list is supported for CORS**: addresses in `CLIENT_URL`. Vercel preview deployments (which get their own random addresses) are not allowed unless you add them to `CLIENT_URL`.
