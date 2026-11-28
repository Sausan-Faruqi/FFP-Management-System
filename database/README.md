FFP database setup
1. Create an empty database named ffp_db in pgAdmin.
2. Run in this order (Query Tool, F5): 01_schema.sql, 02_seed.sql, 04_routines.sql.
3. Optional checks: 03_verify.sql (after 02) and 05_tests.sql (after 04).
4. Run each script once only. To start over: drop ffp_db, recreate it, then run 01, 02, 04 again. Never re-run 02_seed.sql after 04_routines.sql, because the triggers reject some of the seed rows.
5. If a script errors, run ROLLBACK; before retrying.
6. Demo logins: admin / AdminDemo123!, coordinator / CoordDemo123!, dataentry / EntryDemo123!