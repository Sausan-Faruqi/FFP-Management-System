# FFP API route plan (build this in Phase C)

Starter already done and tested: login, `/auth/me`, auth + role middleware (`authenticate`, `authorize`), DB pool (`db.js`).
Roles: **A** = Administrator, **C** = Coordinator, **E** = Data Entry. Every route below needs `authenticate`, then `authorize(...)`.
Raw SQL only, parameterized (`$1, $2`). Never build SQL by joining strings.

## Permissions (one change from the Phase 3 doc: Coordinators can READ donations and distributions)
| Module | A | C | E |
|---|---|---|---|
| Dashboard | view | view | view |
| Volunteers | manage | view | manage |
| Campaigns | manage | manage | view |
| Assignments | manage | manage | none |
| Donors | manage | none | manage |
| Donations | manage | **view (GET only)** | manage |
| Beneficiaries | manage | none | manage |
| Distributions | manage | **view (GET only)** | manage |
| Staff | manage | none | none |
| Reports | view | none | none |

## Routes
**Auth (done):** POST /api/auth/login (public), GET /api/auth/me (A,C,E)

**Volunteers:** GET /api/volunteers (A,C,E), GET /:id (A,C,E), POST (A,E), PUT /:id (A,E), PATCH /:id/deactivate (A,E) -> `CALL deactivate_volunteer($1)`

**Campaigns:** GET (A,C,E), GET /:id (A,C,E), POST (A,C), PUT /:id (A,C), DELETE /:id (A,C). Delete only works if nothing references it; otherwise tell the user to set status Cancelled.

**Assignments:** GET, GET /:id, POST, PUT /:id, DELETE /:id (all A,C). POST -> `CALL assign_volunteer($1,$2,$3,$4,$5,NULL)` (volunteer, campaign, role, date, hours)

**Donors:** GET, GET /:id, POST, PUT /:id, DELETE /:id (A,E). Delete fails if the donor has donations (FK); show that message.

**Donations:** GET (A,C,E), GET /:id (A,C,E), GET /:id/balance (A,C,E), POST (A,E), PUT /:id (A,E). No DELETE route.
POST -> `CALL record_donation($1,$2,$3,$4,$5,$6,$7,$8,NULL)` (donor, campaign or null, staff, date, type, amount, items, payment). **staff comes from `req.user.staff_id`, never from the form.**

**Beneficiaries:** GET, GET /:id, POST, PUT /:id, PATCH /:id/deactivate (A,E) -> `CALL deactivate_beneficiary($1)`

**Distributions:** GET (A,C,E), GET /:id (A,C,E), POST (A,E), PUT /:id (A,E). No DELETE route.
POST -> `CALL distribute_donation($1,$2,$3,$4,$5,$6,NULL)` (donation, beneficiary, date, amount, items, remarks)

**Staff:** GET, GET /:id, POST, PUT /:id, DELETE /:id, PATCH /:id/password (A only). Hash passwords with bcryptjs (cost 10). Admin cannot delete themselves or the last Administrator. GET /api/lookups/staff (A,C) returns only staff_id + full_name for the campaign-lead dropdown.

**Dashboard/Reports:** GET /api/dashboard (A,C,E, role-appropriate numbers only), GET /api/reports/campaigns (A) -> `SELECT * FROM campaign_summary($1)` (id or NULL), GET /api/reports/donations (A), GET /api/reports/volunteers (A)

## Rules for the code
- **The CALL with INOUT id:** pass `null` as the last argument. The result row has `p_id`: `result.rows[0].p_id`.
- **Database errors:** triggers raise errors with `err.code === 'P0001'` and a readable `err.message` (for example "Distribution exceeds remaining balance (25000.00)"). Return that message to the user with HTTP 400. Also map `23505` (duplicate), `23514` (check failed) and `23503` (foreign key) to friendly 400/409 messages. Never send raw stack traces.
- **Dropdowns:** only list Active volunteers, Planned/Ongoing campaigns for new assignments, and Active beneficiaries for new distributions.
- **No deleting** volunteers, beneficiaries, donations or distributions. Use the deactivate procedures.
- **Seed phones** look like DEMO-V001: do not add a strict phone-format check.
- Remove `/api/db-check` and `/api/admin-check` (test-only) before the final version, or mention them in the report.
- Check each route in PowerShell or Thunder Client with all three roles before building its React page.
