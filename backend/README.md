# Kuzu Phonics Statewide Educational Platform (Backend Microservice)
**Institutional Apex**: DIET Gangtok, Education Department, Government of Sikkim  
**Module Reference**: MOD-04 (Cloud Backend Core API, Multi-Tier RBAC & Database Services)  
**Cost Allocation**: ₹ 40,000 (Within ₹ 2.00 Lakhs Total Turnkey Budget)  

---

## 1. System Overview
The Kuzu Phonics backend microservice powers the statewide phonics governance system across all 6 districts in Sikkim. It enforces:
1. **Direct Task Assignment**: Super Admin (DIET Gangtok) directly assigns weekly phonics activities, audio clips, and rubrics to registered teachers statewide or filtered by grade (LKG vs UKG).
2. **Scoped Hierarchical Monitoring**: Upper administrative tiers (Block Admin, District Admin) have visibility boundaries strictly restricted to their geographic jurisdiction.
3. **Bandwidth-Optimized Media Pipeline**: Ingests compressed classroom demonstration videos (1–3 min) with 3-level student assessment checklists (Beginner, Developing, Proficient) and anecdotal records.
4. **Plug-and-Play Extensibility**: Domain-driven architecture designed to add future modules (*Kuzu Numeracy*, *Class 1–3 Primary Expansion*, *HPC Report Cards*) effortlessly.

---

## 2. Default Seed Accounts (For Testing)
All default testing accounts use the password: `Kuzu@123`

| Role | Name | Email | Jurisdiction / Scope |
| :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | Dr. P. Sharma | `diet.superadmin@sikkim.gov.in` | **Statewide Apex** (DIET Gangtok) |
| **DISTRICT_ADMIN** | Shri T. Bhutia | `district.gangtok@sikkim.gov.in` | **Gangtok District Scope** |
| **BLOCK_ADMIN** | Smt. D. Lepcha | `block.gangtok@sikkim.gov.in` | **Gangtok Block Scope** |
| **TEACHER (LKG)** | Ms. Anjali Rai | `teacher.lkg@sikkim.gov.in` | GPS Deorali (Class LKG) |
| **TEACHER (UKG)** | Mr. Pemba Sherpa | `teacher.ukg@sikkim.gov.in` | GPS Deorali (Class UKG) |

---

## 3. Core API Endpoints

### 🔐 Authentication & Onboarding
* `POST /api/v1/auth/login`: Authenticate with email/phone & password. Returns JWT token.
* `POST /api/v1/auth/verify-training-qr`: Dynamic QR verification during in-person training at DIET Gangtok.
* `GET /api/v1/auth/me`: Get active user profile, role, school, and assigned grade.

### 🗺️ Sikkim Geographic Hierarchy
* `GET /api/v1/hierarchy/districts`: List 6 districts of Sikkim.
* `GET /api/v1/hierarchy/blocks?district_id=...`: List educational blocks.
* `GET /api/v1/hierarchy/schools?udise_code=...`: Lookup school by national 11-digit UDISE code.

### 📚 Phonics Curriculum & Interactive References
* `GET /api/v1/phonics/curriculum?grade=LKG&month=JULY`: Grade-differentiated phonics roadmap.
* `GET /api/v1/phonics/phonemes-library`: Standard studio audio clips for 44 phonemes & Kuzu Phonics Song.
* `GET /api/v1/phonics/tasks/:id`: Full task details, TLM checklists, and 10–15 min scripts.
* `GET /api/v1/phonics/tasks/:id/interactive-reference`: Clickable phoneme hotspots, slow-mo mouth articulation cues, and in-video checkpoints.

### 📋 Direct Task Assignment Engine (Super Admin to Teachers)
* `POST /api/v1/tasks/assign-direct`: Direct assignment by DIET Gangtok to teachers statewide or filtered.
* `GET /api/v1/tasks/my-feed`: Teacher fetches assigned phonics roadmap tailored to their grade.
* `GET /api/v1/tasks/assignments`: Administrative log of dispatched tasks.

### 📹 Classroom Submissions & Rubrics
* `POST /api/v1/submissions`: Upload 1–3 min video, 3-level student assessment (Beginner, Developing, Proficient), and anecdotal records.
* `GET /api/v1/submissions/my-history`: Teacher retrieves their submission log and Block Admin feedback.

### 🔍 Verification Panel & Scoped Monitoring
* `GET /api/v1/verifications/queue`: Scoped video verification panel (Block Admin restricted to Block; District Admin restricted to District; Super Admin statewide).
* `POST /api/v1/verifications/:id/review`: Block Admin approves/rejects video and gives pedagogical mentoring feedback.
* `GET /api/v1/verifications/statistics`: Aggregated completion rates and student outcome metrics.

### 🔌 Future Modules Registry
* `GET /api/v1/system/modules`: Dynamic discovery of active and future plug-in modules (*Numeracy*, *HPC Export*).

---

## 4. How to Run Locally

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Run the Development Server
```bash
npm run dev
# or
node src/server.js
```
The server will start at: `http://localhost:5000`

---

## 5. Adding New Modules in the Near Future
Read [FUTURE_MODULE_PLUGIN_GUIDE.md](file:///d:/Bhawani%20Works/Project%20All/Mobile%20APP%20Development/backend/src/modules/future_modules_guide/FUTURE_MODULE_PLUGIN_GUIDE.md) for step-by-step instructions on dropping in new academic subjects or features.
