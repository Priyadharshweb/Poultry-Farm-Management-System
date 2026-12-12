# 🐔 Poultry Farm Management System

### A Full-Stack Web Application for Smart Poultry Farm Management

A comprehensive web-based **Poultry Farm Management System** developed to digitize and streamline poultry farm operations. The application helps farm administrators and supervisors manage farms, sheds, flocks, feed consumption, egg production, mortality records, vaccinations, suppliers and sales through a centralized dashboard.

---

## 📸 Application Preview

<!-- Add your actual application screenshots in frontend/docs/images/ -->

### Dashboard
[![Dashboard](frontend/docs/images/dashboard.png)](https://github.com/Priyadharshweb/Poultry-Farm-Management-System/blob/b3cb561f5e16411ec6278d48a422a8f2e651301a/frontend/docs/image.png)

### Farm Management
![Farm Management](frontend/docs/images/farms.png)

### Flock Management
![Flock Management](frontend/docs/images/flocks.png)

### Feed Management
![Feed Management](frontend/docs/images/feed-management.png)

### Egg Production
![Egg Production](frontend/docs/images/egg-production.png)

### Reports and Analytics
![Reports](frontend/docs/images/reports.png)

---

## 🚀 Key Features

- **Dashboard:** Overview of farms, sheds, active flocks, bird population, egg production and daily activities.
- **Farm Management:** Create, update and manage multiple poultry farms.
- **Shed Management:** Maintain shed information and bird capacity.
- **Flock Management:** Track flock details, breed, bird population and growth.
- **Feed Management:** Record feed types, feed issues and consumption.
- **Feed Purchase Orders:** Manage feed purchase orders and suppliers.
- **Mortality Monitoring:** Record mortality and monitor weekly mortality alerts.
- **Vaccination Management:** Maintain vaccination records and upcoming vaccination schedules.
- **Egg Production:** Record daily egg production and manage egg grades and stock.
- **Bird Sales:** Maintain bird sales and related records.
- **Supplier Management:** Manage supplier information.
- **Role-Based Authentication:** Secure access for Admin and Farm Supervisor.
- **PL/SQL Analytics:** Database-level calculations and reports for FCR, mortality alerts and vaccination schedules.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript, Bootstrap |
| Backend | Java 21, Spring Boot 3.3.5 |
| Database | Oracle Database Free |
| Database Programming | SQL, PL/SQL |
| ORM | Spring Data JPA, Hibernate |
| Authentication | JWT, BCrypt |
| API Communication | REST APIs, Axios |
| Testing | JUnit, Mockito, Vitest |

---

## 🏗️ System Architecture

```text
React Frontend (Vite)
       |
       | REST API / Axios
       |
Spring Boot Backend
       |
       | Spring Data JPA
       | JDBC / PL/SQL
       |
Oracle Database
       |
       | PL/SQL Functions,
       | Procedures & Cursors
       |
FCR / Mortality Alerts /
Vaccination Scheduling
```

---

## 📊 PL/SQL Implementation

The project uses Oracle PL/SQL to perform important poultry farm calculations and monitoring operations.

- **Feed Conversion Ratio (FCR):** Calculates feed efficiency based on feed consumption and weight gain.
- **Weekly Mortality Alerts:** Identifies flocks exceeding the configured weekly mortality threshold.
- **Upcoming Vaccinations:** Retrieves vaccination schedules due within the next specified number of days.

---

## 👥 User Roles

### Admin
- Manage farm supervisors and user accounts.
- Manage farms and farm-level information.
- Access authorized management features.

### Farm Supervisor
- Manage assigned farm operations.
- Maintain flock, feed, mortality and vaccination records.
- Record egg production and other daily activities.

---

## 💻 Project Structure

```text
Poultry Application/
│
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── README.md
│
├── database/
│   └── phase4/
│       ├── 00_phase4_precheck.sql
│       ├── 01_fcr_function.sql
│       ├── 02_weekly_mortality_alert_procedure.sql
│       ├── 03_vaccination_schedule_cursor.sql
│       ├── 04_plsql_tests.sql
│       ├── 05_cleanup_test_data.sql
│       └── 06_flock_weights_insert_template.sql
│
└── .gitignore
```

---

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- Java 21
- Maven
- Oracle Database Free
- Oracle SQL Developer

### 1. Clone the Repository

```bash
git clone https://github.com/Priyadharshweb/Poultry-Farm-Management-System.git
cd Poultry-Farm-Management-System
```

### 2. Configure Oracle Database

- Start your Oracle Database.
- Create or configure the `POULTRY` schema.
- Configure the database connection details using environment variables.
- Execute the required database scripts.

### 3. Start the Backend

```bash
cd backend
```

Configure these environment variables before starting the application:

```text
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE=FREEPDB1
DB_USERNAME=POULTRY
DB_PASSWORD=your_database_password
JWT_SECRET=your_secure_random_secret
```

Run:

```bash
mvn spring-boot:run
```

Backend URL: `http://localhost:8080`

### 4. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend API URL in the local `.env` file:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Run:

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

---

## 🔐 Security

- JWT-based authentication.
- BCrypt password hashing.
- Role-based access control.
- Environment-based configuration for sensitive credentials.
- Farm-level access restrictions.

---

## 🎯 Project Objective

The primary objective is to replace traditional paper-based poultry farm record keeping with a centralized digital management system. It aims to improve operational visibility, simplify daily record maintenance and support data-driven farm management.

---

## 👩‍💻 Developed Using

**React | Java | Spring Boot | Oracle Database | PL/SQL**

**Project:** Poultry Farm Management System  
**Repository:** [GitHub Repository](https://github.com/Priyadharshweb/Poultry-Farm-Management-System)

---

*Note: Database setup and environment configuration are required to run the application locally.*
