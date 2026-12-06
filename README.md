# Employee Service Portal

An enterprise internal service request and employee management web application built with **Java 21**, **Spring Boot 4**, **Spring Security (JWT)**, **MongoDB**, **React 19**, and **Tailwind CSS**.

---

## 1. Project Overview & Problem Statement

Organizations frequently handle internal IT, HR, and facility requests through scattered emails or chat messages, making it hard for employees to track progress and for administrators to audit approvals.

The **Employee Service Portal** solves this with a centralized, role-based portal:
- **Employees** submit structured service requests, track request status progression (`Pending` → `In Progress` → `Approved` / `Rejected`), filter their history, cancel pending requests, and view administrator review remarks.
- **Administrators** monitor organization-wide metrics, filter and search all incoming requests, transition request statuses with remarks and audit metadata, manage the employee directory, and provision employee login accounts.

---

## 2. Key Features

### Employee Features
- **Stateless JWT Login:** Persistent authenticated sessions across page reloads with automatic expiry handling.
- **Employee Dashboard:** Welcome header, live summary counters (`Total`, `Pending`, `In Progress`, `Approved`, `Rejected`) derived from backend request data, and the 5 most recent requests.
- **My Requests:** Filterable list (`All`, `Pending`, `In Progress`, `Approved`, `Rejected`) with responsive desktop tables and mobile cards.
- **Create Service Request:** Validated submission form (`title`, `category`, `description`) with duplicate-submit protection and server-side error mapping.
- **Request Details & Cancellation:** Read-only detail view with a 3-step visual status progression, admin remarks, reviewer/timestamp metadata, and confirmation-guarded cancellation for `PENDING` requests.

### Administrator Features
- **Admin Dashboard:** Organization-wide statistics (`Total`, `Pending`, `In Progress`, `Approved`, `Rejected`, plus category breakdown) and recent request activity.
- **Request Management:** Search by title or requester email, filter by status and category, inspect full request details, add optional admin remarks, and transition statuses (`IN_PROGRESS`, `APPROVED`, `REJECTED`) with confirmation dialogs and finality guards.
- **Employee Management:** Two clearly separated workflows matching the backend collections:
  - **Employee Directory Records (`employees` collection):** View, search, filter by department, add, edit, and delete employee profiles.
  - **Employee Login Accounts (`users` collection):** Provision `EMPLOYEE` authentication credentials independently of directory records.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4.1.1, Spring Web MVC, Spring Security, Jakarta Bean Validation |
| **Authentication** | Stateless JWT (`jjwt` 0.12.6), BCrypt Password Hashing |
| **Database** | MongoDB (`spring-boot-starter-data-mongodb`) |
| **Frontend** | React 19.3.1, Vite 8.4.1, React Router 7.18.7, Tailwind CSS 4.3.5, Axios 1.22.0, Lucide React 1.88.0 |
| **Testing & Quality** | JUnit 5, Mockito, Spring MockMvc, ESLint 10 |

---

## 4. System Architecture

```mermaid
flowchart LR
    Browser["React SPA (Vite :5173)"] -->|"HTTP / JSON + Bearer JWT"| Security["Spring Security Filter Chain"]
    Security -->|"CORS + Stateless JWT Validation"| JwtFilter["JwtAuthenticationFilter"]
    JwtFilter -->|"Role Check (ADMIN / EMPLOYEE)"| Controllers["REST Controllers (/api/auth, /api/requests, /api/employees)"]
    Controllers --> Services["Service Layer + Validation & Exception Advice"]
    Services --> Repos["Spring Data MongoDB Repositories"]
    Repos --> Mongo[("MongoDB :27017")]
```

---

## 5. Authentication & Role-Based Authorization

