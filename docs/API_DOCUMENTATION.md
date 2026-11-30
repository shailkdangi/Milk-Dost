# API documentation

Base path: `/api`

Success:

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 } }
```

`meta` is present on paginated lists.

Error:

```json
{ "success": false, "message": "Validation failed", "errors": [{ "field": "mobile", "message": "Enter a valid 10-digit mobile number" }] }
```

Send `Authorization: Bearer <accessToken>` on vendor routes except register, login, refresh, and health. Admin routes require the server-configured `ADMIN_TOKEN` as a bearer token.

`vendorId` is always taken from the token.

## Health

`GET /api/health`

Returns `data.status` and `data.database` (`connected`, `not_configured`, or `error`).

## Auth

| Method | Path | Body |
|---|---|---|
| POST | `/api/auth/register` | `name`, `businessName`, `mobile`, `password`, `address`, `city` |
| POST | `/api/auth/login` | `mobile`, `password` |
| POST | `/api/auth/refresh` | `refreshToken` |
| GET | `/api/auth/me` | |
| PUT | `/api/auth/profile` | profile fields, optional `currentPassword` and `newPassword` |

Login and register return `vendor`, `accessToken`, and `refreshToken`.

## Customers

| Method | Path | Notes |
|---|---|---|
| GET | `/api/customers` | `q`, `area`, `status` (`active`, `inactive`, `all`), `page`, `limit`. `meta.areas` lists areas. |
| POST | `/api/customers` | fields plus optional `latitude` and `longitude` |
| GET | `/api/customers/:id` | customer and subscriptions |
| PUT | `/api/customers/:id` | same fields as create |
| DELETE | `/api/customers/:id` | sets `isActive` to false |

Location is stored as `{ type: "Point", coordinates: [longitude, latitude] }`.

## Milk rates

| Method | Path | Notes |
|---|---|---|
| GET | `/api/milk-rates` | current types |
| POST | `/api/milk-rates` | `name`, `ratePerLitre`. Also writes history. |
| PUT | `/api/milk-rates/:id` | `name`, `ratePerLitre`, `isActive`. A changed rate writes history. |
| GET | `/api/milk-rates/history` | optional `milkTypeId` |

## Subscriptions

| Method | Path | Notes |
|---|---|---|
| GET | `/api/subscriptions` | optional `customerId`, `status` |
| POST | `/api/subscriptions` | `customerId`, `milkTypeId`, `morningQuantity`, `eveningQuantity`, optional `ratePerLitre`, `startDate`, optional `endDate` |
| PUT | `/api/subscriptions/:id` | quantity, milk type, rate, dates |
| POST | `/api/subscriptions/:id/pause` | |
| POST | `/api/subscriptions/:id/resume` | |
| POST | `/api/subscriptions/:id/cancel` | |

Legacy subscription endpoints remain for existing records. The mobile app no longer uses subscriptions to create deliveries.

## Deliveries

| Method | Path | Notes |
|---|---|---|
| POST | `/api/deliveries/generate` | `date` `YYYY-MM-DD`, optional `shift`. Safe to call again. |
| POST | `/api/deliveries` | One-time milk entry: `customerId`, `milkTypeId`, `quantity`, optional `ratePerLitre`, `date`, `shift`, optional `remarks`. Repeating the same customer/date/shift updates that manual entry. |
| GET | `/api/deliveries/today` | `date`, optional `shift`. Defaults to today in Asia/Kolkata. |
| GET | `/api/deliveries` | `date`, `shift`, `customerId`, `status`, `page`, `limit` |
| POST | `/api/deliveries/:id/complete` | `deliveredQuantity`, optional `remarks`, `latitude`, `longitude`, `accuracy`, `clientRequestId` |
| POST | `/api/deliveries/:id/skip` | optional `remarks`, `clientRequestId` |

Complete always requires the vendor to call this endpoint. GPS status is saved and does not decide the status by itself.

`totalAmount` uses the rate stored on the delivery.

| POST | `/api/extras` | Extra charge: `customerId`, `date`, `shift`, `title` (such as Ghee or Paneer), `amount`. |
| POST | `/api/payments` | Manual payment: `customerId`, `date`, `amount`, optional `method` (`cash`, `upi`, `bank`, `other`) and `note`. Payments reduce outstanding balance. |

The same `clientRequestId` returns the already saved delivery, so an offline retry is not applied twice.

## Billing and reports

| Method | Path | Notes |
|---|---|---|
| GET | `/api/billing/monthly` | `year`, `month`, `q`, `page`, `limit` |
| GET | `/api/billing/summary` | month sales and outstanding |
| GET | `/api/billing/customer/:customerId` | one month if `year` and `month` are set, otherwise billing history and outstanding |
| PUT | `/api/billing/customer/:customerId` | `year`, `month`, `adjustmentAmount`, `adjustmentReason` |
| GET | `/api/reports/monthly` | business summary |
| GET | `/api/reports/monthly/customers` | table rows and totals |
| GET | `/api/reports/customer/:customerId` | month summary and daily deliveries |
| GET | `/api/dashboard` | home cards |

Month bill = sum of `totalAmount` on completed deliveries in that month.

Total payable = previous outstanding + this month's bill + this month's adjustment.

The report groups all legacy milk type names into one milk quantity. Extras and payments are shown separately; customer reports provide a day-by-day morning/evening/extra calendar.

## Settings

| Method | Path | Notes |
|---|---|---|
| GET | `/api/settings` | `gpsRadiusMeters` |
| PUT | `/api/settings` | `gpsRadiusMeters` from 20 to 1000 |

## Dashboard

`GET /api/dashboard` returns active customers, today's delivered litres, today's expected litres, pending and completed counts, this month's sales, and outstanding through the current month.

## Admin

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/vendors` | Admin bearer token required. |
| PUT | `/api/admin/vendors/:id` | Set `isActive`, `subscriptionPlan` (`trial`, `monthly`, `yearly`), and/or `subscriptionExpiresAt` (ISO date or null). |

The admin portal is served at `/admin`. Expired plans are disabled on the next vendor request, including requests made with an existing access token.
