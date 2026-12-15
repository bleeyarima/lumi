# Lumi's Spark online store

Next.js (App Router) + TypeScript + Tailwind + Supabase + Paystack, for Vercel.

## Before launch: check these
- **Email:** the brief had `preciousugw umba94@gmail.com` (with a space). The site uses `preciousugwumba94@gmail.com`. Confirm it in Admin > Settings.
- **WhatsApp:** confirm +234 702 652 8521 is registered on WhatsApp.
- **Map:** uses "Rukuba Road, Jos". Confirm the pin.
- Delete the SAMPLE products.

## 1. Install
Needs Node 20.9 or newer.

    npm install
    cp .env.example .env.local    # then fill it in
    npm run dev                   # http://localhost:3000

`npm install` creates `package-lock.json`; commit it. Keep Next.js on its latest patch (`npm update next`).

## 2. Configure Supabase
Create a **new, empty** project at supabase.com (the migrations assume nothing else is in the `public` schema).
From Project Settings copy into `.env.local`:

| Variable | Value |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | anon / publishable key |
| SUPABASE_SERVICE_ROLE_KEY | service_role / secret key. **Server only. Never add NEXT_PUBLIC_.** |
| NEXT_PUBLIC_SITE_URL | `http://localhost:3000`, later your live address |
| PAYSTACK_SECRET_KEY | see section 8 |

## 3. Run the database migrations
In Supabase > SQL Editor, run these files in order, once each:
`supabase/migrations/001_schema.sql`, `002_functions.sql`, `003_security.sql`.
For test data also run `supabase/seed.sql` (everything is labelled SAMPLE).
Do **not** run anything in `supabase/tests/` on Supabase.

## 4. Authentication
Authentication > Providers: enable Email. Authentication > URL Configuration:
- Site URL: your live address
- Redirect URLs: `http://localhost:3000/auth/callback**` and `https://YOUR-DOMAIN/auth/callback**`

Set up custom SMTP (Authentication > Emails) before launch; the built-in mailer is heavily rate limited.
Confirmation and reset links should be opened in the same browser that requested them.

## 5. Storage
`003_security.sql` creates the public `product-images` bucket (JPG/PNG/WebP, 5 MB, admin-only uploads). Nothing else to do.

## 6. GitHub

    git init && git add . && git commit -m "Lumi's Spark store"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/lumis-spark.git
    git push -u origin main

`.env.local` is ignored by git.

## 7. Deploy to Vercel
Import the repository, add all five variables under Settings > Environment Variables, then deploy.
Set NEXT_PUBLIC_SITE_URL to the live address and redeploy.
Vercel's free Hobby plan is for non-commercial use, so a trading shop needs a paid plan.

## 8. Paystack
1. Create a Paystack account. Start with the **test** secret key in PAYSTACK_SECRET_KEY.
2. Paystack > Settings > API Keys & Webhooks, webhook URL: `https://YOUR-DOMAIN/api/paystack/webhook`
3. Admin > Settings: tick "Accept Paystack online payment".
4. Place a test order and confirm it shows as paid. Then switch to the live key.

Prices are calculated in the database; payments are verified with Paystack from the server before an order is marked paid.

## 9. First administrator
Register on the website with the owner's email and confirm it. Then in the SQL Editor:

    insert into user_roles (user_id, role)
    select id, 'admin' from auth.users where email = 'OWNER_EMAIL';

Sign in and open `/admin`.

## 10. Daily use
- **Products:** Admin > Products > Add product. Save, add photos, set sizes/colours and stock, tick "Visible in the shop".
- **Orders:** Admin > Orders. Update status, payment and delivery details. Mark cash orders "paid" once money is received.
  Cancelling returns stock. Refunds are made in the Paystack dashboard.
- **Marketing:** discount codes, hero and promo banners, Instagram photos, review approval, subscriber list.
- **Settings:** contacts, hours, WhatsApp, announcement, delivery fee, payment methods.

## Test checklist before going live
- [ ] Register, confirm email, sign in, reset password
- [ ] Add a product with photos and two sizes; find it with search and filters
- [ ] Guest order with cash on delivery; track it with order number + phone
- [ ] Signed-in order; it appears in My account
- [ ] Paystack test payment, and a cancelled payment followed by "Pay now"
- [ ] Discount code; cancel an order and check stock returns
- [ ] A customer account cannot open /admin
- [ ] All of the above on an Android phone and an iPhone

## Tests
`npm run test:db` checks the database rules on a local, throwaway PostgreSQL (never your Supabase project).
`npm run typecheck` checks types.

## Not included yet
- Order confirmation emails or SMS (confirmation is on screen)
- Sending newsletters (addresses are only collected)
- Automatic Instagram feed (photos are added in Admin > Marketing)
- Delivery fees by state (one flat fee)
- Privacy, returns and delivery policy pages
- Spam protection beyond basic checks (consider a CAPTCHA if abused)
- Unpaid online orders release their stock after 2 hours, when the next order is placed
