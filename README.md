# Employee Service Portal

An enterprise internal request and employee management REST API built with **Java 21**, **Spring Boot 4**, **Spring Security (JWT)**, and **MongoDB**.

## Tech Stack
- **Backend:** Java 21, Spring Boot 4.1.1, Spring Web MVC, Spring Security, Jakarta Bean Validation
- **Authentication:** Stateless JWT (`jjwt` 0.12.6) + BCrypt password hashing
- **Database:** MongoDB (`spring-boot-starter-data-mongodb`)
- **Testing:** JUnit 5, Mockito, Spring MockMvc

## Prerequisites
- Java 21+
- MongoDB running locally on `localhost:27017` (or configured via environment variables)

## Local Setup
1. Copy the example environment file and set your own secrets:
   ```bash
   cp .env.example .env
   ```
2. Update `.env` with a strong Base64-encoded `JWT_SECRET` (at least 32 bytes before Base64 encoding) and initial admin credentials (`APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD`) if you want an admin user seeded on startup.
   - Example secret generation in PowerShell or bash:
     ```bash
     openssl rand -base64 32
     ```
3. Run the application:
   ```bash
   ./mvnw spring-boot:run
   ```
4. Run the test suite:
   ```bash
   ./mvnw test
   ```

> **Note:** Never commit `.env`, `application-local.properties`, or personal files (`*.pdf`). All of these are excluded in `.gitignore`.

## API Endpoints

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/hello` | Authenticated | Health check |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `POST` | `/api/auth/register` | `ADMIN` | Register a new `EMPLOYEE` account |

### Employee Management (`/api/employees`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/employees` | `ADMIN` | Create an employee record |
| `GET` | `/api/employees` | `ADMIN` | List all employees |
| `GET` | `/api/employees/{id}` | `ADMIN` | Get employee by ID |
| `PUT` | `/api/employees/{id}` | `ADMIN` | Update employee by ID |
| `DELETE` | `/api/employees/{id}` | `ADMIN` | Delete employee by ID |

### Service Requests (`/api/requests`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/requests` | `ADMIN`, `EMPLOYEE` | Submit a new service request |
| `GET` | `/api/requests/my` | `ADMIN`, `EMPLOYEE` | View own requests (optional `?status=` & `?category=`) |
| `GET` | `/api/requests/{id}` | `ADMIN`, owner `EMPLOYEE` | View a single service request by ID |
| `DELETE` | `/api/requests/{id}` | `ADMIN`, owner `EMPLOYEE` | Cancel a `PENDING` service request |
| `GET` | `/api/requests/admin` | `ADMIN` | View all requests (optional `?status=` & `?category=`) |
| `GET` | `/api/requests/admin/stats` | `ADMIN` | View request counts grouped by status and category |
| `PATCH` | `/api/requests/admin/{id}/status` | `ADMIN` | Update request status (`IN_PROGRESS`, `APPROVED`, `REJECTED`) and remarks |
