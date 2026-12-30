# Security

## Reporting a problem

Please do not open a public issue. Use **Security → Report a vulnerability** on this repository.
Include the steps to reproduce it. Do not test against the live shop or with other people's accounts.

## What we protect, and from whom

| Risk | Main protection | Where |
|---|---|---|
| A shopper changes prices or marks an order paid | The browser sends only products, options and quantities. The server prices orders in whole pesewas. Only a payment confirmed with Paystack marks an order paid. | `services/pricing.js`, `services/payments.js` |
| Fake, altered or repeated payment messages | HMAC signature over the raw body, then a direct check with Paystack of status, reference, amount and currency, inside one locked transaction | `controllers/paymentController.js`, `services/payments.js` |
| A customer reaches admin features or someone else's order | Role read from the database on every request; ownership check on every order and payment | `middleware/authMiddleware.js`, `controllers/orderController.js` |
| A customer gives themselves extra rights | Strict list of allowed fields per route; unknown fields are refused | `validation/schemas.js` |
| SQL injection | Values are always parameters; column and sort names come from fixed lists | `models/` |
| Stolen or reused logins | httpOnly cookie, 12 hours (7 days with "remember me"), cancelled by password, role or status changes | `utils/session.js` |
| Guessing passwords and codes | Limits by address and by account; email codes are hashed, single use and allow 5 tries an hour | `middleware/rateLimitMiddleware.js`, `models/usersModel.js` |
| Requests sent from other websites | Exact list of allowed sites, checked on every change; SameSite cookie | `middleware/securityMiddleware.js` |
| Harmful scripts and uploads | Content Security Policy; images are checked and re-encoded, SVG refused; the photo bucket is private | `vercel.json`, `middleware/uploadMidleware.js`, `services/storage.js` |
| Lost customer or order records | No code deletes accounts or orders; the database refuses to delete a user who has orders | `migrations/003_orders_payments.js` |

Not covered: a hacked hosting, Paystack, Google or email account, or a hacked admin computer. Use two-step login on all of them.

## Who can use each route

| Route (under `/api`) | Public | Customer | Admin |
|---|:-:|:-:|:-:|
| `GET /products`, `/products/:id`, `/featured`, `/trending`, `/categories/list`, `/category/:category` | ✓ | ✓ | ✓ |
| `POST /products`, `PUT` and `DELETE /products/:id` | | | ✓ |
| `POST /users` (register), `/users/auth`, `/users/logout` | ✓ | ✓ | ✓ |
| `POST /users/forgot-password`, `GET` and `POST /users/reset-password/:token` | ✓ | ✓ | ✓ |
| `GET /auth/google`, `/auth/facebook` and their callbacks | ✓ | ✓ | ✓ |
| `GET` and `PUT /users/profile`, `PUT /users/password`, `PUT /users/email` | | own | own |
| `POST /users/verify-email`, `/users/resend-otp`, `GET /users/verification-status` | | own | own |
| `POST /profile/upload`, `DELETE /profile/picture` | | own | own |
| `GET /users`, `GET`, `PUT` and `DELETE /users/:id` (delete deactivates) | | | ✓ |
| `POST /orders/quote` (prices only, saves nothing) | ✓ | ✓ | ✓ |
| `POST /orders`, `GET /orders/myorders` | | own | own |
| `GET /orders/:id` | | own | ✓ |
| `POST /payments/initialize`, `/payments/verify` | | own order | own order |
| `GET /orders`, `/orders/statistics`, `/analytics`, `/top-products` | | | ✓ |
| `PUT /orders/:id` (status only), `/orders/:id/deliver`, `DELETE /orders/:id` (cancels, never if paid) | | | ✓ |
| `GET` and `PUT /settings`, `GET` and `DELETE /settings/:key` | | | ✓ |
| `POST /upload`, `DELETE /upload/:filename` | | | ✓ |
| `POST /payments/paystack-webhook` | Paystack signature only | | |
| `GET /health`, `/uploads/*` (outside `/api`) | ✓ | ✓ | ✓ |

`tests/access.test.js` checks this table.

## Running it safely

- **Settings:** see `backend/.env.example`. The server will not start with missing, weak or placeholder values.
- **Database changes:** back up, then run `npm run migrate` in `backend`, or start once with `RUN_MIGRATIONS=true`.
- **Database user:** give the running server `SELECT, INSERT, UPDATE, DELETE` on its own database only. Migrations also need `CREATE, ALTER, INDEX, REFERENCES, DROP`, so use a separate user for them if you can.
- **Backups:** export every day with `mysqldump --single-transaction --ssl-mode=VERIFY_IDENTITY`, keep encrypted copies for 30 days somewhere other than the host, and practise restoring each month. Exports contain customer data and must never be committed.
- **Records:** `audit_log` holds admin actions, role changes, password and email changes, and payments. Look for `payment.duplicate`, `payment.mismatch` and `payment.success_on_cancelled_order`: these need a person to check them, and often a refund in Paystack.

## Customer data

We keep name, email, phone, delivery address, orders and an optional photo. Card and mobile money details go
straight to Paystack and never reach our server. Under Ghana's Data Protection Act, 2012 (Act 843), ask a
professional about registering with the Data Protection Commission, our privacy page (`src/Pages/Help/Privacy.jsx`), how long records are kept,
customers' requests to see or erase their data, and storing data outside Ghana.
