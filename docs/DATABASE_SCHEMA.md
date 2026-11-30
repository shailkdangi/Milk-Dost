# Database schema

Database name suggestion: `milk_dost`. All business collections store `vendorId` from the JWT. Clients cannot choose another vendor's id.

Timestamps `createdAt` and `updatedAt` are on every collection.

## Vendor

| Field | Type | Notes |
|---|---|---|
| name | string | required |
| businessName | string | required |
| mobile | string | unique, 10 digits |
| password | string | bcrypt hash, hidden by default |
| address | string | required |
| city | string | required |
| isActive | boolean | default true |

## Customer

| Field | Type | Notes |
|---|---|---|
| vendorId | ObjectId | Vendor |
| name, mobile, address, area, city | string | required |
| location | GeoJSON Point | `coordinates: [longitude, latitude]` |
| notes | string | optional |
| isActive | boolean | delete deactivates, it does not remove history |

Indexes: `vendorId + mobile`, `vendorId + name`, `vendorId + area`, `location` `2dsphere`.

## MilkType

Current rate for one vendor.

| Field | Type | Notes |
|---|---|---|
| vendorId | ObjectId | |
| name | string | unique per vendor, case-insensitive |
| ratePerLitre | number | current rate |
| isActive | boolean | |

No rates are inserted automatically.

## MilkRate

History row written when a type is created or its rate changes.

| Field | Type | Notes |
|---|---|---|
| vendorId | ObjectId | |
| milkTypeId | ObjectId | MilkType |
| milkTypeName | string | name at that time |
| ratePerLitre | number | |
| effectiveFrom | date | |

## Subscription

| Field | Type | Notes |
|---|---|---|
| vendorId, customerId, milkTypeId | ObjectId | |
| milkTypeName | string | snapshot |
| morningQuantity, eveningQuantity | number | litres, either can be 0 |
| ratePerLitre | number | copied from the milk type, then editable |
| startDate, endDate | string `YYYY-MM-DD` | endDate optional |
| status | string | `active`, `paused`, `cancelled` |

Changing the global rate does not change this rate.

## Delivery

One row per vendor, customer, date, and shift. Manual entries are updated in place for the same customer/date/shift.

| Field | Type | Notes |
|---|---|---|
| vendorId, customerId, subscriptionId, milkTypeId | ObjectId | subscriptionId is optional for one-time entries |
| customerName, area, address, milkTypeName | string | snapshots |
| date | string | `YYYY-MM-DD` in Asia/Kolkata for "today" |
| shift | string | `morning` or `evening` |
| expectedQuantity | number | entered manually |
| deliveredQuantity | number | entered by the vendor |
| ratePerLitre | number | rate saved on entry |
| totalAmount | number | delivered quantity × rate |
| status | string | `pending`, `completed`, `skipped` |
| remarks | string | |
| vendorLocation, customerLocation | GeoJSON Point | |
| gpsDistanceMeters | number | Haversine |
| gpsStatus | string | `VERIFIED`, `OUTSIDE_RADIUS`, `UNAVAILABLE` |
| gpsAccuracy | number | metres, from the phone |
| deliveredAt | date | confirmation time |
| clientRequestId | string | unique per vendor when present, for offline retries |

## Invoice

Stores only the manual monthly adjustment. Bill totals are calculated from deliveries.

| Field | Type | Notes |
|---|---|---|
| vendorId, customerId | ObjectId | |
| year, month | number | unique together with vendor and customer |
| adjustmentAmount | number | may be negative |
| adjustmentReason | string | required when saving |

Outstanding through a month is completed delivery amounts and extras up to that month, plus adjustments, less payments.

## ExtraEntry and Payment

`ExtraEntry` stores a dated customer charge with a short title and amount. `Payment` stores a dated customer payment, amount, and optional method/note.

## VendorSettings

| Field | Type | Notes |
|---|---|---|
| vendorId | ObjectId | unique |
| gpsRadiusMeters | number | default 100, range 20–1000 |
