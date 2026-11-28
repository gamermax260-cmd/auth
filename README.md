# Enterprise-Grade Secure Full-Stack Authentication System

A complete, production-ready full-stack authentication system built with **React (Vite)** on the frontend and **Node.js (Express) + MongoDB (Mongoose)** on the backend. Engineered with strict defense-in-depth principles: zero persistent access tokens in browser storage, cryptographically secure OTP registration, HttpOnly refresh token rotation, concurrent silent refresh request queueing, and multi-device session management.

---

## 📑 Table of Contents
1. [Core Features](#-core-features)
2. [Security Architecture](#-security-architecture)
3. [Token & Session Flow](#-token--session-flow)
4. [Project Structure](#-project-structure)
5. [API Specification](#-api-specification)
6. [Quick Start & Setup](#-quick-start--setup)
7. [Environment Variables](#-environment-variables)
8. [Frontend State & Interceptors](#-frontend-state--interceptors)

---

## 🚀 Core Features

- **OTP-Based Registration Flow**: Users enter Name, Email, and Password; accounts are activated only after verifying a cryptographically generated 6-digit OTP delivered via email.
- **In-Memory JWT Access Tokens**: Access tokens reside strictly in React runtime memory (`AuthContext`), eliminating XSS token theft via `localStorage` or `sessionStorage`.
- **HttpOnly Refresh Token Cookies**: Refresh tokens are stored in secure, `HttpOnly`, `SameSite: Lax/Strict` cookies unreachable by client-side scripts.
- **Refresh Token Rotation & Reuse Detection**: Every token refresh issues a new Access and Refresh token pair. Replaying an old token immediately revokes all sessions for that account.
- **Multi-Device Session Tracking**: Each login creates an explicit MongoDB session storing device metadata, IP address, OS, browser, and expiry. Users can view active sessions and perform remote global logout ("Logout from all devices").
- **Password Reset via OTP**: Secure password recovery verifying a single-use OTP before allowing password modification.
- **Rate Limiting & Anti-Brute Force**: Express rate limiters protect registration, login, OTP generation, and reset endpoints from dictionary and DDoS attacks.
- **Atomic Cleanup via TTL Indexes**: MongoDB TTL indexes automatically garbage-collect expired OTPs and expired user sessions without cron jobs.

---

## 🛡️ Security Architecture

| Mechanism | Implementation Detail | Protection Against |
| :--- | :--- | :--- |
| **Password Hashing** | Salted `bcryptjs` with salt rounds = 10; passwords excluded from Mongoose queries by default (`select: false`). | Credential exposure in data breaches. |
| **Token Storage** | Access token in React memory; Refresh token in `HttpOnly` cookie with `Path=/api/auth`. | XSS credential harvesting & cross-path leakage. |
| **OTP Security** | Stored as SHA-256 hashes (`crypto`), 10-min TTL, 5-attempt limit, 60s resend cooldown. | OTP brute force, replay attacks, plaintext leakage. |
| **Session Invalidation** | SHA-256 hash stored in DB; single logout deletes individual session; "logout all" wipes all sessions for user. | Stale sessions, rogue stolen devices. |
| **Silent Refresh Queue** | Axios interceptor mutex lock + Promise subscriber queue for simultaneous 401s. | Race conditions during page reload token renewal. |

---

## 🔄 Token & Session Flow

```
[ User Action ]
      │
      ▼
1. Login/Verify POST ──► Express verifies credentials ──► Generates:
                                                          ├─ Access Token (JWT 15m)
                                                          └─ Refresh Token (JWT 7d)
                                                                    │
      ┌─────────────────────────────────────────────────────────────┴─────────────────┐
      ▼                                                                               ▼
Returned in JSON body                                                   Set in Set-Cookie Header
      │                                                                               │
Frontend holds in React Memory                                          Browser stores as HttpOnly Cookie
(Authorization: Bearer <token>)                                         (Cookie: refreshToken=...)
      │                                                                               │
      ▼                                                                               ▼
Used for Protected APIs                                                 Used solely for /api/auth/refresh-token
```

---

## 📁 Project Structure

```
auth/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/           # DB connection, SMTP config, and env constants
│       ├── controllers/      # auth.controller.js (HTTP parsing and responses)
│       ├── middlewares/      # JWT verifier, error handler, rate limiters
│       ├── models/           # user.model.js, session.model.js, otp.model.js
│       ├── routes/           # Express auth route declarations
│       ├── services/         # auth, email, otp, session, and token services
│       ├── utils/            # ApiError, ApiResponse, and SHA-256 hash helpers
│       ├── validators/       # express-validator schemas
│       ├── app.js            # Express app with helmet, cors, and cookie-parser
│       └── server.js         # HTTP server bootstrap and graceful shutdown
│
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/              # axios.js (interceptor queue) and auth.api.js
        ├── components/
        │   ├── common/       # Alert, Button, Input, Loader
        │   ├── layout/       # AuthLayout, Navbar
        │   └── routes/       # ProtectedRoute, PublicRoute
        ├── context/          # AuthContext.jsx (centralized state & silent refresh)
        ├── hooks/            # useAuth, useCountdown
        ├── pages/            # Register, VerifyOtp, Login, ForgotPassword, ResetPassword, Dashboard
        ├── App.jsx           # Client routes hierarchy
        └── main.jsx          # Root React entry point
```

---

## 📡 API Specification

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Submits registration data & dispatches OTP |
| `POST` | `/api/auth/verify-email` | Public | Verifies OTP, activates account & issues initial tokens |
| `POST` | `/api/auth/resend-otp` | Public | Resends OTP with cooldown enforcement |
| `POST` | `/api/auth/login` | Public | Validates credentials & creates authenticated session |
| `POST` | `/api/auth/refresh-token` | Cookie | Rotates refresh token & returns new access token |
| `POST` | `/api/auth/logout` | Cookie | Invalidates current device session & clears cookie |
| `POST` | `/api/auth/logout-all` | Bearer | Invalidates all active sessions across all devices |
| `GET` | `/api/auth/get-me` | Bearer | Returns currently authenticated user profile |
| `GET` | `/api/auth/sessions` | Bearer | Returns list of active sessions with device metadata |
| `POST` | `/api/auth/forgot-password` | Public | Sends password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Validates OTP and updates account password |

---

## ⚡ Quick Start & Setup

### Prerequisites
- Node.js (v18+)
- MongoDB (Running locally on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
Backend will start on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend will start on `http://localhost:5173`.

---

## 🔑 Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/secure_auth_db
CLIENT_URL=http://localhost:5173

ACCESS_TOKEN_SECRET=your_super_secret_access_token_min_32_characters
REFRESH_TOKEN_SECRET=your_super_secret_refresh_token_min_32_characters
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM="Secure Auth" <no-reply@secureauth.com>

OTP_EXPIRY_MINUTES=10
OTP_RESEND_COOLDOWN_SECONDS=60
MAX_OTP_ATTEMPTS=5
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```
