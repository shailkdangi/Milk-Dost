# Milk Dost

Vendor app for local door-to-door milk delivery. The Android app is Expo (JavaScript). The API is Node.js, Express, and MongoDB.

Each vendor only sees records tied to the `vendorId` in their login token.

## Environment variables

Backend (`backend/.env`, copy from `backend/.env.example`):

```
MONGODB_URI=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
NODE_ENV=
CORS_ORIGIN=
PORT=5000
JWT_EXPIRES_IN=7d
ADMIN_TOKEN=replace-with-a-long-random-secret
```

Use a MongoDB Atlas connection string. Do not commit real secrets.

Mobile (`mobile/.env`, copy from `mobile/.env.example`):

```
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api
```

`10.0.2.2` is the Android emulator address for a backend on the same computer. On a physical phone, use the computer's LAN address, for example `http://192.168.1.20:5000/api`. Production should use the Vercel HTTPS URL.

## Run the backend

```bash
cd backend
npm install
npm run dev
```

Health check: `http://localhost:5000/api/health`

`npm start` runs the same server without file watch. Vercel does not use this process. It imports `src/app.js`, which exports the Express app and does not call `listen`.

## Run the mobile app

```bash
cd mobile
npm install
npx expo start
```

Then press `a` for Android, or scan the QR code with Expo Go.

Location uses `expo-location` (foreground only). That is the Expo module for GPS and the location permission prompt, and it works in Expo Go. Background tracking is not used. GPS watching stops when the Delivery tab is left.

## Android build

```bash
cd mobile
npx eas-cli build -p android --profile preview
```

Set `EXPO_PUBLIC_API_URL` to the deployed API before building.

## Deploy the API on Vercel

1. Create a Vercel project with the root directory set to `backend`.
2. Add the environment variables from `.env.example`.
3. Deploy. Vercel detects the Express app exported from `src/app.js`.
4. Open `https://YOUR-DOMAIN/api/health`. `database` should be `connected`.

Atlas must allow connections from Vercel (Network Access `0.0.0.0/0` is the usual serverless setting).

## Admin portal

Set a long random `ADMIN_TOKEN` on the backend deployment. Open `https://YOUR-DOMAIN/admin` and enter that token to manage vendor plans and enable or disable app access. Keep the token private. Disabled vendors cannot log in or use existing sessions; expired plans are disabled on their next request.

## What this version includes

- Vendor register, login, profile, logout
- Customers, with phone GPS saved as GeoJSON
- Milk types and rate history per vendor
- One-time delivery entries with customer, milk type, quantity, rate, date, and shift
- Manual delivery confirmation, with a distance check
- Monthly bills from completed deliveries, plus a manual adjustment with a reason
- In-app month tables
- WhatsApp and SMS open on the phone with the month-end bill text
- Offline delivery cache and sync

There is no payment collection, PDF export, Excel export, or map service.
