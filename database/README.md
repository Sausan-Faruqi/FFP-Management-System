# FFP Management System — Database Documentation

## 1. Overview

The FFP Management System uses PostgreSQL as its relational OLTP database to manage staff, volunteers, campaigns, volunteer assignments, donors, donations, beneficiaries and distributions.

This directory contains the SQL scripts required to create, populate, verify and test the database, along with reporting queries and reusable views.

## 2. Prerequisites

- PostgreSQL (developed and tested using PostgreSQL 18)
- pgAdmin 4
- Access to a local PostgreSQL server

## 3. SQL Files

| File | Purpose |
|---|---|
| `01_schema.sql` | Creates the eight relational tables and their constraints. |
| `02_seed.sql` | Populates the database with demonstration data. |
| `03_verify.sql` | Verifies the database implementation and populated data. |
| `04_routines.sql` | Creates stored procedures, functions and triggers. |
| `05_tests.sql` | Tests database routines and business-rule enforcement. |
| `07_reports.sql` | Contains dashboard and reporting SQL queries. |
| `08_views.sql` | Creates reusable reporting views and demonstrates their output. |

## 4. Database Setup

1. Open pgAdmin 4 and connect to the local PostgreSQL server.
2. Create an empty database named `ffp_db`.
3. Open the Query Tool for `ffp_db`.
4. Open and execute the following scripts in order using F5:

   - `01_schema.sql`
   - `02_seed.sql`
   - `04_routines.sql`
   - `08_views.sql`

5. Refresh the public schema to inspect the tables, functions, procedures and views.

The verification, testing and reporting scripts can be executed separately as described below.

## 5. Verification and Testing

- Run `03_verify.sql` after `02_seed.sql` to verify the initial database implementation.
- Run `05_tests.sql` after `04_routines.sql` to test routines and business rules. Review the individual test blocks and expected errors before execution.
- Execute individual queries from `07_reports.sql` to inspect dashboard statistics and report outputs.
- Execute the SELECT queries in `08_views.sql` to verify the reporting views.

The initial demonstration dataset contains 10 records in each of the seven main entity tables and 12 records in the volunteer_assignment table, for a total of 82 records.

## 6. Database Tables

| Table | Purpose |
|---|---|
| `staff` | Stores staff details, roles and authentication information. |
| `volunteer` | Stores volunteer profiles and activity status. |
| `campaign` | Stores campaign details, dates, budgets and responsible staff. |
| `volunteer_assignment` | Links volunteers to campaigns and records contributed hours. |
| `donor` | Stores individual, organizational and anonymous donor information. |
| `donation` | Records monetary and in-kind donations. |
| `beneficiary` | Stores beneficiary details, needs and activity status. |
| `distribution` | Records the allocation of donations to beneficiaries. |

## 7. Data Integrity and Business Rules

The database uses primary keys, foreign keys, UNIQUE, NOT NULL and CHECK constraints to maintain relational integrity and validate data.

Stored procedures, functions and triggers support controlled database operations and enforce additional business rules, including volunteer assignments, donation recording, beneficiary distributions and prevention of monetary over-distribution.

Volunteer and beneficiary records support soft deactivation to preserve historical information.

## 8. Database Views

Two reporting views are provided in `08_views.sql`:

### vw_donation_balance

Displays monetary donations, associated donors and campaigns, amounts received, amounts distributed and remaining balances.

### vw_volunteer_participation

Displays volunteer names, activity status, number of campaigns joined and total hours contributed.

Both views derive their results from existing relational tables without storing duplicate data or modifying the underlying records.

## 9. Transaction Management

PostgreSQL transactions support controlled execution of database operations using BEGIN, COMMIT and ROLLBACK.

ROLLBACK can be used during temporary database demonstrations to undo uncommitted changes and preserve the original demonstration data.

## 10. Demo Accounts

| Username | Password | Role |
|---|---|---|
| admin | AdminDemo123! | Administrator |
| coordinator | CoordDemo123! | Coordinator |
| dataentry | EntryDemo123! | Data Entry |

These accounts are intended exclusively for local academic demonstrations.

## 11. Important Setup Notes

- Execute the initial schema, seed and routine installation scripts once on a fresh database.
- Do not re-run `02_seed.sql` after installing `04_routines.sql`, because the triggers reject some of the original seed rows.
- If a transaction fails, execute `ROLLBACK;` before retrying.
- Do not drop or recreate an existing working database unless a complete reset is intentionally required.
- A complete reset permanently removes existing records. Back up any required data before proceeding.
- To perform a complete reset, recreate `ffp_db` and repeat the database setup sequence in Section 4.
- The reporting views can be installed on an existing working database without recreating the schema or seed data.

## 12. Application Integration

The Node.js and Express backend connects to PostgreSQL and executes parameterized SQL queries and stored procedure calls.

For application installation, environment configuration and frontend setup, refer to the [main project README](../README.md).
