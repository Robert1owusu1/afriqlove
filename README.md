# Afriqlove Kente Palace

Online store: React and Vite website, Express and MySQL API (`backend/`), Paystack payments.

## Run it on your computer

1. Create an empty MySQL database and a user for it.
2. `cp backend/.env.example backend/.env` and fill it in. Use a Paystack **test** key.
3. API: `cd backend && npm install && npm run migrate && npm run dev`
4. Website, in a second terminal: `npm install && npm run dev`, then open http://localhost:5173
5. First admin account: `cd backend && npm run setup-admin`

## Checks

- Website: `npm run lint`, `npm test` and `npm run build`. `npm run preview` serves the build with the live security headers.
- API: `cd backend && TEST_DB_USER=... TEST_DB_PASSWORD=... npm test`. The user must be allowed to create
  databases. The tests only touch databases named `ecom_*_test`.

See [SECURITY.md](SECURITY.md) for how the shop is protected and how to report a problem.
