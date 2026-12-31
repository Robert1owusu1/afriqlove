# Afriqlove Kente Palace

Online store: React and Vite website, Express and MySQL API (`backend/`), Paystack payments.

## Run it on your computer

1. Create an empty MySQL database and a user for it.
2. `cp backend/.env.example backend/.env` and fill it in. Use a Paystack **test** key.
3. API: `cd backend && npm install && npm run migrate && npm run dev`
4. Website, in a second terminal: `npm install && npm run dev`, then open http://localhost:5173
5. First admin account: `cd backend && npm run setup-admin`

## Photo storage (Cloudflare R2)

Render erases its disk on every restart, so the live API keeps photos in R2. Until R2 is set up, it refuses photo uploads.

1. In Cloudflare, open **R2 Object Storage** and create a bucket, for example `afriqlove-photos`. Leave it private: the API shows the photos.
2. Open **Manage API tokens** and create a token with **Object Read & Write** for that bucket only.
3. In Render, open the API service, then **Environment**, and add:

   | Name | Value |
   |---|---|
   | `R2_ENDPOINT` | The S3 API address without the bucket name: `https://ACCOUNT_ID.r2.cloudflarestorage.com` |
   | `R2_BUCKET` | The bucket name |
   | `R2_ACCESS_KEY_ID` | From the token |
   | `R2_SECRET_ACCESS_KEY` | From the token. Cloudflare shows it once. |

   Add all four at once: the server does not start with only some of them.
4. After Render restarts, open **Dashboard** or **Settings** in the shop admin and press **Test photo storage**. Then edit each product in the admin pages and add its photo again. Photos lost earlier cannot be brought back.

## Running the shop

Everything here is in the shop admin. **Get your shop ready** on the dashboard shows what is still missing, and tests the photo storage and the emails.

- **Products**: up to 9 photos each, and how many you have. The number goes down when an order is paid. While someone pays, their
  cloth is held for 15 minutes. Leave the number empty for cloth you can always make again.
- **Settings**: the delivery fee for each region, and from which amount delivery is free. Until you save your own, delivery is
  free from GH₵ 50.
- **Orders**: changing the status emails the customer. A paid order that you cancel goes back into stock, but you refund the money in Paystack.
- **Reviews**: only customers who received a cloth can review it, and nothing shows until you publish it.
- **Discounts**: codes with an end date and a limit. A code counts as used when the order is paid.
- **Visitors**: counted without cookies or names. End the links in your profiles with `?from=instagram` or `?from=tiktok` to see where people come from.
- **Problems**: faults on the website and the server. New ones are emailed to the shop email in Settings, once a day at most.

Emails are sent only when the `EMAIL_` settings are filled in.

## Website address

Customers use https://afriqlovekente.vercel.app. The API takes orders only from the addresses in `FRONTEND_URL`, and
`vercel.json` sends visitors of the older `ecom-itcu` and `ecom-wie3` addresses there. When you add your own domain,
change `FRONTEND_URL`, `vercel.json`, `index.html`, `public/robots.txt` and `public/sitemap.xml`.

## Checks

- Website: `npm run lint`, `npm test` and `npm run build`. `npm run preview` serves the build with the live security headers.
- API: `cd backend && TEST_DB_USER=... TEST_DB_PASSWORD=... npm test`. The user must be allowed to create
  databases. The tests only touch databases named `ecom_*_test`.

See [SECURITY.md](SECURITY.md) for how the shop is protected and how to report a problem.
