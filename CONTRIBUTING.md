# Contributing & Git Branching Strategy

Owner: **Member 1 (Team Lead)**

To let all 6 team members develop in parallel without merge conflicts, follow this modular Git workflow and directory ownership model.

---

## 1. Branching Model

- `main` — Production-ready, protected branch. Only merged via Pull Request from `develop` (or release tags).
- `develop` — Integration branch where completed feature branches are merged after review.
- `feat/<member>-<module>` — Individual feature branches branched off `develop`.

### Recommended Branch Assignments

| Member | Branch Prefix | Primary Owned Paths |
| :--- | :--- | :--- |
| Member 1 (Lead) | `feat/m1-core-auth-rooms` | `backend/src/modules/auth`, `students`, `rooms`, `backend/src/middleware` |
| Member 2 (Innovation) | `feat/m2-innovation` | `backend/src/modules/complaints`, `attendance`, `rooms/allocation` |
| Member 3 (Frontend) | `feat/m3-frontend-ui` | `frontend/src/**` |
| Member 4 (DB & Payments) | `feat/m4-db-fees-mess` | `backend/prisma/*`, `backend/src/modules/fees`, `mess` |
| Member 5 (Cloud/DevOps) | `feat/m5-cloud-devops` | `Dockerfile*`, `docker-compose.yml`, `.github/workflows/*`, `docs/AWS_*` |
| Member 6 (QA & Docs) | `feat/m6-tests-security-docs` | `backend/tests/*`, `infra/*`, `docs/CLOUD_REPORT.md`, `README.md` |

---

## 2. Daily Developer Workflow

```bash
# 1. Sync with latest develop
git checkout develop
git pull origin develop

# 2. Create your feature branch
git checkout -b feat/m2-qr-attendance

# 3. Make small, focused commits using Conventional Commits
git commit -m "feat(attendance): add QR scan endpoint and curfew alert"

# 4. Push and open a Pull Request to develop
git push -u origin feat/m2-qr-attendance
```

### Commit Message Convention
Use `type(scope): short summary`:
- `feat(auth): ...` — New feature
- `fix(fees): ...` — Bug fix
- `docs(aws): ...` — Documentation update
- `test(complaints): ...` — Unit/API tests
- `chore(docker): ...` — Tooling, CI/CD, dependencies

---

## 3. Pull Request & Review Rules

1. **No direct pushes to `main` or `develop`.** Every change enters via a Pull Request.
2. **PR Review:** Every PR must be reviewed and approved by the **Team Lead (Member 1)** (and a peer if touching shared files like `schema.prisma` or `app.js`).
3. **CI Must Pass:** GitHub Actions must pass (`prisma validate`, unit/API tests, and frontend Vite build) before merging.
4. **Conflict Prevention:** Keep business logic strictly inside your assigned `modules/<name>/` folder. Only register route prefixes in `backend/src/app.js` or routes in `frontend/src/App.jsx`.
5. **Security Check:** Never commit `.env` files, AWS keys, or tokens stored in `localStorage`.
