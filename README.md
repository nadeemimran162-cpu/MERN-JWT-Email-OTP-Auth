# MERN Full-Stack JWT & Email OTP Authentication

A simple full-stack authentication project built with **MongoDB, Express.js, React.js (Vite), and Node.js** featuring email OTP verification, password reset via OTP, and JWT-protected routes.

## Features

* **User Signup & Email OTP:** Registers users and sends a 6-digit OTP via Nodemailer (valid for 1 minute) with resend support.
* **Login & JWT Auth:** Authenticates verified users with Bcrypt password hashing and issues a JSON Web Token stored in `localStorage`.
* **Forgot & Reset Password:** Sends a 6-digit reset OTP to verified emails and updates the hashed password.
* **Protected & Public Routes:** Restricts `/home` to authenticated users and redirects logged-in users away from auth pages.

## Tech Stack

* **Frontend:** React.js (Vite), React Router DOM, Axios, HTML5, CSS3
* **Backend:** Node.js, Express.js, Mongoose, JWT, Bcrypt, Nodemailer, CORS, dotenv
* **Database:** MongoDB

## Folder Structure

* **backend/** — Express server (`index.js`), MongoDB schema, Nodemailer OTP logic, and JWT middleware.
* **nadeem/** — React + Vite frontend (`index.html`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `src/App.css`, `src/Signup.jsx`, `src/OTP.jsx`, `src/Login.jsx`, `src/ForgotPassword.jsx`, `src/ResetPassword.jsx`, `src/Home.jsx`, `src/components/ProtectedRoute.jsx`, `src/components/PublicRoute.jsx`, and `src/services/api.js`).

## Setup & Run Locally

### 1. Backend Setup

cd backend
npm install

Create a `.env` file inside `backend/`:

PORT=8000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password

Start the backend server:

cd backend
npm start

### 2. Frontend Setup

Open a second terminal:

cd nadeem
npm install
npm run dev

Frontend runs on `http://localhost:5173` and connects to `http://localhost:8000`.