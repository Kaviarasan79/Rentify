# 🏠 Rentify – Smart Rental Marketplace

Rentify is a web-based rental marketplace that allows users to rent out their unused products and earn money, while others can rent products at affordable prices. It provides a simple platform for listing, browsing, booking, and managing rental products.

## 🚀 Features

- **User Authentication:** Secure user registration and login.
- **Product Listing:** Users can add and manage products for rent.
- **Browse Products:** Explore products with category-based filtering.
- **Booking Management:** Book products and track rental status.
- **Real-Time Chat:** Communicate directly between renters and owners.
- **Notifications:** Receive updates about bookings and activities.
- **Reviews & Ratings:** Share feedback and rate rental experiences.
- **Favorites:** Save products for future reference.
- **Admin Dashboard:** Manage users, products, and bookings.

## 🛠️ Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB

**Other Technologies**
- Socket.IO
- JWT Authentication
- REST API

## 📂 Project Structure

```text
Rentify/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   └── pages/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   └── package.json
│
├── docs/
├── scripts/
├── package.json
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Kaviarasan79/Rentify.git
```

### 2. Navigate to the Project

```bash
cd Rentify
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create the required `.env` files for the backend and configure:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Add other environment variables required by the application.

### 5. Run the Application

```bash
npm run dev
```

Refer to the project scripts and configuration for the exact development commands.

## 🎯 Project Objective

The main objective of Rentify is to make product renting easier and more accessible by connecting product owners with people who need products temporarily. It helps users make better use of unused products through a convenient online platform.

## 🔮 Future Enhancements

- AI-based product recommendations.
- Smart rental price prediction.
- Advanced search and filtering.
- Improved payment integration.
- Location-based product discovery.

## 👨‍💻 Developed By

**Kaviarasan**

B.Tech / B.E. Information Technology

## 📄 License

This project is developed for educational and academic purposes.
