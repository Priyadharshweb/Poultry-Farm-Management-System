# Poultry Farm – Backend (Phase 2)

Spring Boot 3.3.5 · Java 21 · Maven · Spring Data JPA (Hibernate 6) · Oracle JDBC (ojdbc11)

## Status
Source code written and syntax-parsed only. NOT yet compiled or run against Oracle by the author.
Compile + run + Postman results from the project owner are the real test (see below).

## Run
```bash
cd poultry-farm-system/backend
mvn clean package -DskipTests      # compile check
mvn spring-boot:run
```
Defaults (override with environment variables):

| Variable | Default |
|---|---|
| DB_HOST | localhost |
| DB_PORT | 1521 |
| DB_SERVICE | FREEPDB1 |
| DB_USERNAME | POULTRY |
| DB_PASSWORD | your_database_password |
| DDL_AUTO | none  (Hibernate never touches your tables) |

PowerShell: `$env:DB_PASSWORD = "your-password"; mvn spring-boot:run`

Mapping diagnostic (optional): `DDL_AUTO=validate mvn spring-boot:run` makes Hibernate compare every
entity with the real table at startup. It only reads; it never changes the schema.

## Verify
* http://localhost:8080/api/health/db  → `{"status":"UP"}` (the schema details and counts appear only when signed in; Admin sees all, a Farm Manager sees counts of their own farms)
* http://localhost:8080/swagger-ui.html → try every endpoint in the browser
* Postman: import `../postman/poultry-phase2.postman_collection.json`, run the whole collection.

## Error format
```json
{ "timestamp": "...", "status": 422, "error": "Unprocessable Entity",
  "message": "Cannot sell 5000 birds; only 950 are available in flock FL-TST-1.",
  "path": "/api/bird-sales", "details": null }
```
400 validation (with `details` per field) · 404 not found · 409 duplicate / has dependants ·
422 business rule or DB rule · 500 unexpected.

## Authentication and farm ownership
Everything under `/api` except `POST /api/auth/login`, `POST /api/auth/signup` and `GET /api/health/db` needs
`Authorization: Bearer <token>` (token from `/api/auth/login`).

**Database prerequisite:** the authentication migration (`USER_FARMS`, `USER_SUPPLIERS` and the approval columns on `USERS`)
must already be applied. The application never creates or changes tables.

**Environment variables**
| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Signing key, 32+ characters. If unset a random key is generated at startup and every login ends on restart. |
| `JWT_TTL_MINUTES` | Token lifetime (default 480). |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL` (`ADMIN_FULL_NAME` optional) | Optional one-time creation of the first ADMIN. Used only when all three are set and no ADMIN exists yet. Remove them afterwards. |

**Ownership rules**
* A farm has exactly one owner (`USER_FARMS.FARM_ID` is the primary key); a Farm Manager can own many farms.
* Sheds, flocks and every operational record are reached only through the owner's farms; another user's record is answered with 404.
* A Farm Manager creating a farm becomes its owner. Admins cannot create farms; they assign an owner-less farm with `PUT /api/admin/farms/{id}/owner` (409 if it already has an owner).
* `USERS.FARM_ID`, `USER_SHEDS` and columns such as `RECORDED_BY` are never used for access decisions.
* Public sign-up creates a `FARM_MANAGER` that is disabled and `PENDING` until an Admin approves it (`POST /api/admin/users/{id}/approve`).
* Breeds, feed types and egg grades are shared: everyone can read, only an Admin can change them.

**Weekly mortality alerts** (`GET /api/plsql/mortality-alerts`)
* **Admin** runs `GENERATE_WEEKLY_MORTALITY_ALERTS`, which evaluates every farm and stores alerts (unchanged Phase 4 behaviour).
* **Farm Manager** never runs the procedure: the endpoint only reads alerts already stored for the manager's own farms
  (`generated: false` in the response). New alerts therefore appear after an Admin has run the weekly generation.

**Suppliers** (`/api/suppliers`)
* A Farm Manager creates (`POST`) and edits (`PUT`) their own suppliers; the creator becomes the single owner in the same transaction.
  There is no delete. Admins list all suppliers and assign an owner-less one with `PUT /api/admin/suppliers/{id}/owner` (409 if owned).
* A purchase order can only join a supplier and a farm that belong to the same Farm Manager. An existing order keeps its original
  supplier link when it is edited, so history stays usable after a farm transfer.

**Farm transfer** (Admin only)
* `POST /api/admin/farms/{id}/transfer` `{ newOwnerId, expectedCurrentOwnerId, reason? }` moves a farm that already has an owner.
  One transaction: lock the ownership row, check the current owner is the one the Admin saw (409 otherwise), update the single
  `USER_FARMS` row, write `FARM_OWNERSHIP_LOG`. A farm can never have two owners. `GET /api/admin/farms/{id}/ownership-history` lists changes.
* **Prerequisite:** run migration `05_farm_ownership_log_PROPOSED_DO_NOT_RUN_YET.sql` (after review) to create `FARM_OWNERSHIP_LOG`.
  Until then the Admin assign / transfer / history operations answer 422 "migration 05 has not been applied" and change nothing.

**Tests:** `mvn clean test` (unit tests, no database needed). Frontend: `cd frontend && npm test` and `npm run build`.
