# Cloud Architecture & Security Report

Owner: **Member 6 (Testing, Security & Documentation)**

This document explains how the **Cloud-Based Hostel Management System** implements core cloud computing principles and compares it against a traditional on-premise hostel system.

---

## 1. Cloud Concepts Demonstrated

### 1.1 Scalability (Auto-Scaling & Load Balancing)
- **Horizontal Scaling:** The stateless Node.js/Express REST API runs behind an **Application Load Balancer (ALB)** inside an **Auto Scaling Group (ASG)**. Because authentication uses signed JWTs in `httpOnly` cookies rather than server-side memory sessions, any instance can serve any request.
- **Scale Triggers:** During peak hostel admission week or semester fee deadlines, CloudWatch CPU (>70%) or request-count alarms automatically add EC2 instances and scale down during quiet hours.
- **Static Offloading:** The React SPA is served globally from **Amazon S3 + CloudFront**, removing static asset traffic from the backend API.

### 1.2 High Availability (HA)
- **Multi-AZ Compute & Database:** ALB distributes traffic across EC2 instances in multiple Availability Zones (AZs). **Amazon RDS PostgreSQL** supports Multi-AZ standby replication with automatic failover in under 60 seconds.
- **Edge Caching:** CloudFront caches frontend assets across edge locations worldwide, maintaining availability even during regional traffic spikes.

### 1.3 Automated Backups & Disaster Recovery
- **RDS Automated Snapshots:** Daily automated snapshots retained for 7–35 days enable **Point-in-Time Recovery (PITR)** down to any second within the retention window.
- **S3 Versioning:** Enabled on the complaint photo bucket to protect against accidental deletions or overwrites.

### 1.4 IAM Least-Privilege Access
- Backend compute instances assume a dedicated **IAM Instance Role** (`infra/iam-policies/backend-ec2-policy.json`) restricted to:
  - `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` scoped strictly to `complaints/*`
  - `ses:SendEmail` conditioned on the verified sender address
  - `sns:Publish` for guardian SMS notifications
  - `logs:PutLogEvents` scoped to `/hostel-management/*`
- CI/CD pipelines use a separate scoped deployment policy (`infra/iam-policies/github-cicd-policy.json`).

### 1.5 Encryption at Rest & in Transit
- **In Transit:** HTTPS (TLS 1.2+) enforced via CloudFront and ALB ACM certificates; PostgreSQL connections enforce `sslmode=require`.
- **At Rest:** Amazon RDS storage and automated snapshots are encrypted with AES-256 (AWS KMS). Amazon S3 complaint photo objects are uploaded with `ServerSideEncryption: 'AES256'`.
- **Application Security:**
  - Passwords hashed using `bcryptjs` (salted cost factor 10).
  - JWTs stored exclusively in **`httpOnly`, `SameSite=Lax`, `Secure`** cookies (never `localStorage`), preventing XSS token theft.
  - `helmet` security headers, `express-rate-limit` on `/api/auth`, and `zod` input validation on all API endpoints.

### 1.6 Monitoring & Alerts
- **Structured Logging:** `backend/src/config/aws.js` streams structured JSON logs (`timestamp`, `level`, `message`, `meta`) to **AWS CloudWatch Logs** (`/hostel-management/api`).
- **Proactive Alerts:** CloudWatch Alarms monitor API 5xx errors, EC2 CPU spikes, and RDS free storage, dispatching alerts through **Amazon SNS**. Application-level alerts (48-hour SLA complaint escalations and post-curfew gate entries) automatically trigger **SES/SNS** notifications.

---

## 2. Cloud-Based vs. On-Premise Hostel System Comparison

| Dimension | Traditional On-Premise Hostel System | CloudHostel (AWS Cloud-Based) |
| :--- | :--- | :--- |
| **Upfront Capital Cost (CapEx)** | High: dedicated campus server hardware, UPS, cooling, rack space | **\$0 upfront** (OpEx pay-as-you-go; **\$0/mo** on AWS Free Tier) |
| **Scalability** | Fixed capacity; crashes during admission/fee-payment spikes | Elastic **Auto Scaling + ALB** scales up/down automatically |
| **Availability & Uptime** | Single point of failure (campus power or LAN outage takes system offline) | Multi-AZ RDS + CloudFront CDN provide **99.9%+ availability** |
| **Backups & Recovery** | Manual USB/disk backups, vulnerable to local hardware loss | Automated **RDS daily snapshots + PITR** & S3 versioning |
| **Remote Access** | Restricted to campus intranet or brittle VPN | Secure HTTPS access anywhere for parents, wardens, and students |
| **Maintenance & Patching** | Manual OS, DB, and firewall patching by college IT staff | Managed RDS patching, Elastic Beanstalk updates, CI/CD automation |
| **Notifications & Media** | Local disk storage fills up; no reliable SMS/Email gateway | Unlimited durable **S3 storage** + managed **SES/SNS** delivery |
