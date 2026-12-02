# EXPRESSION OF INTEREST (EOI)

## Turnkey Design, Development, Cloud Deployment, and Technical Support of the Statewide Kuzu Phonics Mobile Application & Multi-Tier Governance Platform for DIET Gangtok (Full-Scale Statewide Implementation)

---

### Document Overview & Metadata

| Field | Project & Tender Details |
| :--- | :--- |
| **Project Title** | Statewide Kuzu Phonics Mobile Application & Hierarchical Learning Governance Platform |
| **Initiating Authority** | District Institute of Education and Training (DIET) Gangtok, Education Department, Government of Sikkim |
| **Program Mascot & Identity** | Kuzu (Snow Leopard) — Official Mascot of the 50th Statehood Celebration of Sikkim |
| **Project Classification** | **Permanent Statewide Production System** (Post-Pilot Full-Scale Implementation across Sikkim) |
| **Target Beneficiaries** | Early Childhood Literacy: All LKG & UKG Teachers, Students, Block & District Educational Administrators, DIET Master Trainers |
| **Submission Category** | Technical Expression of Interest (EOI), System Architecture & Itemized Turnkey Development Costing |
| **Document Ref. Number** | `EOI-DIET-GTK-KP-2026-V3.0 (Revised Commercial Submission)` |
| **Core Architecture** | Multi-Tier Cascading Role-Based Access Control (RBAC): Super Admin (DIET Gangtok) → District Admins → Block Admins → Teachers (LKG & UKG) |
| **Core Operational Paradigm** | Super Admin Direct Task Assignment to Registered Teachers + Scoped Monitoring by Upper Hierarchy |
| **Key Operational Engine** | Teacher Onboarding at Training, Direct Phonics Task Assignment, In-App Video Uploads, Verification Panel & Offline Sync |
| **Pedagogical Framework** | National Curriculum Framework for Foundational Stage (NCF-FS 2022: C-10.1 & C-10.3), Four Blocks Model & Sikkim HPC |
| **Commercial Envelope** | **INR ₹ 5,50,000 (Rupees Five Lakhs Fifty Thousand Only)** — Turnkey Fixed Price |
| **Submission Date** | November 2026 |
| **Submitted By** | `[Bidder / Technology Partner / Agency Name]` |
| **Submitted To** | The Principal / Evaluation Committee, District Institute of Education and Training (DIET) Gangtok |

---

## 1. Formal Letter of Submission

**To:**  
The Principal / Evaluation & Procurement Committee  
District Institute of Education and Training (DIET) Gangtok  
Education Department, Government of Sikkim  
Gangtok, Sikkim – 737101  

**Subject:** *Submission of Expression of Interest (EOI) for the Turnkey Design, Development, Cloud Deployment, Video Streaming Pipeline, and Technical Maintenance of the Statewide Kuzu Phonics Mobile Application & Multi-Tier Governance Platform (Full-Scale Statewide Implementation with Itemized Commercial Costing)*

**Respected Sir / Madam,**

We are honored to submit our formal Expression of Interest (EOI) to partner with the **District Institute of Education and Training (DIET) Gangtok** as your dedicated Technology Solution Provider for the design, development, cloud infrastructure setup, and operational support of the permanent, statewide **Kuzu Phonics Mobile Application and Administrative Governance Platform**.

Foundational literacy in early childhood education—specifically for Lower Kindergarten (LKG) and Upper Kindergarten (UKG)—forms the bedrock of all future learning in Sikkim, where English is the medium of instruction (R1). DIET Gangtok has already successfully designed, piloted, and concluded the initial **Kuzu Phonics Pilot Project (July–November 2026)**, proving beyond doubt the pedagogical impact of systematic phonological awareness and synthetic phonics. 

With the pilot phase now successfully concluded, DIET Gangtok and the Education Department are moving decisively to **full-scale statewide adoption**. Kuzu Phonics is no longer an experiment or pilot—it is being established as the permanent foundational literacy platform across all government schools in Sikkim.

Our proposed solution directly provides the complete digital ecosystem required post-training:
1. **On-Site App Registration**: Rapid on-site mobile onboarding of two teachers per school (one LKG and one UKG) during DIET Gangtok training workshops.
2. **Direct Task Assignment by Super Admin**: Centralized dispatch enabling the Super Admin at DIET Gangtok to directly push daily/weekly phonics activities and assessment mandates to registered teachers' mobile apps statewide or filtered by grade/district.
3. **Classroom Video Upload Engine**: In-app recording and bandwidth-optimized uploading of classroom activity videos demonstrating authentic classroom delivery.
4. **Scoped Hierarchical Monitoring**: Dedicated supervisory consoles for Block and District Admins to monitor, verify, and mentor schools strictly within their jurisdictional scope.
5. **Offline-First Resilience**: Robust local caching guaranteeing uninterrupted operation in remote hill schools with limited or zero cellular connectivity.

In direct alignment with your requirements, this EOI includes an exhaustive technical proposal, architectural schema, workflow breakdown, risk mitigation matrix, and a transparent, itemized **App Development and Deployment Costing (Commercial Estimate)** covering turnkey software development, cloud infrastructure sizing, and comprehensive 1-year maintenance.

Respectfully submitted,

---
*(Authorized Signatory)*  
**[Name of Authorized Representative]**  
**[Designation / Title]**  
**[Company / Agency Name]**  
**[Official Email | Telephone | Corporate Address]**  
*(Corporate Seal / Stamp)*

---

## 2. Executive Summary & Background

