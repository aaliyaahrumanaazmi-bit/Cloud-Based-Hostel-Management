# AWS Architecture Diagram & Free-Tier Cost Estimate

Owners: **Member 5 (Cloud/DevOps)** & **Member 6 (Testing, Security & Docs)**

---

## 1. AWS Cloud Architecture (Mermaid)

```mermaid
flowchart TB
    Users["Students, Wardens, Admins, Mess Staff (Browser / Mobile)"]

    subgraph Edge["AWS Edge & CDN"]
        CF["Amazon CloudFront (HTTPS TLS 1.2+)"]
        S3Web["Amazon S3 (React Vite Static Bundle)"]
    end

    subgraph VPC["Amazon VPC (ap-south-1)"]
        ALB["Application Load Balancer (HTTPS Termination)"]

        subgraph PublicSubnets["Public Subnets (AZ-1 & AZ-2)"]
            NAT["Security Groups & Rate Limiting"]
        end

        subgraph AppTier["Compute Tier (Elastic Beanstalk / EC2 Auto Scaling)"]
            API1["Node.js + Express API Instance 1"]
            API2["Node.js + Express API Instance 2"]
        end

        subgraph DataTier["Private Subnets (Encrypted at Rest)"]
            RDS["Amazon RDS PostgreSQL 16 (Automated Backups)"]
        end
    end

    subgraph CloudServices["Managed AWS Services"]
        S3Media["Amazon S3 (Complaint Photos - AES-256)"]
        SES["Amazon SES (Fee Receipts & Late Emails)"]
        SNS["Amazon SNS (Parent Late Curfew SMS)"]
        CW["Amazon CloudWatch (Logs, Metrics & Alarms)"]
        IAM["AWS IAM (Least-Privilege Instance Role)"]
    end

    Razorpay["Razorpay Test Payment Gateway"]

    Users -->|HTTPS| CF
    CF --> S3Web
    Users -->|"/api/* HTTPS"| ALB
    ALB --> API1
    ALB --> API2
    API1 --> RDS
    API2 --> RDS
    API1 --> S3Media
    API1 --> SES
    API1 --> SNS
    API1 --> CW
    API1 --> Razorpay
    IAM -.->|Scoped Permissions| API1
```

---

## 2. AWS Free-Tier Cost Estimate (First 12 Months)

Designed to run inside the **AWS Free Tier** for a college demo/pilot (~200–500 hostel students):

| AWS Service | Configuration | Free Tier Allowance | Est. Monthly Cost (Free Tier) | Est. Monthly Cost (Post-Free Tier) |
| :--- | :--- | :--- | :--- | :--- |
| **Amazon EC2 / Elastic Beanstalk** | `t2.micro` or `t3.micro` (1 vCPU, 1 GB RAM) | 750 hrs/month | **\$0.00** | ~\$8.50 |
| **Amazon RDS (PostgreSQL 16)** | `db.t3.micro` / `db.t4g.micro`, 20 GB gp2 | 750 hrs/month + 20 GB | **\$0.00** | ~\$13.50 |
| **Amazon S3 (Frontend + Uploads)** | 2 buckets (< 2 GB total storage) | 5 GB storage, 20k GET, 2k PUT | **\$0.00** | ~\$0.50 |
| **Amazon CloudFront** | Global CDN + SSL certificate (ACM) | 1 TB data transfer out/month | **\$0.00** | ~\$0.00 |
| **Amazon SES** | Transactional fee receipts & alerts | 3,000 messages/month (from EC2) | **\$0.00** | ~\$0.10 |
| **Amazon SNS** | Late curfew SMS alerts (~100 SMS/mo) | 100 SMS (US) / pay-per-SMS India | **\$0.00 – \$0.50** | ~\$0.50 |
| **Amazon CloudWatch** | 5 GB log ingestion + 10 alarms | 5 GB logs + 10 custom alarms | **\$0.00** | ~\$1.00 |
| **Application Load Balancer** | Optional for single-instance demo | 750 hrs/month (first 12 months) | **\$0.00** | ~\$16.00 |
| **Total Estimated Monthly Cost** | | | **\$0.00 – \$0.50 / mo** | **~\$40.10 / mo** |

> [!TIP]
> For a college project demonstration, use a single Elastic Beanstalk environment (`t3.micro`) + RDS `db.t3.micro` + S3 + CloudFront to keep costs at **\$0.00/month** during the 12-month Free Tier window, and enable **AWS Budgets** with a **\$5 zero-spend alert**.
