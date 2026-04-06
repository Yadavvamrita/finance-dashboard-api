# Finance Dashboard API

This is a backend project built using Node.js, Express, and MongoDB.
It allows users to manage financial records, track income and expenses, and view dashboard analytics.

I built this project to understand authentication, role-based access, and how real-world APIs work.
---



 Features----------------------------------
User Authentication (JWT based login/register)
Role-based access (Admin, Analyst, Viewer)
Add, update, delete financial records
Dashboard APIs (income, expenses, summary)
Pagination, filtering, and search
Secure password handling using bcrypt

## Tech Stack

| Concern        | Choice                        | Reason                                                |
|----------------|-------------------------------|-------------------------------------------------------|
| Runtime        | Node.js + Express             | Lightweight, fast to prototype, vast ecosystem        |
| Database       | MongoDB via Mongoose          | Flexible schema, powerful aggregation pipeline        |
| Auth           | JWT (jsonwebtoken + bcryptjs) | Stateless, simple to test, production-realistic       |
| Validation     | express-validator             | Declarative, co-located with routes                   |
| Testing        | Jest + Supertest + MongoMemoryServer | No external DB needed for tests               |

---

## Project Structure

```
finance-dashboard/
├── src/
│   ├── app.js                    # Express app (no side effects, testable)
│   ├── server.js                 # Connects MongoDB then starts HTTP server
│   ├── models/
│   │   ├── database.js           # Mongoose connect / disconnect helpers
│   │   ├── User.js               # User schema (bcrypt hook, toJSON strip)
│   │   └── FinancialRecord.js    # Record schema with soft-delete + indexes
│   ├── middleware/
│   │   ├── auth.js               # JWT authentication + role authorization
│   │   └── errorHandler.js       # Validation runner + global error handler
│   ├── services/
│   │   ├── authService.js        # Register / login logic
│   │   ├── userService.js        # User CRUD
│   │   ├── recordService.js      # Financial records CRUD + filtering
│   │   └── dashboardService.js   # MongoDB aggregation pipeline analytics
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── records.js
│   │   └── dashboard.js
│   └── utils/
│       └── seed.js               # Dev seed script
├── tests/
│   ├── helpers.js                # MongoMemoryServer setup + shared utils
│   ├── auth.test.js
│   ├── records.test.js
│   └── dashboard-users.test.js
├── .env.example
└── package.json
```

---


## Quick Start

1. Install dependencies

npm install

2. Create .env file

PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

3. Seed database

npm run seed

4. Start server

npm start

Server will run on:
http://localhost:3000



### Seeded accounts

| Role     | Email                 | Password     |
|----------|-----------------------|--------------|
| Admin    | admin@example.com     | password123  |
| Analyst  | analyst@example.com   | password123  |
| Viewer   | viewer@example.com    | password123  |

---



## API Reference

All protected routes require a JWT token in the Authorization header:

Authorization: Bearer <your_token_here>



📌 API Endpoints
Auth
POST /api/auth/register → Register user
POST /api/auth/login → Login user

### Auth

| Method | Endpoint             | Auth | Description              |
|--------|----------------------|------|--------------------------|
| POST   | `/api/auth/register` | No   | Register a new user      |
| POST   | `/api/auth/login`    | No   | Login and receive token  |
| GET    | `/api/auth/me`       | Yes  | Get current user info    |

**Register**
```json
POST /api/auth/register
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "password123",
  "role": "viewer"
}
```

**Login**
```json
POST /api/auth/login
{
  "email": "alice@example.com",
  "password": "password123"
}
```
Response includes `token` and `user` object (password never returned).

---



### Dashboard

All endpoints accessible to all authenticated roles.

| Method | Endpoint                        | Description                         |
|--------|---------------------------------|-------------------------------------|
| GET    | `/api/dashboard/summary`        | Total income, expenses, net balance |
| GET    | `/api/dashboard/categories`     | Breakdown by category               |
| GET    | `/api/dashboard/trends/monthly` | Monthly income vs expenses          |
| GET    | `/api/dashboard/trends/weekly`  | Weekly trends                       |
| GET    | `/api/dashboard/recent`         | Recent transactions                 |
| GET    | `/api/dashboard/top-categories` | Top categories by total             |

**Example responses**

```
GET /api/dashboard/summary
→ { total_income, total_expenses, net_balance, total_records }

GET /api/dashboard/categories?type=expense
→ [{ category, type, count, total, average, min_amount, max_amount }]

GET /api/dashboard/trends/monthly?year=2024
→ [{ month, income, expenses, net, count }]

GET /api/dashboard/recent?limit=5
→ [{ _id, amount, type, category, date, notes, createdBy: { name, email }, createdAt }]

GET /api/dashboard/top-categories?limit=5&type=expense
→ [{ category, total, count }]
```

---

### User Management (Admin only)

| Method | Endpoint         | Description               |
|--------|------------------|---------------------------|
| GET    | `/api/users`     | List all users            |
| GET    | `/api/users/:id` | Get a user by ID          |
| POST   | `/api/users`     | Create a user             |
| PATCH  | `/api/users/:id` | Update name, role, status |
| DELETE | `/api/users/:id` | Hard delete a user        |


### Records
GET /api/records → Get all records
POST /api/records → Add record
PATCH /api/records/ → Update record
DELETE /api/records/ → Delete record


### Screenshots

Dashboard Summary
![alt text](../screenshots/dashboardsummary.png)

Records API
![alt text](../screenshots/record.png)


### 📊 Sample Output

{
"total_income": 177620.03,
"total_expenses": 77484.55,
"net_balance": 100135.48,
"total_records": 120
}



### Notes
MongoDB Atlas is used for database
Seed script adds sample data
APIs tested using Postman
💡 What I Learned
How authentication works using JWT
How to design REST APIs
Role-based authorization
Working with MongoDB and aggregation
🙌 Conclusion

This project helped me understand backend development in a practical way.