The **Kuzu Phonics** initiative, conceived and led by **DIET Gangtok** (Education Department, Government of Sikkim), is the definitive foundational literacy program designed to instill robust phonological awareness and synthetic phonics skills among early learners across Sikkim. English serves as the medium of instruction (R1) across Sikkim schools, making early phonetic mastery an indispensable prerequisite for reading comprehension, oral fluency, and general academic competence.

The program adopts **Kuzu (the Snow Leopard)**, the official mascot of the 50th Statehood Celebration of Sikkim, symbolizing cultural pride, ecological awareness, resilience, and joyful learning for young children.

> [!IMPORTANT]
> **Transitioning from Pilot Success to Statewide Implementation**  
> The initial 2026 pilot project proved that 10–15 minutes of structured daily phonics activities creates dramatic gains in early reading decoding. However, running a statewide program across all 6 districts (Gangtok, Pakyong, Namchi, Gyalshing, Soreng, Mangan) and hundreds of schools without dedicated digital infrastructure is impossible. With the pilot successfully completed, DIET Gangtok is establishing Kuzu Phonics as an institutionalized, permanent statewide program. The proposed mobile application and cloud platform serves as the central operational backbone—empowering Super Admin to directly assign ongoing curriculum tasks to thousands of registered teachers, receiving verified classroom video evidence, and enabling Block and District administrators to monitor schools within their jurisdiction.

### The Four Pillars of the Proposed Statewide Solution

```mermaid
graph TD
    classDef super fill:#1A365D,stroke:#0F2942,stroke-width:2px,color:#fff;
    classDef district fill:#2B6CB0,stroke:#1A365D,stroke-width:2px,color:#fff;
    classDef block fill:#3182CE,stroke:#2B6CB0,stroke-width:2px,color:#fff;
    classDef teacher fill:#2F855A,stroke:#22543D,stroke-width:1.5px,color:#fff;

    SA["SUPER ADMIN<br/>(DIET Gangtok / State Authority)"]:::super

    D1["District 1 Admin<br/>(e.g., Gangtok)"]:::district
    D2["District 2 Admin<br/>(e.g., Pakyong)"]:::district
    D3["District 3 Admin<br/>(e.g., Namchi)"]:::district
    DN["District N Admin<br/>(Gyalshing, Soreng, Mangan)"]:::district

    SA --> D1
    SA --> D2
    SA --> D3
    SA -.-> DN

    B1["Block Admin (District 1)"]:::block
    B2["Block Admin (District 2)"]:::block
    B3["Block Admin (District 3)"]:::block

    D1 --> B1
    D2 --> B2
    D3 --> B3

    subgraph D1_Blocks ["District 1 Schools & Teachers"]
        direction TB
        S1["School 1"]
        S2["School 2"]
        SN["School N"]

        T1_LKG["LKG Teacher (Registered)"]:::teacher
        T1_UKG["UKG Teacher (Registered)"]:::teacher

        S1 --- T1_LKG
        S1 --- T1_UKG

        T2_LKG["LKG Teacher (Registered)"]:::teacher
        T2_UKG["UKG Teacher (Registered)"]:::teacher
        S2 --- T2_LKG
        S2 --- T2_UKG
    end

    B1 --> S1
    B1 --> S2
    B1 --> SN
```

1. **Hierarchical Multi-Tier RBAC**: Strictly enforces the governance structure (Super Admin → District Admins → Block Admins → LKG & UKG Teachers) with descending visibility and complete horizontal tenant isolation.
2. **Direct Task Assignment Engine**: Super Admin can directly assign tasks, weekly phonics activities, and assessment schedules directly to registered teachers' mobile app feeds across the entire state or filtered by grade/district.
3. **Bandwidth-Optimized Video Evidence**: Lightweight on-device video recording and compression engine (reducing 100MB files to ~10–15MB) allowing teachers to submit classroom demonstration videos even over 2G/3G networks.
4. **Offline-First Hill-Terrain Architecture**: Fully functional offline SQLite database enabling audio playback, activity planning, and assessment recording without active cellular coverage, with silent cloud delta-synchronization.

---

## 3. Pedagogical Heritage: Transitioning the Proven Pilot Curriculum into a Statewide Annual Learning Platform

The guidelines tested during the 2026 pilot project established a scientifically rigorous, activity-oriented pedagogy aligned with the National Curriculum Framework for Foundational Stage (NCF-FS 2022) and the Language and Literacy Programme (LLP). For this full-scale statewide future project, the mobile app digitally formalizes and expands this framework into a repeatable annual teaching engine:

### 3.1 Core Pedagogical Principles Embedded in the App
- **Short, Daily Focused Drills (10–15 Mins)**: Phonics instruction is strictly restricted to 10–15 minutes daily. The mobile app incorporates an intuitive countdown timer and quick-step micro-lesson format to prevent cognitive overload.
- **Tri-Partite Phonics Methodology**: Incorporates Synthetic Phonics (pre-determined sequence of 44 English phonemes and symbols), Analytic Phonics (noticing sound patterns in known words like *cat*, *cap*, *can*), and Incidental Phonics (contextual spelling support during reading/writing).
- **Four Blocks Model of Literacy**: Seamlessly connects phonics with oral language development, vocabulary, reading comprehension, and writing, as recommended in NCF-FS 2022.
- **Integrated Audio & Song Player**: Integrates high-definition pronunciation audio for the 44 English phonemes, native audio chants, and the official Kuzu Phonics Song directly inside the app to eliminate reliance on external streaming in the classroom.

### 3.2 Digitized Monthly Curricular Progression (July – November)

