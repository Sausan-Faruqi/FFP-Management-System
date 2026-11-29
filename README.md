# FFP Phase 3 starter
Merge these files into the existing FFP-Management-System folder, retaining database/ and evidence/. Do not overwrite teammate changes without review. Requires Node 22, PostgreSQL and the Phase 1–2 scripts already installed in ffp_db. Run from PowerShell:

    cd backend
    npm install
    Copy-Item .env.example .env
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Edit backend/.env: set DB_PASSWORD to your local PostgreSQL password and JWT_SECRET to the generated string. Then npm run dev. In another terminal, from project root:

    cd frontend
    npm install
    Copy-Item .env.example .env
    npm run dev

Open http://localhost:5173 and click Check database connection. API: http://localhost:5000/api. Login via POST /auth/login with JSON username/password; use returned token as Bearer token for GET /auth/me and GET /admin-check. Admin check returns 403 for other roles. No business CRUD endpoints yet. Local demo only; use a restricted database account and HTTPS/rate limiting before production. Never commit .env. Commit package-lock.json after npm install.
