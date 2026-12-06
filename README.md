
# FFP Management System

A relational database management application designed for Foundation Fighting Poverty (FFP), a non-profit organization.

Developed as a course project for CS 341 — Database Systems at the Institute of Business Administration (IBA), Karachi.

## 1. Project Overview

The FFP Management System aims to centralize the management of volunteers, campaigns, donors, donations, beneficiaries and aid distributions.

The system uses a PostgreSQL relational database to maintain consistent operational records, enforce organizational business rules and support reporting for administrative decision-making.

The application follows a three-tier architecture consisting of a React frontend, an Express REST API and a PostgreSQL database.

## 2. System Features

The system is designed to support:

- Staff authentication and role-based access control
- Volunteer registration and management
- Campaign management
- Volunteer assignments and contributed hours
- Donor record management
- Monetary and in-kind donation recording
- Beneficiary management
- Aid distribution and donation balance tracking
- Administrative reporting
- Database-level validation and business rule enforcement

The database implementation has been completed and tested. Application integration and end-to-end testing are ongoing.

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Database | PostgreSQL |
| Database Administration | pgAdmin 4 |
| Backend | Node.js, Express.js |
| Frontend | React, Vite |
| Database Connectivity | node-postgres (pg) |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcryptjs |
| Version Control | Git and GitHub |

The application uses raw, parameterized SQL rather than an Object-Relational Mapping (ORM) framework.

## 4. Project Structure

```text
FFP-Management-System/
├── database/
│   ├── 01_schema.sql
│   ├── 02_seed.sql
│   ├── 03_verify.sql
│   ├── 04_routines.sql
│   ├── 05_tests.sql
│   ├── 07_reports.sql
│   ├── 08_views.sql
│   └── README.md
├── backend/
│   ├── src/
│   ├── .env.example
│   ├── API_ROUTES.md
│   └── package.json
├── frontend/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

Supporting documentation and testing screenshots are maintained in the local `docs/` and `evidence/` directories and may be submitted separately.

## 5. Prerequisites

Install the following software before setting up the application:

- PostgreSQL
- pgAdmin 4
- Node.js (version 22 recommended)
- npm
- Git
- A code editor such as Visual Studio Code

## 6. Database Setup

### Step 1: Create the Database

1. Open pgAdmin 4.
2. Connect to your local PostgreSQL server.
3. Create a new database named `ffp_db`.
4. Open the Query Tool for `ffp_db`.

### Step 2: Execute the SQL Scripts

For a fresh database, execute the following scripts in order:

1. `database/01_schema.sql`
2. `database/02_seed.sql`
3. `database/04_routines.sql`
4. `database/08_views.sql`

The remaining SQL scripts are used for verification, testing and reporting.

| SQL File | Purpose |
|---|---|
| 01_schema.sql | Creates tables, constraints and indexes |
| 02_seed.sql | Populates the database with demonstration records |
| 03_verify.sql | Verifies the initial database implementation |
| 04_routines.sql | Creates stored procedures, functions and triggers |
| 05_tests.sql | Tests database operations and business rules |
| 07_reports.sql | Contains standalone reporting queries |
| 08_views.sql | Creates reusable reporting views |

Run `03_verify.sql` after loading the seed data.

Run `05_tests.sql` after installing the routines and triggers.

Run individual queries from `07_reports.sql` to generate reports.

**Important:**

- Execute the initial setup scripts on an empty database.
- Do not rerun the seed script on an existing populated database.
- Load the seed data before installing the triggers.
- If a transaction fails, execute `ROLLBACK;` before retrying.
- The database contains synthetic demonstration records, not confidential organizational records.

## 7. Backend Setup

Open PowerShell from the project root.

```powershell
cd backend
npm install
```

Create a local environment configuration file if one does not already exist:

```powershell
Copy-Item .env.example .env
```

Configure the following variables in `backend/.env`:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=ffp_db
DB_USER=postgres
DB_PASSWORD=your_postgresql_password

JWT_SECRET=your_generated_secret

CLIENT_ORIGIN=http://localhost:5173
```

Generate a secure JWT secret using:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `JWT_SECRET`.

Replace `DB_PASSWORD` with your local PostgreSQL password.

Start the backend:

```powershell
npm run dev
```

The backend API runs at:

http://localhost:5000/api

Keep this terminal running while using the application.

## 8. Frontend Setup

Open a second PowerShell terminal from the project root.

```powershell
cd frontend
npm install
```

Create the frontend environment file if one does not already exist:

```powershell
Copy-Item .env.example .env
```

Ensure `frontend/.env` contains:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```powershell
npm run dev
```

Open the application in a browser:

http://localhost:5173

Both the backend and frontend must be running.

## 9. User Roles and Permissions

The system is designed around three staff roles.