| Month | Learning Outcomes & Competencies | Phonics Skills & Core Content | Classroom Activities (Video Submission Targets) |
| :--- | :--- | :--- | :--- |
| **July**<br/>*(Foundations & Sounds)* | • Recognises letters Aa-Zz & sounds<br/>• Isolates initial sounds in words<br/>• Distinguishes environmental sounds<br/>• Breaks words into syllables (up to 2)<br/>• Repeats tongue twisters (alliteration)<br/>• Blends & segments simple words<br/>*(NCF-FS C-10.1, C-10.3)* | • 26 letters & phonemes (Aa-Zz)<br/>• Oral/written initial sound isolation<br/>• Environmental listening (5-6 sounds)<br/>• Syllables (clapping, clicking, stomping)<br/>• Alliterative repeating sounds<br/>• Oral blending & segmenting | 1. Phonics Song & Alphabet Chart Drill<br/>2. Letter Sound Hop (chalk floor game)<br/>3. Sound Treasure Hunt (classroom objects)<br/>4. Quick-Quick Clapping game<br/>5. Guess the Sound & Imitation<br/>6. Race Car Blending (toy car movement)<br/>7. Robot Talk (staccato phoneme blending)<br/>8. Break It Down oral segmenting |
| **August**<br/>*(Rhyming & CVC Words)* | • Identifies & produces rhyming words<br/>• Isolates initial & final sounds<br/>• Reads & writes short vowel CVC words<br/>• Segments onset & rime<br/>• Distinguishes short vs. long vowels<br/>• Reads/writes 2-letter blends | • Rhyming word pairs & families<br/>• Initial and final phoneme isolation<br/>• Short vowels (a, e, i, o, u)<br/>• CVC word patterns & onset-rime<br/>• Silent 'e' rule (*cap-cape*, *hop-hope*)<br/>• Two-letter blends (*bl, br, cl, cr, fl, fr, gl, gr, pl, pr, sc, sk, sl, sm, sn, sp, st, sw, tr*) | 1. Rhyming Circle (musical ball pass)<br/>2. Picture-word rhyme matching cards<br/>3. Mystery Bag (object picking & sound isolation)<br/>4. Word Family Sort (e.g., -at vs. -et boxes)<br/>5. Word Joins (onset + rime: c + at = cat)<br/>6. Vowel Change Drill (CVC + silent 'e')<br/>7. Blend and Read flashcards<br/>8. Blend Word Sort & tongue twister drills |
| **September**<br/>*(Complex Blends & Digraphs)* | • Reads & writes 3-letter blends<br/>• Reads & writes common digraphs<br/>• Blends multi-consonant clusters<br/>• Demonstrates rapid word decoding | • Three-letter blends: *str, spl, spr, scr, shr, thr*<br/>• Common digraphs (beginning & ending): *sh, ch, th, wh, ph, ck, ng* (*ship, fish, chair, thumb, whale, duck, king*) | 1. Blend Hunt (finding hidden cards in room)<br/>2. 3-Letter Word Joins (str + ing = string)<br/>3. Spin and Say (rotary digraph spinner TLM)<br/>4. Digraph Bingo (crossing out matching cards)<br/>5. Guess the Digraph (missing letter worksheets)<br/>6. Digraph Beanbag Toss |
| **October / November**<br/>*(Phoneme Manipulation & Mastery)* | • Manipulates individual phonemes<br/>• Adds, deletes & substitutes sounds<br/>• Rapid decoding of CVC ladders<br/>• Independent reading & writing fluency | • Phoneme addition (*at → cat*)<br/>• Phoneme deletion (*cat → at*)<br/>• Phoneme substitution (*cat → hat → hot*)<br/>• CVC Word chains & word ladders | 1. Phoneme Manipulation Drill (oral/chalkboard)<br/>2. Rime Flips / Spins (rotary CVC wheel TLM)<br/>3. Word Ladder Worksheets (letter change: *cat → bat → bag → rag*)<br/>4. Student Portfolio Presentations |

### 3.3 Digital Transformation of the Assessment Framework
1. **Method 1: Continuous Observation & Digital Checklists**: In accordance with pilot guidelines, teachers observe 5–6 students each week. The app provides a one-tap Digital Checklist evaluating students on the official 3-level rubrics mandated by NCF-SE 2023 and the Sikkim Contextualised Holistic Progress Card (HPC):
   - **Beginner**: Participates in the activity with support.
   - **Developing**: Participates in the activity with occasional support.
   - **Proficient**: Participates in the activity independently.
2. **Digital Anecdotal Records**: Replaces loose paper logs with a structured digital form capturing: Student Name, Assessment Date, Phonics Skill, Specific Observation ("What happened?"), and Actionable Next Steps.
3. **Method 2: Student Portfolio & Written Work Capture**: Teachers photograph student worksheets, chalkboard tasks, and notebook portfolios. Photos are geotagged, timestamped, and linked to student profiles for parental review and head teacher inspection.

---

## 4. Administrative Hierarchy & Cascading RBAC Architecture

The operational hierarchy strictly mirrors the organizational structure of education governance in Sikkim, enforcing multi-tenant cascading Role-Based Access Control (RBAC) with a specialized dual-flow paradigm:
1. **Direct Top-Down Task Assignment**: The **Super Admin** (DIET Gangtok) has centralized authority to directly assign phonics tasks and classroom activities to registered teachers statewide, by district, by block, or by grade cohort (LKG vs. UKG).
2. **Scoped Upward Monitoring**: Every administrative level in the upper hierarchy (Super Admin, District Admins, Block Admins) has real-time supervisory dashboards to view, track, inspect, and evaluate teacher activities **strictly within their jurisdictional scope**.

