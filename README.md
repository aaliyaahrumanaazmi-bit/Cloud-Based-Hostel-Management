# Cloud-Based Hostel Management System (`CloudHostel`)

A full-stack, cloud-ready **Hostel Management System** built with **React (Vite + Tailwind CSS + Chart.js)**, **Node.js + Express**, **PostgreSQL (Prisma ORM)**, and **AWS Cloud Services (S3, SES, SNS, RDS, CloudFront, Elastic Beanstalk/EC2, CloudWatch)**.

---

## 1. Team Structure (6 Members)

| Member | Role | Owned Modules |
| :--- | :--- | :--- |
| **Member 1** | Team Lead + Backend Core | `auth` (httpOnly JWT + RBAC), `students`, `rooms` CRUD, `CONTRIBUTING.md` |
| **Member 2** | Backend Innovation | Smart Roommate Allocation, 48h SLA Complaints + S3 upload, QR Attendance & Curfew Alerts |
| **Member 3** | Frontend Developer | React UI, Role-based Sidebar/TopBar, Dashboards, QR Pass & Scanner, Charts |
| **Member 4** | Database + Payments + Mess | Prisma schema, Mermaid ER Diagram, `seed.js`, Razorpay Test Mode `fees`, `mess` & wastage |
| **Member 5** | Cloud / DevOps | Dockerfiles, `docker-compose.yml`, GitHub Actions CI/CD, AWS Architecture & Deployment Guide |
| **Member 6** | Testing, Security & Docs | Jest/Supertest & Vitest suites, Load testing, IAM policies, Cost Estimate, `CLOUD_REPORT.md` |

---

## 2. Features Implemented

### Core Modules
- **Role-Based Authentication:** JWT stored strictly in **`httpOnly` cookies** (zero `localStorage` tokens) for `ADMIN`, `WARDEN`, `STUDENT`, and `MESS_STAFF`.
- **Student Registration & Profiles:** Academic details, guardian contact info, and roommate preference settings.
- **Room & Block Management:** Floor/room inventory, capacity & occupancy tracking.
- **Fee Management (Razorpay Test Mode):** Create orders, verify HMAC-SHA256 signatures, generate downloadable HTML/JSON receipts, and dispatch SES/SNS due reminders.

### Innovative Features
1. **Smart Roommate & Room Allocation:** Weighted compatibility scoring (`sleepSchedule`, `studyHabit`, `branch`, `year`, `cleanlinessLevel`) ranking available rooms `0–100%`.
2. **QR Digital Attendance & Gate Pass:** Unique QR code per student, gate scan entry/exit logging, automatic post-curfew (`22:00`) late-entry flagging, and parent Email/SMS alerts via SES/SNS.
3. **Complaint & Maintenance Tracker with 48h SLA:** Photo uploads to AWS S3 (with local `/uploads` dev fallback), automatic staff assignment, visual 4-stage timeline, live countdown timer, and automatic `ESCALATED` transition after 48 hours.
4. **Mess Management & Food Wastage Dashboard:** Daily menu publishing, student meal opt-in/opt-out toggles, 1–5 star ratings, and daily prepared vs. wasted food charts.
5. **Warden Analytics Dashboard:** 4 KPI summary cards, weekly complaints Chart.js bar chart, gate attendance & late-entry trend chart, block occupancy bars, and live activity feed.

---

## 3. Folder Structure

```text
├── backend/              # Express REST API, Prisma ORM, modular domain folders
│   ├── prisma/           # schema.prisma & seed.js
│   ├── src/modules/      # auth, students, rooms, fees, complaints, attendance, mess, analytics
│   └── tests/            # Jest unit & Supertest API tests
├── frontend/             # React + Vite + Tailwind CSS + Chart.js SPA
├── infra/                # Least-privilege IAM JSON policies & Node load test script
├── docs/                 # ER Diagram, AWS Architecture, Deployment Guide, Cloud Report
├── .github/workflows/    # GitHub Actions CI/CD pipeline
├── docker-compose.yml    # PostgreSQL 16 + Backend + Frontend
└── CONTRIBUTING.md       # 6-member Git branching & PR review workflow
```

---

## 4. Quick Start (Local Development)

### Option A: Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build -d
# Push schema and seed demo data
docker compose exec backend npx prisma db push
docker compose exec backend npm run prisma:seed
```
Open **http://localhost:5173** in your browser.

### Option B: Manual Local Setup (Node.js 22+ & PostgreSQL 16)
```bash
# 1. Configure environment variables
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Setup backend & database
cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev

# 3. In a second terminal, start the React frontend
cd frontend
npm install
npm run dev
```

---

## 5. Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hostel.edu` | `Admin@123` |
| **Warden** | `warden@hostel.edu` | `Warden@123` |
| **Mess Staff** | `mess@hostel.edu` | `Mess@123` |
| **Student (Allocated)** | `aarav@hostel.edu` | `Student@123` |
| **Student (Unallocated - Smart Match Demo)** | `rohan@hostel.edu` | `Student@123` |

---

## 6. Running Tests & Load Testing

```bash
# Backend unit & API tests
cd backend && npm test

# Frontend tests & production build
cd frontend && npm test && npm run build

# Load test (200 requests, concurrency 20)
node infra/load-tests/load-test.mjs http://localhost:5000/api/health 200 20
```

---

## 7. Documentation & Cloud Report

- [ER Diagram](docs/ER_DIAGRAM.md)
- [AWS Architecture & Free-Tier Cost Estimate](docs/AWS_ARCHITECTURE.md)
- [Step-by-Step AWS Deployment Guide](docs/AWS_DEPLOYMENT.md)
- [Cloud Concepts & On-Premise Comparison Report](docs/CLOUD_REPORT.md)
- [Git Branching & Team Workflow](CONTRIBUTING.md)

---

## 8. Screenshots

> Replace placeholders with screenshots captured from your running local or AWS deployment before final submission.

- **Login Portal (Role Selector):** `docs/screenshots/login.png` *(Add screenshot)*
- **Student Dashboard (Room, QR Gate Pass & Curfew):** `docs/screenshots/student-dashboard.png` *(Add screenshot)*
- **Warden Analytics Dashboard (KPIs & Chart.js):** `docs/screenshots/warden-dashboard.png` *(Add screenshot)*
- **Complaints Timeline & 48h SLA Countdown:** `docs/screenshots/complaints-sla.png` *(Add screenshot)*
- **Smart Roommate Allocation & Mess Wastage:** `docs/screenshots/smart-match-mess.png` *(Add screenshot)*