| Module | Administrator | Coordinator | Data Entry |
|---|---|---|---|
| Dashboard | View | View | View |
| Volunteers | Manage | View | Manage |
| Campaigns | Manage | Manage | View |
| Volunteer Assignments | Manage | Manage | No Access |
| Donors | Manage | No Access | Manage |
| Donations | Manage | View | Manage |
| Beneficiaries | Manage | No Access | Manage |
| Distributions | Manage | View | Manage |
| Staff | Manage | No Access | No Access |
| Reports | View | No Access | No Access |

Management operations are subject to the applicable database constraints and business rules.

Authorization is enforced at the backend rather than relying solely on frontend navigation restrictions.

## 10. Demonstration Accounts

The seed database includes the following accounts for local testing.

| Role | Username | Password |
|---|---|---|
| Administrator | admin | AdminDemo123! |
| Coordinator | coordinator | CoordDemo123! |
| Data Entry | dataentry | EntryDemo123! |

These credentials are intended exclusively for the academic demonstration environment.

Passwords are stored as bcrypt hashes in the database.

## 11. Database Implementation

The relational database consists of eight core tables:

- staff
- volunteer
- campaign
- volunteer_assignment
- donor
- donation
- beneficiary
- distribution

### Data Integrity

The database uses:

- Primary keys
- Foreign keys
- UNIQUE constraints
- NOT NULL constraints
- CHECK constraints
- Default values
- Indexes

These mechanisms maintain entity integrity, referential integrity and domain integrity.

### Stored Procedures

The database includes the following stored procedures:

| Procedure | Purpose |
|---|---|
| assign_volunteer | Assigns a volunteer to a campaign |
| record_donation | Records a monetary or in-kind donation |
| distribute_donation | Records aid allocated to a beneficiary |
| deactivate_volunteer | Marks a volunteer as inactive |
| deactivate_beneficiary | Marks a beneficiary as inactive |

### Database Triggers

Triggers enforce operational business rules, including:

- Preventing monetary distributions that exceed the available donation balance
- Preventing donation amounts from being reduced below amounts already distributed
- Protecting historical donation and distribution records against deletion
- Preventing assignments involving inactive volunteers
- Preventing new assignments to completed or cancelled campaigns

### Database Function

The `campaign_summary` function returns aggregated campaign information for reporting purposes.

### Database Views

Two persistent SQL views are provided for reusable reporting.

| View | Purpose |
|---|---|
| vw_donation_balance | Displays monetary donations received, distributed and remaining |
| vw_volunteer_participation | Summarizes volunteer campaign participation and contributed hours |

Example usage:

```sql
SELECT *
FROM vw_donation_balance
ORDER BY donation_id;
```

```sql
SELECT *
FROM vw_volunteer_participation
ORDER BY total_hours DESC, full_name;
```

These views derive their results from the underlying relational tables without duplicating stored data.

### Transactions

PostgreSQL transactions are used to maintain atomicity and support safe database operations.

Transaction testing demonstrates that temporary changes can be reversed using `ROLLBACK`, preserving the original records.

## 12. Reporting

The database provides standalone SQL reports through `07_reports.sql`, the `campaign_summary` function and the reporting views.

Reporting functionality supports analysis of:

- Campaign activity
- Monetary donations and available balances
- Volunteer participation and contributed hours
- Beneficiary assistance and aid distributions

The SQL reports use joins, aggregate functions, grouping and conditional expressions to transform operational records into meaningful information.

## 13. Testing

Database testing includes:

- Schema and seed data verification
- Primary key, foreign key and uniqueness verification
- CHECK constraint validation
- Stored procedure execution
- Trigger enforcement
- Positive and negative test cases
- Transaction rollback verification
- Report and view output verification

Application testing includes authentication, authorization, permitted CRUD operations, stored procedure integration and database error handling.

Application-level testing is finalized separately from database testing.

## 14. Troubleshooting

| Issue | Suggested Solution |
|---|---|
| PostgreSQL authentication failed | Check DB_USER and DB_PASSWORD in backend/.env |
| Database does not exist | Confirm that ffp_db has been created |
| Cannot find an installed dependency | Run npm install in the appropriate directory |
| Cannot find a local source module | Verify that all project files have been downloaded |
| Failed to fetch | Confirm that the backend server is running |
| Port already in use | Stop the conflicting development server |
| 401 Unauthorized | Check login credentials or authentication token |
| 403 Forbidden | Verify that the user has the required role |

## 15. Security and Scope

This application is intended for a local academic demonstration.

Actual environment files, database passwords and JWT secrets must not be committed to GitHub.

Production deployment would require additional security measures, including restricted database accounts, HTTPS, rate limiting and secure credential management.

## 16. Contributors

- Sausan Faruqi
- Rehmeen Ali

**Course:** CS 341 — Database Systems

**Institution:** Institute of Business Administration (IBA), Karachi

**Semester:** Fall 2026

**Organization:** Foundation Fighting Poverty (FFP)