> [!NOTE]
> **Core Architectural Governance Principle**
> - **Direct Task Assignment**: Super Admin assigns phonics tasks directly to registered teachers' mobile app feeds without administrative bottlenecks.
> - **Scoped Hierarchical Monitoring**:
>   - **Super Admin**: State-wide scope (all 6 districts, all blocks, schools, and teachers).
>   - **District Admin**: District scope (all child blocks, schools, and teachers in assigned district).
>   - **Block Admin**: Block scope (all schools, LKG teachers, and UKG teachers in assigned block).
>   - **Horizontal Isolation**: District 1 cannot access District 2; Block 1 cannot access Block 2.

| Hierarchical Tier | Primary Role & Scope | Task Assignment & Management Capabilities | Scoped Monitoring & Visibility Boundaries |
| :--- | :--- | :--- | :--- |
| **Super Admin**<br/>*(DIET Gangtok)* | Central Program Leadership & State Governance<br/>*(State-Wide Scope)* | • Direct task & activity assignment to all registered teachers statewide<br/>• Filter assignments by Grade (LKG vs. UKG), District, Block, or Cohort<br/>• Configure master pilot curriculum & scheduling rules<br/>• Create/manage District Admin accounts & training session QR codes | • 100% unrestricted global visibility across all 6 districts, all blocks, schools, and teachers<br/>• State-wide compliance dashboards, master video repository, and SCERT export tools |
| **District Admin**<br/>*(Districts 1..N)* | District Oversight & Block Coordination<br/>*(District-Wide Scope)* | • Issue district-level academic circulars & training notifications<br/>• Onboard and manage Block Admin accounts within assigned district<br/>• Allocate district training quotas & monitor block participation | • Strictly restricted to assigned District (e.g. Gangtok, Pakyong, Namchi)<br/>• View and monitor all teacher activities, submission rates, and videos within own district<br/>• ZERO visibility into peer districts (District 1 cannot view District 2) |
| **Block Admin**<br/>*(Blocks 1..N)* | Grassroots Verification & Mentoring<br/>*(Block-Wide Scope)* | • Verify teacher registration post-DIET training sessions<br/>• Manage school profiles & teacher assignments within the block<br/>• Provide pedagogical feedback (voice/text) on submitted videos | • Strictly restricted to schools within the assigned Block<br/>• Daily Video Verification Panel: view, approve, or request re-submission of teacher videos<br/>• Track real-time school compliance and flag inactive teachers in the block<br/>• ZERO visibility into adjacent blocks (Block 1 cannot view Block 2) |
| **Teachers**<br/>*(LKG & UKG per School)* | Classroom Instruction & Evidence Submission<br/>*(Classroom Scope)* | • Receive direct task assignments pushed by Super Admin<br/>• Deliver 10-15 min daily phonics activities as per pilot guidelines<br/>• In-app video recording & compressed upload of student activities<br/>• Mark weekly student HPC checklists & anecdotal observation notes | • Restricted strictly to assigned classroom, registered students, and task feeds<br/>• ZERO access to administrative controls, other schools, or peer teachers' private submissions |

### Technical Tenancy Enforcement
- **Materialized Pathing**: Every database entity carries an immutable path string, e.g., `/dist_gangtok/blk_east/sch_240101/usr_tchr_lkg_12`. Database queries enforce prefix matching automatically via JWT session claims.
- **Database Engine-Level RLS**: PostgreSQL Row-Level Security ensures that even if an unauthorized API call is attempted with modified parameters, the database engine itself rejects rows outside the caller's organizational boundary.

---

## 5. Post-Training Operational Workflow & Classroom Video Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor DIET as Super Admin (DIET Gangtok)
    actor DA as District Admin (District Scope)
    actor BA as Block Admin (Block Scope)
    actor T as Registered Teachers (LKG / UKG)

    Note over DIET,T: 1. Training & On-Site App Registration
    DIET->>T: Conduct Kuzu Phonics Training (2 Teachers/School: 1 LKG + 1 UKG)
    T->>T: Install App, Enter School UDISE & Role (LKG or UKG)
    DIET->>T: Project Session QR Code / Training Verification Key
    T->>DIET: Scan QR Code; System marks Teacher as "Trained & Registered"

    Note over DIET,T: 2. Direct Task Assignment by Super Admin
    DIET->>T: Super Admin DIRECTLY assigns Phonics Task to Registered Teachers<br/>(Targeted State-wide, by District, by Block, or by Grade: LKG vs UKG)
    T->>T: Teachers receive instant push notification & 10-15 min Lesson Guide

    Note over T: 3. Classroom Execution & Evidence Capture
    T->>T: Conduct 10-15 min activity with students in school
    T->>T: In-App Camera records 1-3 min video of activity
    T->>T: Local FFmpeg compresses video on-device (100MB -> 10MB)
    T->>T: Fill 3-Level HPC Checklist (Beginner, Developing, Proficient)
    T->>BA: Sync video & checklists to cloud (Immediate or Offline Queue)

    Note over BA,DIET: 4. Scoped Monitoring & Review by Upper Hierarchy
    BA->>BA: Block Admin monitors Block Scope (Watches videos, marks Approved, gives voice/text feedback)
    DA->>DA: District Admin monitors District Scope (Tracks block completion %, spot-checks videos)
    DIET->>DIET: Super Admin monitors State Scope (Curates state video repository, views macro literacy metrics)
