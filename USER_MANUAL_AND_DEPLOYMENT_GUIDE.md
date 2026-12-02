# Kuzu Phonics Mobile Application & Governance Platform
## Digital User Manual, Cross-Platform (Android & Apple iPhone) Build Guide & Cloud Deployment Handbook (`MOD-06` & `MOD-07`)

**Initiating Authority:** District Institute of Education and Training (DIET) Gangtok, Education Department, Government of Sikkim  
**Mascot & Identity:** Kuzu (Snow Leopard) — Official Mascot of the 50th Statehood Celebration of Sikkim  
**Pedagogical Alignment:** NCF-FS 2022 (`C-10.1` & `C-10.3`), Four Blocks Model & Sikkim Contextualised Holistic Progress Card (HPC)

---

## 1. Cross-Platform Installation Guide: Android & Apple iPhone (iOS)

The Kuzu Phonics application is built on a unified **Hybrid PWA + Capacitor** architecture so it runs natively on **Android smartphones/tablets**, **Apple iPhones/iPads (iOS)**, and **Desktop Web Browsers** for administrative portals.

### 1.1 Installing on Apple iPhone / iPad (iOS)
Teachers and administrators using an Apple iPhone have two ways to install the app:
1. **Instant iOS Home Screen WebApp (Zero App Store Wait):**
   - Open **Safari** on your iPhone and navigate to the Kuzu Phonics server URL (e.g., `http://<server-ip>:5000`).
   - Tap the **Share** button (`⬆`) at the bottom of Safari and tap **"Add to Home Screen"**.
   - Kuzu Phonics installs onto the iPhone Home Screen with the official Kuzu Snow Leopard icon, full-screen standalone display, iPhone Dynamic Island/Notch safe-area support, inline video hotspots, and offline Service Worker storage.
2. **Native iOS IPA via Capacitor & Xcode (macOS):**
   ```bash
   npm install
   npm run cap:add:ios
   npm run cap:sync
   npm run cap:open:ios
   ```
   - In Xcode, select your Apple Developer Team under *Signing & Capabilities* and archive/deploy to iPhone devices or TestFlight.

### 1.2 Installing on Android Smartphones (Android 9.0 to 15.0)
1. **Instant Android Install (PWA / Chrome):**
   - Open Chrome on Android, visit the Kuzu Phonics URL, and tap **"Install App / Add to Home Screen"**.
2. **Compiling Production Android APK via Capacitor:**
   ```bash
   npm install
   npm run cap:add:android
   npm run cap:sync
   npm run cap:open:android
   ```
   - In Android Studio, select **Build → Build Bundle(s) / APK(s) → Build APK(s)** to generate the signed `.apk` for distribution during DIET Gangtok workshops.

---

## 2. Role-Wise Digital User Manual (`MOD-07`)

### 2.1 Primary Teachers (`Class LKG` & `Class UKG`)
* **Default Demo Logins:**
  - `teacher.lkg@sikkim.gov.in` (Password: `Kuzu@123`) — *Ms. Anjali Rai (LKG, GPS Deorali, Gangtok Block)*
  - `teacher.ukg@sikkim.gov.in` (Password: `Kuzu@123`) — *Mr. Pemba Sherpa (UKG, GPS Deorali, Gangtok Block)*
  - `teacher.namchi.lkg@sikkim.gov.in` (Password: `Kuzu@123`) — *Smt. Karma Bhutia (LKG, GPS Namchi Central)*

#### Step-by-Step Classroom Workflow:
1. **Stage 1 & 2 — On-Site DIET Training QR Verification:**
   - Tap **`📲 Scan DIET Training QR / Onboard`** on the Teacher Dashboard (or **`QR Onboard`** in the bottom navigation bar).
   - Select your **11-Digit School UDISE Code**, choose **Class LKG** or **Class UKG**, and scan the dynamic QR code (`DIET_GTK_QR_TOKEN_VERIFIED_2026`).
   - New teachers attending training can register on the spot in the same modal and immediately receive their grade's assigned tasks.
2. **15-Minute Daily Phonics Drill Timer:**
   - Tap **`⏱️ 15:00 Daily Drill Timer (Start)`** at the start of your phonics session. In accordance with NCF-FS 2022, daily phonics drills are kept to 10–15 minutes to prevent cognitive fatigue.
3. **Studio Phoneme Reference (All 44 Sounds) & Kuzu Song:**
   - Filter across **All 44, Short Vowels (6), Long Vowels (5), Consonants (20), Digraphs (7), and Diphthongs & R (6)**.
   - Tap any phoneme chip (e.g., `/s/`, `/æ/`, `/tʃ/`) to hear the studio sound + spoken sample word, and view the **Mouth Guidance** and **Kuzu Mascot Gesture**.
   - Tap the gold **`▶`** button to play the **Official Kuzu Phonics Song**.
4. **Executing Assigned Phonics Tasks & Interactive Reference Videos:**
   - Tap any assigned task card to open the **Task Detail Modal**.
   - Watch the **DIET Gangtok Model Video**: tap the glowing **Hotspot Chips** (`🔊 Phoneme /s/`, `🐢 Short /a/ Articulation`, `❓ Checkpoint`) to jump to key timestamps, activate **`🐢 0.5x Slow-Mo`** mouth articulation, and answer self-check prompts.
