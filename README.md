# Barber Booking (many shops)

One website with many barbershops. The platform owner creates each shop and it gets its own link. This is a separate copy:
the live single-shop site in `../barber_shop` is not affected by anything here.

## Run it

```bash
npm --prefix backend run migrate
npm --prefix backend run seed     # creates the platform owner only
npm --prefix backend start        # API on http://localhost:5002
npm --prefix frontend run dev     # website on http://localhost:5177
npm --prefix backend test         # checks that shops cannot see each other's data
```

Its local database is `barbershop_saas`.

## Who does what

| Who | Where | Can |
|---|---|---|
| Customer | `/<shop>` | Book at that shop and follow their place in line |
| Shop owner | `/login`, `/admin` | Run their own shop only |
| Platform owner | `/login`, `/platform` | Create shops, copy their links, switch them off; sees no customers |

The development platform login is `platform` / `Platform123!` (see `backend/src/seed.js`).
A hosted database must be given its own `PLATFORM_PASSWORD`.

## Rules for changing it

- There is no public list of shops. Do not add an address that returns more than one.
- Every query for shop data must filter by `shop_id`. The shop comes from the signed token
  (owners) or the address (customers), never from the request body.
- A new table needs a `shop_id` and `ENABLE ROW LEVEL SECURITY`.
- Run `npm --prefix backend test` after any backend change.
- Customers see their bookings only with their phone number **and** a booking reference.

## Not done yet

- Payments and subscriptions
- SMS messages
- Owners cannot change or reset their password yet
- A customer who loses the booking reference must ask the shop
- Attempt limits are kept in memory, so they reset when the server restarts
- Prices are shown with `$`
- Not deployed
