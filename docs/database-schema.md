# Rentify database schema

This project uses MongoDB with Mongoose models.

## `users`

- `name` - string, required
- `email` - string, required, unique
- `passwordHash` - string, required
- `role` - `user | admin`
- `bio` - string
- `avatar` - string
- `location.city` - string
- `location.state` - string
- `location.country` - string
- `location.address` - string
- `location.lat` - number
- `location.lng` - number
- `contact.phone` - string
- `contact.whatsapp` - string
- `walletBalance` - number
- `ratingAverage` - number
- `ratingCount` - number

## `items`

- `owner` - ObjectId -> `users`
- `title` - string
- `description` - string
- `category` - string
- `pricePerDay` - number
- `deposit` - number
- `condition` - string
- `status` - `draft | pending | approved | rejected | archived`
- `images[]` - URL + public file id
- `location.*` - same shape as user location
- `availability.startDate` - date
- `availability.endDate` - date
- `blockedDates[]` - date ranges
- `tags[]` - string array
- `ratingAverage` - number
- `ratingCount` - number
- `isFeatured` - boolean
- `viewCount` - number

## `bookings`

- `item` - ObjectId -> `items`
- `owner` - ObjectId -> `users`
- `renter` - ObjectId -> `users`
- `startDate` - date
- `endDate` - date
- `days` - number
- `subtotal` - number
- `platformFee` - number
- `ownerPayout` - number
- `total` - number
- `status` - `pending | confirmed | active | completed | cancelled | rejected`
- `paymentStatus` - `unpaid | pending | paid | refunded`
- `notes` - string

## `messages`

- `booking` - ObjectId -> `bookings`
- `item` - ObjectId -> `items`
- `sender` - ObjectId -> `users`
- `recipient` - ObjectId -> `users`
- `body` - string
- `attachments[]` - string array

## `reviews`

- `booking` - ObjectId -> `bookings`
- `item` - ObjectId -> `items`
- `reviewer` - ObjectId -> `users`
- `reviewedUser` - ObjectId -> `users`
- `reviewType` - `item | owner`
- `rating` - number
- `comment` - string

## `favorites`

- `user` - ObjectId -> `users`
- `item` - ObjectId -> `items`

## `notifications`

- `user` - ObjectId -> `users`
- `type` - string
- `title` - string
- `body` - string
- `link` - string
- `read` - boolean

## `transactions`

- `booking` - ObjectId -> `bookings`
- `payer` - ObjectId -> `users`
- `payee` - ObjectId -> `users`
- `amount` - number
- `platformFee` - number
- `ownerPayout` - number
- `provider` - `stripe | mock`
- `status` - `initiated | succeeded | failed | refunded`