5. **Recording Classroom Video & 85% On-Device Compression (`MOD-02`):**
   - Tap **`🔴 Record Classroom Video`** (or **`📁 Choose Video`**) to capture 1–3 minutes of student demonstration.
   - The H.264 compression pipeline reduces raw video size by **85%** (`~88 MB ➔ ~12.4 MB`) for smooth upload over weak mountain networks.
6. **Method 1 & Method 2 Student Assessment (NCF-FS 2022 / Sikkim HPC):**
   - **Method 1 (Weekly 5–6 Student Checklist):** Tap **`Beginner`**, **`Developing`**, or **`Proficient`** next to each observed student (`Tenzin Norbu`, `Aarav Chettri`, etc.). The aggregate class rubric counters update automatically.
   - **Method 2 (Student Portfolio & Worksheet Photos):** Tap **`📷 Capture Worksheet Photo`** to attach geotagged, timestamped photos of student notebooks or chalkboard work.
   - Fill in the **Digital Anecdotal Record** (*"What happened?"* and *"Actionable Next Steps"*) and tap **`🚀 Submit Video, HPC Rubric & Portfolio to Block Admin`**.
7. **Mountain Offline Mode (`MOD-03`):**
   - If internet is unavailable in a remote mountain school, submissions are safely stored in the local encrypted queue (`💾 Offline Queue Active`) and automatically delta-synced when connectivity returns.

---

### 2.2 Block Admins (`BRCC` — Grassroots Verification & Mentoring)
* **Default Demo Logins:**
  - `block.gangtok@sikkim.gov.in` (Password: `Kuzu@123`) — *Smt. D. Lepcha (Gangtok Block)*
  - `block.namchi@sikkim.gov.in` (Password: `Kuzu@123`) — *Shri B. Sharma (Namchi Block)*
* **Key Capabilities:**
  - **Strict Block Scope:** View only schools and teachers inside your assigned Block (horizontal isolation prevents viewing other blocks).
  - **Video & HPC Verification Queue:** Click **`🔍 Inspect Video, Student HPC & Submit Review`** to watch the teacher's classroom video, inspect individual student HPC grades and geotagged portfolio photos, enter constructive mentoring feedback, and click **`✅ Approve (Verified)`** or **`🔄 Request Revision`**.
  - **Block CSV Export:** Click **`📥 Export Block HPC CSV`** to download the block compliance spreadsheet.

---

### 2.3 District Admins (`Joint Directors` — District Oversight)
* **Default Demo Logins:**
  - `district.gangtok@sikkim.gov.in` — *Shri T. Bhutia (Gangtok District)*
  - `district.namchi@sikkim.gov.in` — *Smt. R. Pradhan (Namchi District)*
  - `district.mangan@sikkim.gov.in` — *Shri K. Subba (Mangan District)*
* **Key Capabilities:**
  - **Strict District Scope:** Monitor comparative block performance, school enrollment, and submission streams across your assigned District.
  - **District CSV Export:** Click **`📥 Export District HPC CSV`** for district-level SCERT reporting.

---

### 2.4 Super Admin (`DIET Gangtok` — Statewide Apex Authority)
* **Default Demo Login:**
  - `diet.superadmin@sikkim.gov.in` (Password: `Kuzu@123`) — *Dr. P. Sharma (DIET Gangtok)*
* **Key Capabilities:**
  - **Unrestricted 6-District Control:** Inspect all 6 districts (*Gangtok, Namchi, Mangan, Gyalshing, Soreng, Pakyong*), all blocks, schools, and teachers.
  - **Direct Task Allocator (`➕ Assign Phonics Task`):** Push weekly phonics activities, model video URLs, YouTube references, facilitation scripts, and deadlines directly to registered teachers statewide or filtered by Grade (`LKG` / `UKG` / `BOTH`) or District.
  - **Dynamic Training QR Generator (`📲 Generate Training QR`):** Generate fresh session QR tokens for in-person DIET Gangtok workshops.
  - **Plug-and-Play Module Registry (`Modules` tab):** Enable or disable expansion modules (`Kuzu Ganit Numeracy`, `Class 1–3 FLN Expansion`, `HPC 360 Export`) without code changes.
  - **Statewide SCERT / HPC Report (`📥 Export Statewide SCERT / HPC CSV`):** Download the complete statewide compliance & student rubric dataset.

---

## 3. Server & Cloud Deployment Commands (`MOD-06`)

### 3.1 Running Locally (Node.js)
```bash
# 1. Seed / reset the persistent database (backend/data/kuzu_store.json)
npm run seed

# 2. Start the server on http://localhost:5000
npm start

# 3. Run the automated E2E & 4-Tier RBAC verification suite
node backend/tests/e2e_verify.js
```

### 3.2 Deploying with Docker Compose (Sikkim SDC / Linux VPS)
```bash
docker compose up -d --build
```
This launches both **PostgreSQL 16 Enterprise** (automatically applying `backend/src/database/schema.sql` with Row-Level Security) and the **Kuzu Phonics Platform Server** on port `5000`.

