# Acceptance test plan

Use a fresh disposable database and fictional records.

- Build solution, start app, confirm database created and admin API rejects unauthenticated requests.
- Sign in with configured secret, save company settings, refresh and confirm persistence.
- Add two electricians with rates, block one on a working day. Preview two-worker job: ensure blocked day is skipped; test deadline too short and unavailable trade.
- Add supplier, sponsored supplier, offer with price/date; verify customer matching, labels and links.
- Submit kitchen renovation and solar roof examples using AI; check missing information, editable scope, small materials, worker counts and warnings. Test without a key and manual entry.
- Submit a manual project, copy tracking ID/code, verify wrong code returns not found. Ensure pending request creates no bookings.
- Approve with revised costs; verify crew rate replaces marked labour estimates, dates reserved, and customer tracking displays revised quote. Approve overlapping requests and confirm no duplicated worker-day bookings.
- Cancel approved request and verify dates freed. Complete another through In progress. Restart application and verify data remains.
- Verify tax rounding, compound taxes, zero cost and invalid quantities. Print preliminary estimate.
- Audit dependencies, review logs and source history for credentials before public release.