```

### Detailed Operational Stages
1. **Training Attendance & On-Site Registration**:
   - Each school sends exactly two teachers: one dedicated to Class LKG and one to Class UKG.
   - Teachers register via mobile app with School UDISE code, Block, District, and Grade assignment.
   - Instant verification occurs by scanning the DIET training session QR code.
2. **Direct Task Assignment by Super Admin**:
   - The Super Admin at DIET Gangtok has central authority to push assignments directly to registered teachers' mobile apps.
   - Assignments can be dispatched statewide or targeted by Grade (LKG vs. UKG), District, or Block.
   - Teachers receive lesson objective, step-by-step 10–15 min script, required TLMs, and **Interactive Reference Videos** (model classroom demos with clickable phoneme hotspots, slow-mo mouth articulation, in-video checkpoints, and offline pre-caching).
3. **Classroom Execution & Bandwidth-Optimized Video Upload**:
   - Teacher uses the in-app camera to record a 1–3 minute video of student engagement.
   - Embedded FFmpeg transcode engine compresses video on the device by 85% (100MB → 10–15MB).
   - If offline, the submission enters an encrypted local SQLite queue and automatically syncs when network is available.
4. **Scoped Hierarchical Monitoring by Upper Hierarchy**:
   - **Block Admin**: Reviews videos and student checklists submitted by teachers in their block; provides pedagogical mentoring and approval.
   - **District Admin**: Monitors teacher activity rates, block performance comparisons, and compliance across all blocks in the district.
   - **Super Admin**: Evaluates statewide adoption, tracks student proficiency progress, and builds a centralized digital library of exemplary classroom practices.

---

## 6. Technical Architecture & Technology Stack

| Layer | Selected Technology | Technical Rationale for Sikkim Educational Deployment |
| :--- | :--- | :--- |
| **Mobile Application** | Flutter 3.x (Dart) | Single codebase delivering native 60fps performance on Android & iOS; smooth execution on budget devices (2GB RAM, Android 9+); robust hardware integration for audio/video. |
| **Local Offline Storage** | SQLite / WatermelonDB + Encrypted SharedPrefs | Zero-latency local relational caching; AES-256 encryption securing student data; reliable delta-sync logging. |
| **Client Video Processing** | FFmpeg Mobile Core (H.264 / AAC) | On-device video compression reducing file sizes by up to 85% before cloud transmission; automated video poster thumbnail generation. |
| **Backend Microservices** | Node.js (NestJS) / Python (FastAPI) | High-throughput asynchronous event-driven architecture capable of 5,000+ RPS; clean modular domain boundaries. |
| **Database & Cache** | PostgreSQL 16 Enterprise + Redis | ACID relational integrity, native JSONB support, and database-level Row-Level Security (RLS); Redis handles session caching and rate-limiting. |
| **Cloud Storage & CDN** | AWS S3 / Azure Blob + CloudFront CDN | Secure media storage with automated lifecycle policies; edge caching for low-latency video streaming; pre-signed time-limited access URLs. |
| **Security & Compliance** | TLS 1.3, JWT, OWASP Mobile, DPDP Act 2023 | Compliant with India's Digital Personal Data Protection Act 2023; role-scoped bearer tokens; zero third-party commercial trackers. |

---

### 6.1 Future-Proof Modular Architecture & Plug-and-Play Extensibility

A foundational design imperative of the Kuzu platform is **Future-Proof Modular Extensibility** (*Open-Closed Principle: open for extension, closed for modification*). Rather than building a monolithic single-purpose app, the entire system is architected as decoupled, independent domain modules. This guarantees that DIET Gangtok and the Education Department can effortlessly plug in new academic subjects, additional grade levels, or specialized governance tools in the future without refactoring existing code or disrupting active school operations:

| Architectural Layer | Modularity Design Pattern | Future Expansion Capability & Near-Future Use Cases |
| :--- | :--- | :--- |
| **Backend Domain Decoupling**<br/>*(Clean Architecture)* | Modular Monolith / Domain-Driven Design (DDD) | • Every functional capability lives in an isolated domain module (`auth`, `phonics`, `tasks`, `rubrics`, `verifications`).<br/>• Adding a future module (e.g., *Numeracy / Math* or *Class 1–3 FLN*) simply requires adding a new domain folder with its own routes, without touching existing phonics logic.<br/>• Event-driven hooks (`onTaskSubmitted`, `onVideoVerified`) allow future notification or analytics services to subscribe seamlessly. |
| **Database Schema Agility**<br/>*(PostgreSQL 16)* | Universal Core Entities + Polymorphic JSONB Schemas | • Core entities (*Districts*, *Blocks*, *Schools*, *Teachers*, *Students*) are universal and grade-agnostic.<br/>• Task definitions and evaluation rubrics utilize structured JSONB payloads, allowing new activity types, interactive formats, or HPC grading criteria to be introduced instantly with zero database migrations.<br/>• Schema namespacing ensures new subject databases can be isolated safely. |
| **Mobile App Feature Architecture**<br/>*(Flutter)* | Feature-First Clean Architecture<br/>*(Bloc / Riverpod State)* | • Mobile codebase is partitioned into self-contained feature packages (`features/phonics`, `features/video`, `features/assessment`).<br/>• **Dynamic Module Registry**: The teacher's home grid dynamically displays modules enabled for their profile via backend feature flags (e.g., adding a *Numeracy* or *Storytelling* card).<br/>• Shared core services (offline SQLite, media compression, network sync) serve all current and future modules. |
| **Administrative Extensibility**<br/>*(Web Portals)* | Dynamic Role-Permission Navigation & Micro-Frontends | • Admin portal sidebars render dynamically based on active module permissions in the database.<br/>• When DIET Gangtok activates a new module, its monitoring dashboard, verification panel, and reporting tools automatically populate in the navigation menu for authorized personnel. |

> [!TIP]
> **Pre-Planned Future Expansion Modules (Plug-and-Play Ready):**
> 1. **Foundational Numeracy Module ('Kuzu Ganit')**: Counting, number sense, and math manipulatives using the exact same video & rubric pipeline.
> 2. **Primary School Grade Expansion**: Seamless upward scaling to Class 1, Class 2, and Class 3 FLN roadmaps.
> 3. **Holistic Progress Card (HPC) PDF Generator**: Automated 360-degree student report cards compliant with NCF-FS / CBSE guidelines.
> 4. **Live Virtual Mentoring & Masterclass Clinic**: Direct video consultation between DIET Master Trainers and remote rural teachers.
> 5. **Automated AI Pronunciation & Voice Assessor**: Local speech recognition for immediate student phoneme evaluation.

---

## 7. Turnkey App Development Costing & Commercial Proposal (Budget: ₹ 5.50 Lakhs)

To deliver a robust, enterprise-grade, statewide digital governance and instructional platform within the revised financial envelope of **₹ 5,50,000 (Rupees Five Lakhs Fifty Thousand Only)**, our engineering strategy encompasses complete turnkey software development, deep mountain-terrain offline synchronization, on-device video optimization, full 4-tier hierarchical governance, integrated Holistic Progress Card (HPC) reporting, security hardening, capacity building, and an extended 1-year (12-month) comprehensive support and maintenance agreement. This delivers 100% of the functional, pedagogical, and administrative requirements mandated by DIET Gangtok and the Education Department, Government of Sikkim.

### 7.1 Itemized Module-by-Module Development Costing

| Module Ref | Functional Module & Scope Description | Development Methodology | Commercial Cost (INR ₹) |
| :--- | :--- | :--- | :---: |
| **MOD-01** | **Cross-Platform Mobile Application (Class LKG & UKG Teachers)**<br/>• Teacher registration, school UDISE & training QR verification<br/>• Grade-tailored (LKG & UKG) weekly phonics activity roadmaps (centrally assigned by DIET Gangtok, followed & executed by teachers)<br/>• Interactive Reference Videos: Model teaching demos with clickable phoneme audio hotspots, slow-mo mouth articulation, in-video checkpoints & offline pre-caching<br/>• Integrated studio audio player for 44 phonemes & Kuzu Phonics Song<br/>• In-app camera, video recording sandbox (1-3 min) & preview<br/>• Digital 3-level assessment checklists (Beginner, Developing, Proficient)<br/>• Anecdotal record logger ('What happened?' & 'Next steps') & roll call<br/>• Geotagged student portfolio work and worksheet photo capture | Unified Cross-Platform Core<br/>*(Senior Mobile Engineers)* | **₹ 1,25,000** |
| **MOD-02** | **Client-Side Video Compression & Media Optimization Engine**<br/>• Embedded FFmpeg mobile transcoding pipeline on device (H.264 / AAC)<br/>• 85% bandwidth reduction algorithms (100MB raw video → 10–15MB)<br/>• Automatic video poster thumbnail generation & duration constraints<br/>• Audio track normalization for classroom acoustic clarity in hill schools | Embedded Media Core<br/>*(Mobile Media Specialist)* | **₹ 55,000** |
| **MOD-03** | **Offline-First SQLite Caching, Hill-Terrain Delta-Sync & Resumable Protocol**<br/>• Local encrypted SQLite database caching for remote mountain schools<br/>• Network state listener with automatic background retry daemon<br/>• Chunked resumable video upload protocol over weak 2G/3G/4G networks<br/>• Conflict-free event reconciliation when device returns online | SQLite / Delta Worker<br/>*(Mobile & DB Engineer)* | **₹ 60,000** |
| **MOD-04** | **Enterprise Cloud Backend Core API, Multi-Tier RBAC & Database Services**<br/>• High-throughput asynchronous FastAPI / Node.js REST microservices<br/>• PostgreSQL 16 schema with Row-Level Security (RLS) multi-tenancy<br/>• 4-tier cascading permission engine (Super Admin → District → Block → Teacher)<br/>• Direct Task Assignment API: Super Admin dispatches tasks directly to teachers<br/>• JWT token authentication, refresh flows, rate-limiting & audit logging | Containerized Backend<br/>*(Cloud Backend Architect)* | **₹ 95,000** |
| **MOD-05** | **Multi-Tier Web Administrative Portals & Direct Command Center**<br/>• Super Admin (DIET Gangtok) State Command Portal & Direct Task Allocator<br/>• Interactive Reference Video & Cue-Point Manager (upload model videos & map timestamps)<br/>• District Admin Monitoring & Comparative Block Dashboards (6 Districts)<br/>• Block Admin Video Verification Panel & School Compliance Tracker<br/>• Pedagogical feedback & text/voice mentoring interface<br/>• Automated Excel/PDF progress reports for SCERT & Samagra Shiksha | Responsive Web Portals<br/>*(Full-Stack Web Dev)* | **₹ 85,000** |
| **MOD-06** | **Integrated Foundation Modules: Holistic Progress Card (HPC) & Numeracy Readiness**<br/>• Automated 360-degree Student Holistic Progress Card (HPC) PDF Generator compliant with NCF-FS / Sikkim context<br/>• Plug-and-Play Foundational Numeracy ('Kuzu Ganit') early math manipulatives & activity framework<br/>• Scalable domain entity hooks for seamless future primary grade scaling (Classes 1–3) | Modular DDD Framework<br/>*(Full-Stack Architect)* | **₹ 50,000** |
| **MOD-07** | **System Testing, Security Hardening, DPDP Act Alignment & Deployment**<br/>• Real-device testing across entry-level Android smartphones (Android 9 to 15)<br/>• India Digital Personal Data Protection (DPDP) Act 2023 compliance & student privacy<br/>• Production APK compilation, code signing & Sikkim SDC / Cloud Docker deployment<br/>• SSL/TLS 1.3 encryption, secure pre-signed media URLs & OWASP Mobile hardening | QA, Security & DevOps<br/>*(Security Engineer)* | **₹ 40,000** |
| **MOD-08** | **Capacity Building, Bilingual User Manuals & 1-Year Comprehensive SLA Support**<br/>• Illustrated bilingual digital PDF User Guides (Teacher, Block, District, Super Admin in English & Nepali/Hindi)<br/>• In-person Master Trainer onboarding walkthrough at DIET Gangtok<br/>• 12 Months (1 Full Year) of post-launch comprehensive maintenance, server monitoring, bug fixes & technical helpdesk | Training & Support SLA<br/>*(Support Engineering)* | **₹ 40,000** |
| **TOTAL** | **Fixed-Price Turnkey Software Development & Comprehensive 1-Year SLA Support** | **Total Project Value** | **₹ 5,50,000** |

### 7.2 Commercial Summary & Budget Realignment

| Commercial Component | Financial Amount (INR ₹) | Notes & Terms |
| :--- | :---: | :--- |
| **Total Turnkey Software Development & Modules (MOD-01 to MOD-07)** | **₹ 5,10,000** | Fixed-price contract covering mobile app, cloud backend, web portals, HPC generator & deployment |
| **Capacity Building, Bilingual Manuals & 1-Year Support SLA (MOD-08)** | **₹ 40,000** | Comprehensive DIET handover, illustrated bilingual manuals & 12-month full maintenance SLA |
| **TOTAL CONTRACT VALUE (Turnkey Fixed Price)** | **₹ 5,50,000** | **Rupees Five Lakhs Fifty Thousand Only** (Enterprise Statewide Implementation for DIET Gangtok) |
| **GST Breakdown Option (If inclusive of 18% GST)** | **Base: ₹ 4,66,102<br/>GST: ₹ 83,898** | Total invoice value strictly capped at **₹ 5,50,000** (Rupees Five Lakhs Fifty Thousand All-Inclusive) |

### 7.3 Zero-Cost Government Cloud & Economical Hosting Options

To protect project finances, cloud infrastructure can be hosted at zero recurring cost through official state government channels, or on ultra-low-cost managed Linux VPS:

| Hosting Strategy | Platform & Sizing | Monthly Outlay | Annual Cost & Rationale |
| :--- | :--- | :---: | :---: |
| **Option A: Govt Cloud (Recommended)** | Sikkim State Data Centre (SDC) / NIC / MeghRaj (GI Cloud) | **₹ 0 / month** | **FREE**: Official government IT infrastructure for state education projects |
| **Option B: Economical Cloud VPS** | Linux VPS (4 vCPU, 8GB RAM, 100GB SSD) on Hostinger / Lightsail | **₹ 1,200 / month** | **₹ 14,400 / year**: Highly cost-effective commercial hosting tier |
| **Media Storage (Video / Audio)** | Object Storage / MinIO with automated local retention policies | **₹ 500 / month** | **₹ 6,000 / year**: Scalable media storage for compressed classroom videos |

### 7.4 Milestone-Linked Payment Schedule (Aligned with ₹ 5.50 Lakhs)

| Milestone | Project Deliverable & Verification Trigger | Payment % | Amount (INR ₹) |
| :--- | :--- | :---: | :---: |
| **Milestone 1** | Signing of Agreement, Inception Report, UI/UX Wireframes & Architecture Freeze | 20 % | ₹ 1,10,000 |
| **Milestone 2** | Core Backend Architecture, PostgreSQL Schema, 4-Tier RBAC & Direct Task APIs | 25 % | ₹ 1,37,500 |
| **Milestone 3** | Mobile App Feature Complete (LKG/UKG Phonics Audio, Video Camera, Interactive Reference Videos & Offline Engine) | 25 % | ₹ 1,37,500 |
| **Milestone 4** | Web Administrative Portals (DIET Gangtok State Command Center, 6 District Dashboards & Block Video Verification Panel) + HPC Report Generator | 15 % | ₹ 82,500 |
| **Milestone 5** | Security Hardening, VAPT Compliance, Master Trainer Capacity Building, Bilingual Manuals, Statewide Production Go-Live & Final Handover | 15 % | ₹ 82,500 |
| **TOTAL** | **Full Turnkey Contract Settlement across 5 Defined Milestones** | **100 %** | **₹ 5,50,000** |

---

## 8. Implementation Roadmap & Delivery Timeline (Fast-Track 8 Weeks)

By employing rapid agile sprints, the end-to-end platform can be delivered and deployed within an accelerated 8-week timeline:

| Phase & Period | Core Work Activities | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 1: Inception & Architecture**<br/>*(Weeks 1 – 2)* | • Stakeholder alignment with DIET Gangtok academic team<br/>• Database schema setup (PostgreSQL RLS) & 4-tier RBAC definition<br/>• Interactive UI wireframes for mobile app and admin dashboards | • Approved System Architecture Document<br/>• Complete UI/UX Wireframes<br/>• Core API Swagger Specs |
| **Phase 2: Mobile App Development**<br/>*(Weeks 3 – 5)* | • Flutter mobile front-end implementation (Class LKG & UKG roadmaps)<br/>• Integrated studio audio player (44 phonemes + Kuzu Phonics Song)<br/>• In-app video recording sandbox & embedded FFmpeg compression (85% reduction)<br/>• Digital 3-level assessment checklists & offline SQLite caching | • Functional Mobile APK Build<br/>• Working on-device video compression<br/>• Classroom activity screens |
| **Phase 3: Web Portals & Sync Engine**<br/>*(Weeks 6 – 7)* | • Web dashboards for Super Admin (DIET), District Admins & Block Admins<br/>• Block Admin Video Verification Panel & Direct Task Assignment Console<br/>• Offline delta-sync testing under simulated weak network conditions<br/>• Security configuration, SSL certificates & API rate limiting | • Web Administrative Portals<br/>• Verified Video Verification Panel<br/>• End-to-end sync validation |
| **Phase 4: UAT, Training & Statewide Go-Live**<br/>*(Week 8)* | • User Acceptance Testing (UAT) with DIET Gangtok faculty<br/>• Illustrated digital PDF user manuals for teachers and administrators<br/>• Master onboarding session at DIET Gangtok & statewide production deployment | • Live Production System<br/>• Signed UAT Certificate<br/>• Complete Source Code Handover |

---

## 9. Risk Management & Field Mitigation (Sikkim Context)

| Identified Risk Factor | Operational Impact | Proposed Technical & Operational Mitigation Strategy |
| :--- | :--- | :--- |
| **Intermittent / Zero Internet in Remote Mountain Blocks** | Teachers unable to access activity guidelines or upload evidence. | • **100% Offline-First Architecture**: All phonics sounds, instructions, and forms operate locally without internet.<br/>• **Resumable Chunked Uploads**: Videos upload in micro-chunks; if connection drops, upload resumes from last byte without restart.<br/>• **Offline Queue**: Submissions automatically queue and upload silently when network returns. |
| **Bandwidth & Data Cost of Video Uploads** | Teachers hesitant to use personal mobile data; high storage costs for DIET. | • **In-App Video Compression**: Embedded FFmpeg engine compresses 100MB video to ~10–15MB before upload, cutting data usage by 85%.<br/>• **Strict 1-to-3 minute video length limit** enforced inside camera recorder.<br/>• **Wi-Fi Preferred Sync Toggle**: Option to sync heavy videos only when connected to school/home Wi-Fi. |
| **Device Fragmentation & Low-Spec Teacher Hardware** | App sluggish or crashing on budget Android devices with 2GB RAM. | • Lightweight Flutter architecture compiled to native ARM machine code.<br/>• Strict memory budgeting limiting RAM consumption to under 120MB.<br/>• Extensive testing on entry-level Android devices (Android 9.0 through 15.0). |
| **Student Privacy & Child Protection Mandates** | Classroom video recordings could expose student identity. | • Compliance with India's **Digital Personal Data Protection (DPDP) Act 2023**.<br/>• Videos stored in private, encrypted S3 buckets with time-limited pre-signed access tokens.<br/>• **Zero public access**: Videos are viewable ONLY by verified Block, District, and DIET Admins. |
| **Teacher Resistance & Low Digital Literacy** | Teachers struggling to operate complex menus and forms. | • Ultra-simple, high-contrast, visual UI designed specifically for foundational teachers.<br/>• Step-by-step video tutorials and visual quick-reference cards in English and Nepali/Hindi.<br/>• In-person onboarding at DIET Gangtok training sessions ensuring zero ambiguity. |

---

## 10. Proposed Project Team & Organizational Governance

| Role & Designation | Deployment Capacity | Key Qualifications & Project Responsibilities |
| :--- | :--- | :--- |
| **Project Director / Agile Manager** | Full-Time (100%) | 12+ years experience in public sector IT delivery; overall project governance, sprint planning, client liaison with DIET Gangtok. |
| **Lead Solution & Security Architect** | Part-Time (50%) | 15+ years experience; multi-tier RBAC design, PostgreSQL database optimization, microservices topology, VAPT compliance. |
| **Senior Mobile Developers (Flutter)** | 2 Full-Time Engineers | 6+ years experience; Flutter mobile client, FFmpeg media compression, SQLite offline caching, camera/audio engine. |
| **Senior Backend Developers (Node/Python)** | 2 Full-Time Engineers | 7+ years experience; REST/GraphQL microservices, PostgreSQL RLS schema, JWT authentication, video streaming pipeline. |
| **EdTech UI/UX Designer** | Full-Time (Phase 1–3) | 8+ years experience; child-friendly interface aesthetics, teacher ergonomic workflows, accessibility (WCAG 2.1) standards. |
| **Lead QA & Security Specialist** | Full-Time (100%) | 7+ years experience; automated test automation, real-device compatibility testing, load testing, OWASP vulnerability scanning. |
| **Field Training & Support Specialist** | Full-Time (Phase 5–6) | 5+ years in teacher capacity building; user manual authoring, TOT delivery at DIET Gangtok, pilot support coordination. |

---

## 11. Formal Declarations & Statutory Compliance

We hereby declare and confirm the following contractual and professional commitments:
1. **Unconditional Scope Acceptance**: We have completely evaluated the requirements of DIET Gangtok and unconditionally accept the scope, terms, and technical standards outlined.
2. **Non-Debarment & Legal Standing**: Our firm / consortium is not debarred, blacklisted, or penalized by the Government of India, the Government of Sikkim, or any multilateral funding agency.
3. **Data Sovereignty & Child Privacy**: 100% of all data (teacher profiles, classroom videos, student assessments, observation notes) remains the exclusive proprietary property of DIET Gangtok and the Education Department, Government of Sikkim. Zero commercial exploitation, advertising, or third-party data sharing will occur.
4. **Complete Source Code & IP Handover**: Upon project sign-off, complete unencumbered ownership of the source code, database migration scripts, API definitions, and operational manuals will be formally handed over to DIET Gangtok.

Authorized Signatory & Seal of the Bidder:

Name: ___________________________________________________  
Designation: ____________________________________________  
Company / Organization: _________________________________  
Date: ________________________ Place: Gangtok, Sikkim  
