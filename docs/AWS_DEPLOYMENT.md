# Step-by-Step AWS Deployment Guide

Owner: **Member 5 (Cloud / DevOps)**

This guide walks through deploying the **Cloud-Based Hostel Management System** onto AWS using **S3 + CloudFront** (Frontend), **Elastic Beanstalk / EC2** (Backend), **RDS PostgreSQL** (Database), **S3** (Uploads), **SES/SNS** (Notifications), and **CloudWatch** (Monitoring).

---

## Step 1: Provision Amazon RDS (PostgreSQL 16)
1. Open **AWS Console -> RDS -> Create database**.
2. Choose **Standard create -> PostgreSQL (16.x)** and select the **Free tier** template (`db.t3.micro`).
3. Set DB instance identifier: `hostel-postgres-db`, master username: `hostel_admin`, and a strong password.
4. Under **Storage**, enable **Storage autoscaling** and ensure **Encryption at rest** (AWS KMS default key) is checked.
5. Under **Backup**, set **Automated backup retention** to `7 days`.
6. Under **Connectivity**, place RDS in your VPC private subnets and attach a Security Group allowing inbound TCP `5432` **only** from the Backend EC2/EB Security Group.
7. Copy the RDS endpoint and build your `DATABASE_URL`:
   `postgresql://hostel_admin:<PASSWORD>@<RDS_ENDPOINT>:5432/hostel_db?schema=public&sslmode=require`

---

## Step 2: Create S3 Buckets (Frontend + Complaint Uploads)
1. **Uploads Bucket (`hostel-complaint-uploads-<unique>`)**:
   - Block all public access (keep private or serve signed URLs).
   - Enable **Default encryption (SSE-S3 / AES-256)** and **Bucket Versioning**.
2. **Frontend Static Website Bucket (`hostel-frontend-web-<unique>`)**:
   - Keep private and serve through **CloudFront Origin Access Control (OAC)**.

---

## Step 3: Configure IAM Least-Privilege Role
1. Go to **IAM -> Policies -> Create policy** and paste [`infra/iam-policies/backend-ec2-policy.json`](../infra/iam-policies/backend-ec2-policy.json) (replace bucket name & account ID).
2. Create an IAM Role (`HostelBackendEC2Role`) for EC2/Elastic Beanstalk and attach this policy.
3. Attach the role to your Elastic Beanstalk instance profile — **never hardcode root or long-lived IAM keys on the server**.

---

## Step 4: Configure SES & SNS for Email / SMS Alerts
1. Open **Amazon SES -> Verified identities -> Create identity**:
   - Verify your sender email (e.g., `hostel-noreply@yourdomain.com`) and, while in SES Sandbox, verify test student/guardian emails.
2. Open **Amazon SNS -> Text messaging (SMS)**:
   - Set monthly spend limit (e.g., `$1.00`) and verify sandbox phone numbers if testing SMS alerts.

---

## Step 5: Deploy Backend API (Elastic Beanstalk or EC2)
1. Open **Elastic Beanstalk -> Create application -> Node.js (or Docker)** platform.
2. Attach the `HostelBackendEC2Role` instance profile.
3. Configure **Environment properties** matching `backend/.env.example`:
   - `NODE_ENV=production`
   - `DATABASE_URL=<RDS connection string>`
   - `JWT_SECRET=<64-char random secret>`
   - `COOKIE_SECURE=true` (required for HTTPS cookies)
   - `CORS_ORIGIN=https://<your-cloudfront-domain>`
   - `AWS_REGION=ap-south-1`
   - `AWS_S3_BUCKET=<uploads-bucket-name>`
   - `AWS_SES_FROM_EMAIL=<verified-ses-email>`
4. Configure **Health check path** to `/api/health` and enable **Auto Scaling** (min `1`, max `4` instances on CPU > 70%).
5. Push code to `main` (or zip & deploy via EB CLI):
   ```bash
   npx prisma db push
   npm run prisma:seed
   ```

---

## Step 6: Deploy Frontend to S3 + CloudFront
1. Build the React app pointing to your HTTPS backend domain:
   ```bash
   cd frontend
   VITE_API_BASE_URL=https://api.yourhostel.com/api npm run build
   aws s3 sync dist/ s3://hostel-frontend-web-<unique> --delete
   ```
2. Create a **CloudFront Distribution**:
   - Origin: S3 frontend bucket using **OAC**.
   - Viewer Protocol Policy: **Redirect HTTP to HTTPS**.
   - Custom Error Responses: map `403` and `404` to `/index.html` (`200`) for React Router SPA navigation.
   - Attach an **ACM SSL Certificate** if using a custom domain.

---

## Step 7: Configure CloudWatch Logs & Alarms
1. Verify logs arrive in **CloudWatch -> Log groups -> `/hostel-management/api`**.
2. Create a **CloudWatch Alarm** on:
   - EC2/EB `CPUUtilization > 75%` for 5 minutes -> trigger Auto Scaling + notify Admin via SNS.
   - ALB `HTTPCode_Target_5XX_Count > 5` in 5 minutes -> notify Admin via SNS.
   - RDS `FreeStorageSpace < 2 GB` -> notify Admin via SNS.
