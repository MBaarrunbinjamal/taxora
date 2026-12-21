# TAXORA Backend

Node.js, Express and MongoDB demo API.

## Setup

1. Keep your existing `.env` file locally. If setting up a fresh copy, copy `.env.example` to `.env` and fill in the values.
2. Run `npm install`.
3. Run `npm run dev` for development or `npm start` for normal startup.
4. Check `GET http://localhost:5000/api/health`.

## Environment

- `PORT`: API port
- `MONGO_URL`: MongoDB connection string
- `DB_NAME`: database name
- `SECRET_KEY`: JWT signing secret
- `FRONTEND_URL`: frontend origin used in verification and password reset links
- `EMAIL_USER`: Gmail sender address
- `EMAIL_PASS`: Gmail app password

## Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/verify-email?token=...`
- `POST /api/auth/resend-verification`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Registration body: `username`, `email`, `password`, `confirmPassword`.

Login body: `identifier` and `password`. `identifier` accepts username or email.

## User API

All user routes require `Authorization: Bearer <token>`.

- `GET|POST /api/income`
- `GET|PUT|PATCH|DELETE /api/income/:id`
- `GET|POST /api/expenses`
- `GET|PUT|PATCH|DELETE /api/expenses/:id`
- `GET|POST /api/withholding`
- `GET|PUT|PATCH|DELETE /api/withholding/:id`
- `GET|POST /api/notifications`
- `GET|PUT|PATCH|DELETE /api/notifications/:id`
- `GET|POST /api/support-tickets`
- `GET|PUT|PATCH|DELETE /api/support-tickets/:id`
- `GET|POST /api/calculations`
- `GET|PUT|PATCH|DELETE /api/calculations/:id`
- `GET /api/dashboard`
- `POST /api/tax/calculate-demo`
- `GET /api/reports/summary`
- `GET /api/reports/export.csv`
- `POST /api/tax-preparation/pack`

Documents:
- `GET /api/documents`
- `POST /api/documents/upload` with multipart field `file`
- `GET /api/documents/:id/download`
- `DELETE /api/documents/:id`

## Admin API

Requires a JWT belonging to a user whose role is `admin` or `super_admin`.

- `GET /api/admin/overview`
- `GET /api/admin/analytics`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status`
- `PATCH /api/admin/users/:id/role`
- `GET /api/admin/audit-logs`
- `GET /api/admin/support-tickets`
- `PATCH /api/admin/support-tickets/:id/status`
- CRUD `/api/admin/announcements`
- CRUD `/api/admin/tax-rules`
- CRUD `/api/admin/content`
- CRUD `/api/admin/roles`
- CRUD `/api/admin/settings`

## Tests

Run `npm test`. The existing authentication test suite is retained. It uses an in-memory MongoDB instance and mocks email delivery.

## Demo limitations

Tax calculation returns a clearly labelled demo result and does not apply official Pakistani tax rules. Tax preparation creates a local preparation summary and does not submit anything to FBR. Uploaded files are stored in the local `uploads` directory.