1. **Login (`POST /api/auth/login`):** `AuthController` normalizes the email (`trim().toLowerCase()`), verifies the BCrypt password hash against `users`, and issues an HMAC-SHA256 signed JWT containing `sub` (email), `role` (`ADMIN` or `EMPLOYEE`), `iat`, and `exp`.
2. **Backend Enforcement:**
   - `JwtAuthenticationFilter` (`OncePerRequestFilter`) validates the `Authorization: Bearer <token>` header on every request and populates `SecurityContextHolder` with `ROLE_<role>`. Returns `401 Unauthorized` for missing, invalid, or expired tokens.
   - `SecurityConfig` enforces stateless sessions (`SessionCreationPolicy.STATELESS`), explicit CORS origins, and route-level authorization:
     - `/api/auth/login` → Public
     - `/api/auth/register`, `/api/employees/**`, `/api/requests/admin/**` → `ROLE_ADMIN` only
     - `/api/requests/**` → `ROLE_ADMIN` or `ROLE_EMPLOYEE` (with per-record ownership checks in `ServiceRequestService` preventing employees from reading or cancelling another user's request)
3. **Frontend Enforcement:**
   - `AuthContext` persists the JWT in `localStorage` (`esp_token`), validates expiry on load and via a scheduled timer, syncs logout across tabs, and attaches an Axios `401` interceptor to clear invalid sessions.
   - `ProtectedRoute` guards `/employee/*` for `EMPLOYEE` and `/admin/*` + `/register` for `ADMIN`.
   - **Collection Independence:** `users` (login credentials) and `employees` (HR directory profiles) are stored and managed as separate collections.

---

## 6. Service Request Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: Employee submits request (POST /api/requests)
    PENDING --> IN_PROGRESS: Admin starts review (PATCH /api/requests/admin/{id}/status)
    PENDING --> APPROVED: Admin approves
    PENDING --> REJECTED: Admin rejects
    PENDING --> [*]: Owner or Admin cancels (DELETE /api/requests/{id})
    IN_PROGRESS --> APPROVED: Admin approves
    IN_PROGRESS --> REJECTED: Admin rejects
    APPROVED --> [*]: Finalized (immutable)
    REJECTED --> [*]: Finalized (immutable)
```

> Backend transition rules in `ServiceRequestService` prevent reverting any request back to `PENDING`, block updates to finalized (`APPROVED` / `REJECTED`) requests, and allow cancellation (`DELETE`) only while `PENDING`.

---

## 7. Database Collections & Data Models

MongoDB runs on `localhost:27017` (using database `test` by default unless configured otherwise).

| Collection | Java Model | Fields |
| :--- | :--- | :--- |
| **`users`** | `User` | `id`, `email`, `password` (BCrypt hash), `role` (`ADMIN` \| `EMPLOYEE`) |
| **`employees`** | `Employee` | `id`, `name` (`@NotBlank`), `email` (`@NotBlank`, `@Email`), `department`, `jobTitle` |
| **`service_requests`** | `ServiceRequest` | `id`, `title`, `description`, `category`, `requestedBy`, `status` (`PENDING` \| `IN_PROGRESS` \| `APPROVED` \| `REJECTED`), `adminRemarks`, `reviewedBy`, `createdAt`, `updatedAt` |

---

## 8. API Documentation

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/hello` | Authenticated | Health check returning service status message |
| `POST` | `/api/auth/login` | Public | Validates credentials and returns `{ "token": "<jwt>" }` |
| `POST` | `/api/auth/register` | `ADMIN` | Registers a new `EMPLOYEE` account (`{ id, email, role }`) |

### Employee Directory (`/api/employees`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employees` | `ADMIN` | List all employee directory records |
| `GET` | `/api/employees/{id}` | `ADMIN` | Retrieve an employee record by ID |
| `POST` | `/api/employees` | `ADMIN` | Create a new employee directory record |
| `PUT` | `/api/employees/{id}` | `ADMIN` | Update an existing employee directory record |
| `DELETE` | `/api/employees/{id}` | `ADMIN` | Delete an employee directory record |

### Service Requests (`/api/requests`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/requests` | `ADMIN`, `EMPLOYEE` | Submit a new service request (`title`, `description`, `category`) |
| `GET` | `/api/requests/my` | `ADMIN`, `EMPLOYEE` | List the caller's requests (optional `?status=` & `?category=`) |
| `GET` | `/api/requests/{id}` | `ADMIN`, owner `EMPLOYEE` | Get a single request by ID (`403` for non-owners) |
| `DELETE` | `/api/requests/{id}` | `ADMIN`, owner `EMPLOYEE` | Cancel a `PENDING` request |
| `GET` | `/api/requests/admin` | `ADMIN` | List all requests (optional `?status=` & `?category=`) |
| `GET` | `/api/requests/admin/stats` | `ADMIN` | Return `{ total, byStatus, byCategory }` request metrics |
| `PATCH` | `/api/requests/admin/{id}/status` | `ADMIN` | Update status (`IN_PROGRESS`, `APPROVED`, `REJECTED`) and optional `adminRemarks` |

---

## 9. Project Folder Structure

```text
employee-service-portal/
├── .env.example                          # Environment variable template
├── pom.xml                               # Spring Boot 4.1.1 / Java 21 Maven config
├── mvnw.cmd                              # Maven wrapper for Windows
├── src/
│   ├── main/
│   │   ├── java/com/chandan/employee_service_portal/
│   │   │   ├── config/                   # SecurityConfig (JWT + CORS), AdminUserInitializer
│   │   │   ├── controller/               # AuthController, EmployeeController, ServiceRequestController, HelloController
│   │   │   ├── dto/                      # LoginRequest, RegisterRequest, UserResponse, CreateServiceRequest, UpdateRequestStatusRequest, RequestStatsResponse
│   │   │   ├── exception/                # GlobalExceptionHandler (@RestControllerAdvice), ResourceNotFoundException
│   │   │   ├── model/                    # User, Employee, ServiceRequest, RequestStatus
│   │   │   ├── repository/               # MongoRepository interfaces
│   │   │   ├── security/                 # JwtService, JwtAuthenticationFilter
│   │   │   └── service/                  # EmployeeService, ServiceRequestService
│   │   └── resources/
│   │       └── application.properties    # Externalized Spring Boot configuration
│   └── test/
│       ├── java/com/chandan/employee_service_portal/
│       │   ├── AuthAndEmployeeSecurityTest.java
│       │   ├── CorsConfigTest.java
│       │   ├── EmployeeServicePortalApplicationTests.java
│       │   ├── ServiceRequestAdminTest.java
│       │   ├── ServiceRequestLifecycleTest.java
│       │   └── ValidationAndExceptionHandlerTest.java
│       └── resources/
│           └── application.properties    # Test-only JWT configuration
└── frontend/
    ├── package.json                      # React 19, Vite, Tailwind CSS, Axios, Lucide
    └── src/
        ├── components/                   # ConfirmDialog, EmptyState, ErrorAlert, FormInput, LoadingSpinner, Navbar, PagePlaceholder, ProtectedRoute, Sidebar, StatusBadge
        ├── context/                      # AuthContext
        ├── hooks/                        # useAuth, useAsyncData
        ├── layouts/                      # AuthLayout, EmployeeLayout, AdminLayout
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── employee/                 # EmployeeDashboardPage, MyRequestsPage, CreateRequestPage, RequestDetailsPage
        │   └── admin/                    # AdminDashboardPage, AdminRequestsPage, AdminEmployeesPage
        ├── services/                     # api.js, authService.js, requestService.js, employeeService.js
        ├── App.jsx
        └── main.jsx
```

---

## 10. Prerequisites & Local Installation (Windows / PowerShell)

### Prerequisites
- **Java Development Kit (JDK) 21+**
- **Node.js 20+ & npm**
- **MongoDB Community Server** running locally on `localhost:27017`

### Clone & Install Frontend Dependencies
```powershell
git clone https://github.com/chandanMK722/employee-service-portal.git
cd employee-service-portal
npm --prefix frontend install
```

---

## 11. Environment Variable Configuration

Copy `.env.example` to `.env` in the repository root (`.env` is gitignored):

```powershell
Copy-Item .env.example .env
```

Generate a strong Base64-encoded 256-bit `JWT_SECRET` in PowerShell:

```powershell
$bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToBase64String($bytes)
```

Update `.env` with your own values:

```properties
MONGO_HOST=localhost
MONGO_PORT=27017

# Paste your generated Base64-encoded secret here
JWT_SECRET=<generated-base64-secret>
JWT_EXPIRATION=3600000

# Optional: set both to seed an initial ADMIN user on startup
APP_ADMIN_EMAIL=admin@company.com
APP_ADMIN_PASSWORD=<choose-a-strong-password>

# Comma-separated frontend origins allowed by CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

> **Optional Frontend Override:** By default, the React app sends requests to `http://localhost:8080`. To point to another backend URL, define `VITE_API_BASE_URL` in `frontend/.env.local`.

---

## 12. Running the Application (Windows PowerShell)

### Start Backend (`http://localhost:8080`)
```powershell
.\mvnw.cmd spring-boot:run
```

### Start Frontend (`http://localhost:5173`)
Open a second PowerShell terminal in the project root:
```powershell
npm --prefix frontend run dev
```

### Build & Lint Commands
```powershell
# Backend test suite
.\mvnw.cmd test

# Frontend lint and production build
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## 13. Testing Results

| Suite | Scope | Result |
| :--- | :--- | :--- |
| **Backend Automated Tests (`mvnw test`)** | 6 test classes covering context loading, JWT/RBAC security, CORS preflight, validation & `@RestControllerAdvice` responses, request lifecycle, and admin stats/updates | **29 / 29 Passed** |
| **Frontend Static Checks** | `eslint .` and `vite build` | **0 Errors / Passed** |
| **End-to-End Browser Verification** | Live verification in Chrome (`http://localhost:5173/` + Spring Boot + MongoDB) across Authentication, Employee workflow, Admin workflow, Employee management, mobile responsiveness (`375x812`), console (`0` errors), and network checks (`0` unexpected `4xx`/`5xx`) | **23 / 23 Passed** |

<details>
<summary>View the 23 verified End-to-End Browser Checks</summary>

1. Unauthenticated access to `/employee/dashboard` and `/admin/dashboard` redirects to `/login`.
2. Invalid login credentials display backend `"Invalid email or password"` alert.
3. Blank login submission displays `"Email is required"` and `"Password is required"`.
4. Valid `ADMIN` login redirects to `/admin/dashboard` and persists across page refresh.
5. Logged-in `ADMIN` accessing `/employee/dashboard` redirects back to `/admin/dashboard`.
6. Valid `EMPLOYEE` login redirects to `/employee/dashboard` and persists across page refresh.
7. Logged-in `EMPLOYEE` accessing `/admin/dashboard`, `/admin/requests`, `/admin/employees`, or `/register` redirects back to `/employee/dashboard`.
8. Navbar `Logout` clears session and redirects to `/login` for both roles.
9. Employee Dashboard renders empty state and zeroed counters before first submission.
10. Create Request validates required fields and redirects to `/employee/requests` on valid submit.
11. Employee Dashboard updates counters (`Total`, `Pending`) and lists recent requests.
12. My Requests status filter tabs (`All`, `Pending`, `In Progress`, `Approved`, `Rejected`) filter accurately.
13. Request Details displays title, description, category, status, submission date, and status progression.
14. Admin Dashboard reflects updated totals, category counts, and recent requests.
15. Admin Requests filters by status and category and searches by title/requester email.
16. Admin Request Details modal loads description and requester details.
17. Admin transitions `PENDING` → `IN_PROGRESS` with remarks via `ConfirmDialog`.
18. Admin transitions `IN_PROGRESS` → `APPROVED` via `ConfirmDialog` and locks finalized status.
19. Employee sees updated `APPROVED` status, Step 3 highlight, admin remarks, reviewer, and timestamp.
20. Admin Employees displays separate sections for Directory Records and Login Accounts.
21. Admin adds a directory record and verifies search and department filtering.
22. Admin registers an `EMPLOYEE` login account without modifying the directory table.
23. Mobile viewport (`375x812`) renders responsive cards and hamburger drawer with `0` console errors and `0` unexpected failed API calls.

</details>

---

## 14. Screenshots

> **Screenshots pending:** Actual application screenshots have not been added yet. Capture and save images in `docs/screenshots/` with the filenames below to render them.

| Screen | Status | Preview |
| :--- | :--- | :--- |
| **Login Page** | Pending | ![Login Page](docs/screenshots/login.png) |
| **Employee Dashboard** | Pending | ![Employee Dashboard](docs/screenshots/employee-dashboard.png) |
| **My Requests & Filters** | Pending | ![My Requests](docs/screenshots/employee-requests.png) |
| **Create Service Request** | Pending | ![Create Service Request](docs/screenshots/create-request.png) |
| **Request Details & Progression** | Pending | ![Request Details](docs/screenshots/request-details.png) |
| **Admin Dashboard** | Pending | ![Admin Dashboard](docs/screenshots/admin-dashboard.png) |
| **Admin Requests Management** | Pending | ![Admin Requests Management](docs/screenshots/admin-requests.png) |
| **Admin Employee Management** | Pending | ![Admin Employee Management](docs/screenshots/admin-employees.png) |

---

## 15. Future Improvements

- **Unified Onboarding Link:** Optionally link `users` and `employees` documents (or provision both atomically from a single admin onboarding transaction).
- **Database-Level Stats Aggregation:** Replace in-memory iteration in `ServiceRequestService.getRequestStats()` with a MongoDB `$group` aggregation pipeline via `MongoTemplate` for high-volume datasets.
- **Pagination & Sorting:** Add `Pageable` support to `GET /api/requests/admin`, `GET /api/requests/my`, and `GET /api/employees`.
- **Notifications:** Send email or real-time WebSocket updates when an admin updates a request status.
- **Containerization & CI:** Add a `Dockerfile`, `docker-compose.yml` (Backend + Frontend + MongoDB), and GitHub Actions workflow running `mvnw test`, `eslint`, and `vite build`.
