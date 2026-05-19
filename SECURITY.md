# Security Architecture & Implementation Details

This document outlines the various security aspects, best practices, and options implemented in the Hospital Management project to ensure data privacy, system integrity, and protection against common vulnerabilities.

## 1. Network & HTTP Security

### 1.1. HTTP Headers (Helmet)
We use the `helmet` package to automatically set secure HTTP headers. This helps protect the application from well-known web vulnerabilities by setting headers such as:
- `Content-Security-Policy` (mitigates XSS)
- `Strict-Transport-Security` (enforces secure connections)
- `X-Content-Type-Options: nosniff` (prevents MIME-type sniffing)
- `X-Frame-Options: SAMEORIGIN` (prevents clickjacking)

### 1.2. Cross-Origin Resource Sharing (CORS)
CORS is strictly configured to only allow requests from trusted origins (e.g., our specific frontend URL `http://localhost:5173`).
- `credentials: true` is enabled to securely transmit session cookies.
- Allowed methods are explicitly defined (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`).

### 1.3. Rate Limiting
To protect against brute-force attacks and Distributed Denial of Service (DDoS), we implemented `express-rate-limit`.
- A global limiter restricts requests to **100 requests per 15 minutes** per IP address.
- Specific endpoints (like authentication/login) can easily be wrapped with stricter limits if necessary.

---

## 2. Authentication & Session Management

### 2.1. JWT-Based Authentication
The system uses stateless JSON Web Tokens (JWT) for authentication, structured with a dual-token mechanism:
- **Access Token**: Short-lived token passed in API responses and used for accessing protected resources via the `Authorization: Bearer <token>` header.
- **Refresh Token**: Long-lived token stored securely in an **HTTP-Only, SameSite strict cookie**. This prevents JavaScript access to the refresh token, effectively neutralizing Cross-Site Scripting (XSS) attacks aimed at session hijacking.

### 2.2. Password Hashing
All user passwords are encrypted using `bcryptjs` before being stored in the database. A strong salt round is used to ensure resistance against dictionary and rainbow table attacks.

### 2.3. Account Validation Flow
By default, newly registered users (via the Signup page) have their `isActive` flag set to `false`. They cannot log into the system until an Administrator explicitly reviews and approves their account, preventing unauthorized personnel from accessing patient data.

---

## 3. Authorization & Role-Based Access Control (RBAC)

The system enforces strict RBAC at both the API level and the UI level.

### 3.1. Backend Role Guards
A dedicated `roleGuard` middleware inspects the authenticated user's role and denies access with a `403 Forbidden` response if they lack the required permissions.
- **ADMIN**: System configurations, user approvals, and audit log reviews.
- **MEDECIN (Senior/Junior)**: Full access to medical records, consultations, and prescriptions.
- **SECRETAIRE**: Access strictly limited to patient registration and appointment scheduling.
- **INFIRMIER**: Access to specific patient care modules and follow-ups.

### 3.2. Frontend Protected Routes
The React frontend utilizes an `AuthContext` and custom hooks (`usePermissions`) to dynamically hide or disable UI elements (e.g., buttons, navigation links) that the user does not have access to. 

---

## 4. Data Validation & Sanitization

### 4.1. Strict Payload Validation (Zod)
All incoming request payloads are strictly validated against strongly-typed schemas using the `zod` library. 
- This ensures that unexpected, missing, or malformed fields are rejected with a `400 Bad Request` before reaching the database logic.
- Strongly typed validations prevent common injection attacks (like NoSQL injections).

### 4.2. File Upload Security
File uploads (e.g., X-rays, medical documents) are managed via `multer`. The configuration is set up to enforce file size limits and restrict accepted MIME types (e.g., only allowing PDFs and specific image formats) to prevent malicious executable uploads.

---

## 5. Audit, Logging & Monitoring

### 5.1. Structured Application Logging
We use `winston` for robust, structured logging. Error logs capture detailed stack traces and are separated from standard request logs, making it easier to monitor anomalies without exposing sensitive information to standard output.

### 5.2. System Audit Logs
A dedicated `AuditLog` MongoDB collection is implemented to track critical user actions across the system. This provides a clear paper trail for compliance.
- Records `userId`, `action` (e.g., CREATE, UPDATE, DELETE), `resource`, and the `timestamp`.
- Captures login/logout events.
- Highly sensitive changes to medical records or system configurations are permanently logged and viewable by Administrators.

---

## 6. Environment & Infrastructure

- **Environment Variables**: All sensitive configuration options (Database URIs, JWT Secrets, CORS origins) are loaded securely via `.env` files and are never hardcoded into the repository.
- **Production Flags**: Features like cookie `secure` flags are dynamically applied depending on whether `NODE_ENV` is set to `production` or `development`.
