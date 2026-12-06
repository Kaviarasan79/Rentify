# Rentify

Rentify is a peer-to-peer rental marketplace for household items. Users can list tools, electronics, appliances, furniture, and more so others can rent them for short periods instead of buying new gear.

## What is included

- React + Tailwind frontend
- Express + MongoDB backend
- JWT authentication
- Item listings with image uploads
- Search, filters, and nearby item discovery
- Indian state and city autocomplete with manual entry for smaller localities
- Booking flow with availability checks
- Socket.IO chat between renter and owner
- Reviews and ratings
- Favorites / wishlist
- Notifications
- Admin dashboard
- Razorpay payment flow for Indian payment methods

## Folder structure

```text
rentify/
  client/        React app
  server/        Express API and socket server
  scripts/       Monorepo helper scripts
  docs/          Schema and API notes
```

Location suggestions use the `@vishivish18/india-states-cities` dataset, derived from
the [countries-states-cities database](https://github.com/dr5hn/countries-states-cities-database)
by Darshan Gada and contributors under ODbL-1.0. The selector includes states and union
territories, suggests cities and towns, and permits manual entry for places outside the dataset.

## Deploy

The frontend is hosted on Netlify and the Express/Socket.IO API on Render. MongoDB
must be hosted separately, for example with MongoDB Atlas.

### Backend (Render)

1. Create a MongoDB Atlas database and database user. Configure Atlas network access
   for the Render service.
2. In Render, create a Blueprint from this repository and use `render.yaml`. Set
   `MONGODB_URI` to the Atlas connection string and set `CLIENT_URL` to the Netlify
   site origin (for example, `https://your-site.netlify.app`). Render generates
   `JWT_SECRET` for the service.
3. Confirm the service is healthy at `/api/health`.

The free Render service uses an ephemeral filesystem. Uploaded listing images are
stored under `server/uploads`, so they may be lost when the service restarts or
redeploys. Use persistent storage or move uploads to a cloud object-storage provider
before relying on production uploads.

### Frontend (Netlify Git deployment)

In Netlify, import the `Kaviarasan79/Rentify` GitHub repository and select the
`main` branch, or link the repository to an existing site. Netlify reads the build
command and publish directory from `netlify.toml`.

After the Render API is available, add these values under the Netlify site's
environment variables, then trigger a new deploy:

```text
VITE_API_URL=https://your-api.onrender.com/api
VITE_SOCKET_URL=https://your-api.onrender.com
```

Set Render's `CLIENT_URL` to the Netlify site origin. Add Razorpay and Delhivery
credentials to Render only when ready to enable those integrations; never put
server secrets in Netlify or the frontend. Without the Render API, the frontend
can load but listings and other data-backed features will not work.

## Run locally

1. Install dependencies at the repo root:

   ```bash
   npm install
   ```

2. Create environment files:

   - `server/.env`
   - `client/.env`

3. Start MongoDB, then seed demo data:

   ```bash
   npm run seed
   ```

4. Start both apps in development:

   ```bash
   npm run dev
   ```

   If you prefer separate terminals, use:

   ```bash
   npm run dev:server
   npm run dev:client
   ```

## Environment variables

### `server/.env`

```bash
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/rentify
JWT_SECRET=super-secret-key
CLIENT_URL=http://localhost:5173
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
PLATFORM_FEE_PERCENT=8
AUTO_APPROVE_LISTINGS=false
DELHIVERY_TOKEN=
DELHIVERY_API_BASE_URL=https://track.delhivery.com
DELHIVERY_WAREHOUSE_NAME=Rentify
```

Razorpay supports Indian payment methods including UPI. Add test or live API keys from your
Razorpay Dashboard to enable checkout. Local development uses a mock payment flow when no
Razorpay keys are configured. Payment gateways may have no setup fee but typically charge
transaction fees; check Razorpay's current pricing before going live.

### `client/.env`

```bash
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

## API routes

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Users

- `GET /api/users/:id`
- `PATCH /api/users/me`
- `GET /api/users/me/favorites`

### Items

- `GET /api/items`
- `GET /api/items/featured`
- `GET /api/items/recommendations`
- `GET /api/items/:id`
- `GET /api/items/:id/bookings`
- `GET /api/items/:id/reviews`
- `POST /api/items`
- `PATCH /api/items/:id`
- `DELETE /api/items/:id`
- `PATCH /api/items/:id/favorite`
- `DELETE /api/items/:id/favorite`

### Bookings

- `POST /api/bookings`
- `GET /api/bookings/me`
- `GET /api/bookings/owner`
- `GET /api/bookings/:id`
- `PATCH /api/bookings/:id/status`
- `POST /api/bookings/:id/cancel`

### Chat

- `GET /api/chat/threads`
- `GET /api/chat/threads/:bookingId/messages`
- `POST /api/chat/threads/:bookingId/messages`

### Payments

- `POST /api/payments/create-intent`
- `POST /api/payments/confirm`

### Reviews

- `POST /api/reviews`
- `GET /api/reviews/item/:itemId`
- `GET /api/reviews/user/:userId`

### Notifications

- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`

### Dashboard

- `GET /api/dashboard/me`

### Admin

- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /api/admin/listings`
- `PATCH /api/admin/listings/:id/approval`
- `GET /api/admin/transactions`

## Sample database schema

See [`docs/database-schema.md`](docs/database-schema.md) for a field-by-field schema summary.

## Demo accounts

The seed script creates sample users and items so the app has content immediately after setup. See `server/src/scripts/seed.js` for the exact values.
