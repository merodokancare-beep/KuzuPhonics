import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

def create_diet_eoi_document():
    doc = docx.Document()

    # Set page margins (1 inch all around)
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        
        # Add footer
        footer = section.footer
        f_p = footer.paragraphs[0]
        f_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        f_run = f_p.add_run("Kuzu Phonics Mobile Application & Governance Platform | DIET Gangtok EOI")
        f_run.font.name = "Calibri"
        f_run.font.size = Pt(8.5)
        f_run.font.color.rgb = RGBColor(128, 128, 128)

    # Helper functions for styling
    def set_cell_background(cell, fill_hex):
        tcPr = cell._tc.get_or_add_tcPr()
        shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
        tcPr.append(shd)

    def set_cell_margins(cell, top=120, bottom=120, left=150, right=150):
        tcPr = cell._tc.get_or_add_tcPr()
        tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
        tcPr.append(tcMar)

    def add_callout(text, title="KEY OPERATIONAL MANDATE / HIGHLIGHT:", border_color="1A365D", bg_color="F0F4F8"):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False
        cell = tbl.cell(0, 0)
        cell.width = Inches(6.5)
        set_cell_background(cell, bg_color)
        set_cell_margins(cell, top=140, bottom=140, left=200, right=200)
        
        tcPr = cell._tc.get_or_add_tcPr()
        tcBorders = parse_xml(f'''
            <w:tcBorders {nsdecls("w")}>
                <w:top w:val="none"/>
                <w:left w:val="single" w:sz="36" w:space="0" w:color="{border_color}"/>
                <w:bottom w:val="none"/>
                <w:right w:val="none"/>
            </w:tcBorders>
        ''')
        tcPr.append(tcBorders)
        
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.line_spacing = 1.15
        if title:
            r_title = p.add_run(f"{title}\n")
            r_title.bold = True
            r_title.font.name = "Calibri"
            r_title.font.size = Pt(10)
            r_title.font.color.rgb = RGBColor(26, 54, 93)
        r_body = p.add_run(text)
        r_body.font.name = "Calibri"
        r_body.font.size = Pt(9.5)
        r_body.font.color.rgb = RGBColor(45, 55, 72)
        doc.add_paragraph().paragraph_format.space_after = Pt(4)

    def add_main_title(text, subtitle=""):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(text)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(23)
        run.font.color.rgb = RGBColor(26, 54, 93) # Deep Navy
        
        if subtitle:
            p_sub = doc.add_paragraph()
            p_sub.paragraph_format.space_before = Pt(0)
            p_sub.paragraph_format.space_after = Pt(14)
            run_sub = p_sub.add_run(subtitle)
            run_sub.font.name = "Calibri"
            run_sub.font.size = Pt(12)
            run_sub.font.color.rgb = RGBColor(43, 108, 176) # Slate Blue

    def add_h1(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(16)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(14.5)
        run.font.color.rgb = RGBColor(26, 54, 93)

    def add_h2(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(11)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(12)
        run.font.color.rgb = RGBColor(43, 108, 176)

    def add_h3(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(10.5)
        run.font.color.rgb = RGBColor(45, 55, 72)

    def add_body(text, bold_prefix="", space_after=6):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            r_pre = p.add_run(bold_prefix)
            r_pre.bold = True
            r_pre.font.name = "Calibri"
            r_pre.font.size = Pt(10)
            r_pre.font.color.rgb = RGBColor(26, 54, 93)
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(10)
        run.font.color.rgb = RGBColor(45, 55, 72)
        return p

    def add_bullet(text, bold_prefix=""):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            r_pre = p.add_run(bold_prefix)
            r_pre.bold = True
            r_pre.font.name = "Calibri"
            r_pre.font.size = Pt(9.5)
            r_pre.font.color.rgb = RGBColor(26, 54, 93)
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(9.5)
        run.font.color.rgb = RGBColor(45, 55, 72)

    def create_styled_table(headers, rows_data, col_widths=None):
        table = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False
        
        # Style table borders
        tblPr = table._tbl.tblPr
        borders = parse_xml(f'''
            <w:tblBorders {nsdecls("w")}>
                <w:top w:val="single" w:sz="6" w:space="0" w:color="1A365D"/>
                <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E0"/>
                <w:left w:val="none"/>
                <w:right w:val="none"/>
                <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
                <w:insideV w:val="none"/>
            </w:tblBorders>
        ''')
        tblPr.append(borders)
        
        # Format Header
        hdr_cells = table.rows[0].cells
        for idx, title in enumerate(headers):
            cell = hdr_cells[idx]
            if col_widths and idx < len(col_widths):
                cell.width = col_widths[idx]
            set_cell_background(cell, "1A365D")
            set_cell_margins(cell, top=130, bottom=130, left=140, right=140)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(title)
            run.bold = True
            run.font.name = "Calibri"
            run.font.size = Pt(9)
            run.font.color.rgb = RGBColor(255, 255, 255)
            
        # Format Rows
        for r_idx, row in enumerate(rows_data):
            row_cells = table.rows[r_idx + 1].cells
            bg_color = "F7FAFC" if r_idx % 2 == 1 else "FFFFFF"
            for c_idx, val in enumerate(row):
                cell = row_cells[c_idx]
                if col_widths and c_idx < len(col_widths):
                    cell.width = col_widths[c_idx]
                set_cell_background(cell, bg_color)
                set_cell_margins(cell, top=90, bottom=90, left=140, right=140)
                p = cell.paragraphs[0]
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                p.paragraph_format.space_before = Pt(0)
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.15
                run = p.add_run(str(val))
                run.font.name = "Calibri"
                run.font.size = Pt(8.5)
                run.font.color.rgb = RGBColor(45, 55, 72)
                
        doc.add_paragraph().paragraph_format.space_after = Pt(5)
        return table

    # =============================================================
    # DOCUMENT CONTENT STARTS HERE
    # =============================================================
    
    # Title & Metadata
    add_main_title(
        "EXPRESSION OF INTEREST (EOI)",
        "End-to-End Design, Development, Cloud Deployment, and Technical Support of the Kuzu Phonics Mobile Application & Multi-Tier Administrative Governance Platform for DIET Gangtok"
    )

    meta_headers = ["Attribute", "Project & Submission Details"]
    meta_rows = [
        ["Project Title", "Kuzu Phonics Mobile Application & Hierarchical Learning Governance Platform"],
        ["Initiating Authority", "District Institute of Education and Training (DIET) Gangtok, Education Department, Government of Sikkim"],
        ["Program Mascot & Cultural Identity", "Kuzu (Snow Leopard) — Official Mascot of the 50th Statehood Celebration of Sikkim"],
        ["Target Beneficiaries", "Early Childhood Literacy: LKG & UKG Teachers, Students, Block & District Education Admins, DIET Master Trainers"],
        ["Submission Category", "Expression of Interest (EOI) including System Architecture, Workflow Design & Detailed Development Costing"],
        ["Document Reference", "EOI-DIET-GTK-KP-2026-V2.0"],
        ["Core Governance Hierarchy", "Super Admin (DIET Gangtok) → District Admins (Districts 1..N) → Block Admins (Blocks 1..N) → Teachers (LKG & UKG per School)"],
        ["Key Functional Focus", "Teacher Registration at Training, Classroom Activity Guidance, In-App Video Uploads, Verification Panel & Offline Sync"],
        ["Pedagogical Framework", "National Curriculum Framework for Foundational Stage (NCF-FS 2022: C-10.1 & C-10.3), Four Blocks Model & Sikkim HPC"],
        ["Submission Date", "October 2026"]
    ]
    create_styled_table(meta_headers, meta_rows, [Inches(2.2), Inches(4.3)])

    # -------------------------------------------------------------
    # SECTION 1: FORMAL LETTER OF SUBMISSION
    # -------------------------------------------------------------
    add_h1("1. Formal Letter of Submission")
    
    add_body(
        "To:\n"
        "The Principal / Evaluation & Procurement Committee\n"
        "District Institute of Education and Training (DIET) Gangtok\n"
        "Education Department, Government of Sikkim\n"
        "Gangtok, Sikkim – 737101",
        space_after=4
    )
    
    add_body(
        "Subject: Submission of Expression of Interest (EOI) for the Turnkey Design, Development, Deployment, Video Streaming Pipeline, and Technical Maintenance of the Kuzu Phonics Mobile Application & Multi-Tier Governance Platform (with Detailed Financial Costing)",
        bold_prefix="",
        space_after=6
    )
    
    add_body(
        "Respected Sir / Madam,",
        space_after=4
    )
    
    add_body(
        "We are honored to submit our formal Expression of Interest (EOI) to partner with the District Institute of Education and Training (DIET) Gangtok as the Technology Solution Provider for the design, development, cloud infrastructure setup, and operational support of the Kuzu Phonics Mobile Application and Administrative Governance Platform.",
        space_after=6
    )
    
    add_body(
        "Foundational literacy in early childhood education—specifically for Lower Kindergarten (LKG) and Upper Kindergarten (UKG)—forms the bedrock of all future learning. We have meticulously analyzed the past pilot project conducted by DIET Gangtok (July–November 2026), its pedagogical guidelines under NCF-FS 2022 (Competencies C-10.1 and C-10.3), and the organizational hierarchy governing the program across the state of Sikkim. While the pilot established a rigorous, activity-based methodology, the absence of a dedicated digital system posed significant logistical hurdles in verifying classroom execution, tracking teacher compliance, and collating student progress across remote hill schools.",
        space_after=6
    )
    
    add_body(
        "Our proposed solution directly addresses the post-training operational cycle established by DIET Gangtok: (1) Seamless on-site app registration of two teachers per school (one LKG and one UKG) during DIET training sessions; (2) Automated post-training assignment of structured 10-15 minute daily phonics activities; (3) In-app recording and bandwidth-optimized uploading of classroom activity videos by teachers; (4) Systematic multi-tier verification and mentoring workflows for Block and District Admins; and (5) Offline-first execution guaranteeing flawless operation in hilly terrain with limited network connectivity.",
        space_after=6
    )
    
    add_body(
        "In accordance with your requirements, this EOI includes an exhaustive technical proposal, architectural schema, workflow breakdown, risk mitigation matrix, and a transparent, itemized App Development and Deployment Costing (Commercial Estimate) tailored to public sector educational procurement.",
        space_after=8
    )
    
    add_body(
        "Yours sincerely,\n\n"
        "_________________________________________\n"
        "[Authorized Representative Name & Designation]\n"
        "[Technology Vendor / EdTech Solutions Agency]\n"
        "[Contact Information: Official Email, Phone, Office Address]\n"
        "[Corporate Seal / Stamp]"
    )

    # -------------------------------------------------------------
    # SECTION 2: EXECUTIVE SUMMARY & BACKGROUND
    # -------------------------------------------------------------
    add_h1("2. Executive Summary & Project Background")
    
    add_body(
        "The Kuzu Phonics initiative, conceived and led by DIET Gangtok (Education Department, Government of Sikkim), is a pioneering foundational literacy program designed to instill robust phonological awareness and synthetic phonics skills among early learners in Sikkim. English serves as the medium of instruction (R1) across Sikkim schools, making early phonetic mastery an indispensable prerequisite for reading comprehension, oral fluency, and general academic competence.",
        space_after=6
    )
    
    add_body(
        "The program adopts Kuzu (the Snow Leopard), the official mascot of the 50th Statehood Celebration of Sikkim, symbolizing cultural pride, ecological awareness, resilience, and joyful learning for young children.",
        space_after=6
    )
    
    add_callout(
        "THE TRANSITION IMPERATIVE:\n"
        "During the pilot phase (July–November 2026), DIET Gangtok implemented the program through print manuals, physical workshops, and ad-hoc communication. While the pedagogy was proven highly effective, administrators lacked real-time visibility into whether the 10-15 minute daily classroom activities were actually taking place in distant schools across difficult terrain. To scale Kuzu Phonics statewide, DIET Gangtok requires an end-to-end digital solution that takes over the moment training concludes—registering trained teachers, assigning scheduled activities, receiving video evidence of classroom delivery, and empowering Block and District officers to review, verify, and mentor teachers digitally.",
        title="CORE PROBLEM STATEMENT & PURPOSE OF THE MOBILE PLATFORM",
        border_color="2B6CB0",
        bg_color="F0F4F8"
    )

    add_body(
        "The software platform proposed herein is built upon four architectural pillars:",
        space_after=4
    )
    add_bullet(" Enforces the exact 4-tier governance structure (Super Admin → District Admins → Block Admins → LKG & UKG Teachers) with strict descending visibility and complete horizontal tenant isolation.", "1. Hierarchical Multi-Tier RBAC:")
    add_bullet(" Automatically assigns the 4-month progressive curriculum (Aa-Zz, syllables, rhyming, CVC words, blends, digraphs, phoneme manipulation) to teachers upon training verification.", "2. Post-Training Activity Engine:")
    add_bullet(" Lightweight on-device video recording and compression engine (reducing 100MB files to ~10-15MB) allowing teachers to submit classroom demonstration videos even over 2G/3G networks.", "3. Bandwidth-Optimized Video Evidence:")
    add_bullet(" Fully functional offline SQLite database enabling audio playback, activity planning, and assessment recording without active cellular coverage, with silent cloud delta-synchronization.", "4. Offline-First Hill-Terrain Architecture:")

    # -------------------------------------------------------------
    # SECTION 3: PEDAGOGICAL ANALYSIS OF DIET GANGTOK PILOT GUIDELINES
    # -------------------------------------------------------------
    add_h1("3. Detailed Analysis of the Kuzu Phonics Pilot Project Guidelines")
    
    add_body(
        "A thorough review of the DIET Gangtok Pilot Project document reveals a systematic, activity-oriented pedagogy aligned with the National Curriculum Framework for Foundational Stage (NCF-FS 2022) and the Language and Literacy Programme (LLP). The proposed mobile app will digitally embody every facet of these guidelines:",
        space_after=6
    )

    add_h2("3.1 Key Pedagogical Principles Embedded in the App")
    add_bullet(" Phonics instruction is strictly restricted to 10–15 minutes daily. The mobile app incorporates an intuitive countdown timer and quick-step micro-lesson format to prevent cognitive overload.", "Short, Daily Focused Drills (10–15 Mins):")
    add_bullet(" Incorporates Synthetic Phonics (pre-determined sequence of 44 English phonemes and symbols), Analytic Phonics (noticing sound patterns in known words like cat, cap, can), and Incidental Phonics (contextual spelling support during reading/writing).", "Tri-Partite Phonics Methodology:")
    add_bullet(" Seamlessly connects phonics with oral language development, vocabulary, reading comprehension, and writing, as recommended in NCF-FS 2022.", "Four Blocks Model of Literacy:")
    add_bullet(" Integrates high-definition pronunciation audio for the 44 English phonemes, native audio chants, and the official Kuzu Phonics Song directly inside the app to eliminate reliance on external streaming in the classroom.", "Integrated Audio & Song Player:")

    add_h2("3.2 Digitized Monthly Curricular Progression (July – November)")
    add_body(
        "The table below illustrates how the pilot project curriculum is mapped into digital, assignable classroom modules within the mobile application:"
    )

    curr_headers = ["Month", "Learning Outcomes & Competencies", "Phonics Skills & Core Content", "Classroom Activities (Video Submission Targets)"]
    curr_rows = [
        [
            "July\n(Foundations & Sounds)",
            "• Recognises letters Aa-Zz & sounds\n• Isolates initial sounds in words\n• Distinguishes environmental sounds\n• Breaks words into syllables (up to 2)\n• Repeats tongue twisters (alliteration)\n• Blends & segments simple words\n(NCF-FS C-10.1, C-10.3)",
            "• 26 letters & phonemes (Aa-Zz)\n• Oral/written initial sound isolation\n• Environmental listening (5-6 sounds)\n• Syllables (clapping, clicking, stomping)\n• Alliterative repeating sounds\n• Oral blending & segmenting",
            "1. Phonics Song & Alphabet Chart Drill\n2. Letter Sound Hop (chalk floor game)\n3. Sound Treasure Hunt (classroom objects)\n4. Quick-Quick Clapping game\n5. Guess the Sound & Imitation\n6. Race Car Blending (toy car movement)\n7. Robot Talk (staccato phoneme blending)\n8. Break It Down oral segmenting"
        ],
        [
            "August\n(Rhyming & CVC Words)",
            "• Identifies & produces rhyming words\n• Isolates initial & final sounds\n• Reads & writes short vowel CVC words\n• Segments onset & rime\n• Distinguishes short vs. long vowels\n• Reads/writes 2-letter blends",
            "• Rhyming word pairs & families\n• Initial and final phoneme isolation\n• Short vowels (a, e, i, o, u)\n• CVC word patterns & onset-rime\n• Silent 'e' rule (cap-cape, hop-hope)\n• Two-letter blends (bl, br, cl, cr, fl, fr, gl, gr, pl, pr, sc, sk, sl, sm, sn, sp, st, sw, tr)",
            "1. Rhyming Circle (musical ball pass)\n2. Picture-word rhyme matching cards\n3. Mystery Bag (object picking & sound isolation)\n4. Word Family Sort (e.g., -at vs. -et boxes)\n5. Word Joins (onset + rime: c + at = cat)\n6. Vowel Change Drill (CVC + silent 'e')\n7. Blend and Read flashcards\n8. Blend Word Sort & tongue twister drills"
        ],
        [
            "September\n(Complex Blends & Digraphs)",
            "• Reads & writes 3-letter blends\n• Reads & writes common digraphs\n• Blends multi-consonant clusters\n• Demonstrates rapid word decoding",
            "• Three-letter blends: str, spl, spr, scr, shr, thr\n• Common digraphs (beginning & ending): sh, ch, th, wh, ph, ck, ng (ship, fish, chair, thumb, whale, duck, king)",
            "1. Blend Hunt (finding hidden cards in room)\n2. 3-Letter Word Joins (str + ing = string)\n3. Spin and Say (rotary digraph spinner TLM)\n4. Digraph Bingo (crossing out matching cards)\n5. Guess the Digraph (missing letter worksheets)\n6. Digraph Beanbag Toss"
        ],
        [
            "October / November\n(Phoneme Manipulation & Mastery)",
            "• Manipulates individual phonemes\n• Adds, deletes & substitutes sounds\n• Rapid decoding of CVC ladders\n• Independent reading & writing fluency",
            "• Phoneme addition (at → cat)\n• Phoneme deletion (cat → at)\n• Phoneme substitution (cat → hat → hot)\n• CVC Word chains & word ladders",
            "1. Phoneme Manipulation Drill (oral/chalkboard)\n2. Rime Flips / Spins (rotary CVC wheel TLM)\n3. Word Ladder Worksheets (rung-by-rung letter change: cat → bat → bag → rag)\n4. Student Portfolio Presentations"
        ]
    ]
    create_styled_table(curr_headers, curr_rows, [Inches(1.2), Inches(1.8), Inches(1.7), Inches(1.8)])

    add_h2("3.3 Digital Transformation of the Assessment Framework")
    add_body(
        "The pilot project mandates two complementary assessment methods, which are natively integrated into the teacher's mobile application:",
        space_after=4
    )
    add_bullet(" In accordance with the pilot guidelines, teachers select 5–6 students each week for close observation. The app provides a one-tap Digital Checklist evaluating students on the official 3-level rubrics mandated by NCF-SE 2023 and the Sikkim Contextualised Holistic Progress Card (HPC): (1) Beginner [Participates with support]; (2) Developing [Participates with occasional support]; (3) Proficient [Participates independently].", "Method 1: Continuous Observation & Digital Checklists:")
    add_bullet(" Replaces loose paper logs with a structured digital form capturing: Student Name, Assessment Date, Phonics Skill, Specific Observation ('What happened?'), and Actionable Next Steps.", "Digital Anecdotal Records:")
    add_bullet(" Teachers use the device camera to photograph student worksheets, whiteboard exercises, and student notebook portfolios. Photos are geotagged, timestamped, and linked to student profiles for parental review and head teacher inspection.", "Method 2: Student Portfolio & Written Work Capture:")

    # -------------------------------------------------------------
    # SECTION 4: DETAILED ADMINISTRATIVE HIERARCHY & RBAC
    # -------------------------------------------------------------
    add_h1("4. Administrative Hierarchy & Cascading RBAC Architecture")
    
    add_body(
        "The operational hierarchy strictly mirrors the organizational structure of education governance in Sikkim, as depicted in the project architecture diagram. The platform enforces multi-tenant cascading Role-Based Access Control (RBAC):"
    )

    add_callout(
        "STRUCTURAL TOPOLOGY:\n"
        "1. Super Admin (DIET Gangtok / State Education Department): State-wide master governance, curriculum repository, training session management, state compliance monitoring.\n"
        "2. District Admins (Districts 1..N: Gangtok, Pakyong, Namchi, Gyalshing, Soreng, Mangan): Oversees all constituent Educational Blocks within the district, reviews district compliance.\n"
        "3. Block Admins (Block 1..N under each District): Directly manages schools within the block, verifies teacher onboarding post-training, reviews & approves classroom activity videos.\n"
        "4. Teachers (2 from each school): 1 LKG Teacher and 1 UKG Teacher per school. Performs activities, uploads video evidence, marks student checklists.",
        title="MULTI-TIER ORGANIZATIONAL GOVERNANCE TREE",
        border_color="1A365D",
        bg_color="F0F4F8"
    )

    rbac_headers = ["Hierarchical Tier", "Primary Role & Scope", "App & Web Capabilities", "Data Visibility & Access Boundaries"]
    rbac_rows = [
        [
            "Super Admin\n(DIET Gangtok)",
            "Central Program Leadership & State Monitoring",
            "• Master curriculum & activity configuration\n• Create/manage District Admin accounts\n• Manage training batches & session codes\n• State-wide video repository access\n• Export compliance reports for SCERT / Govt",
            "• 100% unrestricted global visibility across all 6 districts, all blocks, schools, and teachers\n• Full administrative and audit privileges"
        ],
        [
            "District Admin\n(Districts 1..N)",
            "District Oversight & Block Coordination",
            "• Onboard & manage Block Admin accounts\n• Monitor district training attendance\n• Review block-wise activity compliance %\n• Spot-check uploaded classroom videos\n• Issue block performance directives",
            "• Strictly restricted to assigned District and its child blocks\n• ZERO visibility into peer districts (District 1 cannot view District 2)\n• Read-only access to state-wide benchmarks"
        ],
        [
            "Block Admin\n(Blocks 1..N)",
            "Grassroots Monitoring & Verification",
            "• Verify teacher registration post-DIET training\n• Daily activity video verification panel\n• Review student assessment checklists\n• Provide written/voice feedback to teachers\n• Flag inactive or non-compliant schools",
            "• Strictly restricted to schools within the assigned Block\n• ZERO visibility into adjacent blocks (Block 1 cannot view Block 2)\n• Manages all LKG and UKG teachers in block"
        ],
        [
            "Teachers\n(LKG & UKG per School)",
            "Classroom Instruction & Evidence Submission",
            "• Daily 10-15 min phonics lesson delivery\n• Access audio pronunciation & video guides\n• Record & upload classroom activity videos\n• Mark weekly student HPC checklists\n• Log anecdotal records & student attendance",
            "• Restricted strictly to assigned classroom and registered student cohort\n• ZERO access to administrative settings or peer school student records"
        ]
    ]
    create_styled_table(rbac_headers, rbac_rows, [Inches(1.3), Inches(1.6), Inches(2.0), Inches(1.6)])

    add_h2("4.1 Mathematical & Technical Tenancy Enforcement")
    add_body(
        "To prevent horizontal data leakage (e.g. Block 1 seeing Block 2 data) and vertical elevation, our backend applies PostgreSQL Row-Level Security (RLS) combined with Materialized Path trees:",
        space_after=4
    )
    add_bullet(" Every database entity (school, user, video, assessment) carries an immutable organizational path string, e.g., `/dist_gangtok/blk_east/sch_240101/usr_tchr_lkg_12`. Database queries enforce prefix matching automatically via JWT session claims.", "Materialized Pathing:")
    add_bullet(" Even if an unauthorized API call is attempted with modified parameters, the database engine itself rejects rows outside the caller's organizational boundary.", "Database Engine-Level RLS:")

    # -------------------------------------------------------------
    # SECTION 5: POST-TRAINING WORKFLOW & VIDEO SUBMISSION SYSTEM
    # -------------------------------------------------------------
    add_h1("5. Post-Training Operational Workflow & Classroom Video Pipeline")
    
    add_body(
        "The primary mandate of the Kuzu Phonics Mobile Application is to operationalize the training conducted by DIET Gangtok. The diagram and stages below illustrate the lifecycle of a teacher and an activity:"
    )

    add_callout(
        "POST-TRAINING OPERATIONAL LIFECYCLE:\n"
        "Stage 1: In-Person DIET Training Attendance (2 Teachers per School: 1 LKG + 1 UKG summoned to DIET Gangtok).\n"
        "Stage 2: App Registration & Verification (Teachers scan DIET training session QR code; verified by Block Admin).\n"
        "Stage 3: Automated Activity Scheduling (App unlocks weekly activity roadmap tailored to LKG and UKG).\n"
        "Stage 4: Classroom Execution (Teacher conducts 10-15 min multisensory activity with students).\n"
        "Stage 5: In-App Video & Evidence Capture (Teacher records 1-3 min video; compressed locally and uploaded).\n"
        "Stage 6: Multi-Tier Verification & Feedback (Block Admin reviews video and approves; District & Super Admin track compliance).",
        title="END-TO-END OPERATIONAL LIFECYCLE (FROM TRAINING TO CLASSROOM)",
        border_color="2B6CB0",
        bg_color="F0F4F8"
    )

    add_h2("5.1 Stage-by-Stage Operational Mechanics")

    add_h3("Stage 1 & 2: Training Attendance & On-Site App Onboarding")
    add_body(
        "When teachers arrive at DIET Gangtok for the specialized Kuzu Phonics training:",
        space_after=4
    )
    add_bullet(" Each school is mandated to send exactly two teachers: one dedicated to Class LKG and one to Class UKG.", "Dual Teacher Model:")
    add_bullet(" Teachers download the Kuzu Phonics app from Google Play / direct APK. Registration requires School UDISE Code, District, Block, Teacher Mobile Number, and Assigned Grade (LKG or UKG).", "Friction-Free Registration:")
    add_bullet(" During the training session, the DIET Master Trainer / Block Admin displays a dynamic session QR code. Teachers scan the code to achieve 'Certified & Trained' status. Only verified teachers can receive student allocations and activity assignments.", "Instant Training Verification:")

    add_h3("Stage 3: Automated Post-Training Activity Assignment")
    add_body(
        "Upon completion of training, the teacher's app dashboard automatically transitions from 'Training Mode' to 'Active Classroom Mode':",
        space_after=4
    )
    add_bullet(" Activities are scheduled according to the official academic calendar (July to November). LKG teachers receive early auditory discrimination, environmental sounds, and letter recognition; UKG teachers receive CVC blending, digraphs, and phoneme manipulation.", "Grade-Specific Roadmaps:")
    add_bullet(" Each assigned activity includes: (1) Learning Objective (NCF-FS Competency), (2) Required TLMs (flashcards, toy cars, mystery bags), (3) Step-by-step 10-15 min instruction script, and (4) Reference demonstration video and audio sound clips.", "Comprehensive Lesson Card:")

    add_h3("Stage 4 & 5: Classroom Execution & In-App Video Upload Pipeline")
    add_body(
        "To overcome Sikkim's steep terrain and intermittent mobile connectivity, the app features an enterprise-grade media engine:",
        space_after=4
    )
    add_bullet(" Teachers launch the in-app camera to record a 1-to-3 minute video showing students performing the assigned activity (e.g. students doing 'Race Car Blending' or 'Rhyming Circle').", "In-App Recording Sandbox:")
    add_bullet(" Immediately after recording, an on-device FFmpeg compression pipeline converts 1080p/720p raw footage into highly compressed, web-optimized H.264/AAC format, reducing file size from 100MB+ down to 10–15MB without compromising audio-visual pedagogical clarity.", "Client-Side Video Compression:")
    add_bullet(" If connectivity is absent, the compressed video and observation checklist enter an encrypted local SQLite queue. The app's background sync worker automatically uploads the file the moment 3G/4G or Wi-Fi is detected.", "Offline Queuing & Auto-Sync:")
    add_bullet(" Integrated metadata capture stamps every video with School UDISE, Teacher ID, Activity Code, Timestamp, and GPS Geofence coordinates to ensure authentic classroom execution.", "Metadata & Geotagging:")

    add_h3("Stage 6: Multi-Tier Verification & Mentoring Workflow")
    add_body(
        "The uploaded video enters the multi-tier administrative review stream:",
        space_after=4
    )
    add_bullet(" Block Admins access their web/mobile dashboard to view pending video submissions. They watch the video, verify student participation, and select: (a) 'Approved & Verified', (b) 'Needs Improvement' (with constructive feedback), or (c) 'Re-submission Required'.", "Block Admin Review Panel:")
    add_bullet(" Block Admins can record voice notes or type text pointers directly to the teacher, creating an ongoing coaching relationship.", "Digital Pedagogical Mentoring:")
    add_bullet(" Dashboards automatically calculate school submission compliance rates. Schools that fail to submit weekly videos trigger automated alerts on the Block and District Admin consoles.", "Automated Compliance Flags:")

    # -------------------------------------------------------------
    # SECTION 6: TECHNICAL ARCHITECTURE & STACK
    # -------------------------------------------------------------
    add_h1("6. Technical Architecture & Technology Stack")
    
    add_body(
        "The Kuzu Phonics platform is architected according to modern enterprise principles: decoupled microservices, high-performance cross-platform mobile execution, cloud-native storage, and military-grade data protection."
    )

    tech_headers = ["Layer", "Technology Selected", "Technical Rationale for Sikkim Educational Deployment"]
    tech_rows = [
        [
            "Mobile Application\n(Android & iOS)",
            "Flutter 3.x (Dart)",
            "• Single codebase delivering identical 60fps performance on Android & iOS\n• Outstanding hardware acceleration on budget devices (2GB RAM, Android 9+)\n• Native camera, microphone, and background audio service integration\n• High reliability in offline execution"
        ],
        [
            "Local Offline Storage\n& Sync Engine",
            "SQLite / WatermelonDB +\nEncrypted SharedPrefs",
            "• Zero-latency local relational caching of phonics curriculum & media\n• AES-256 local database encryption securing student information\n• Robust transaction logging for delta-synchronization"
        ],
        [
            "Client Video Processing",
            "FFmpeg Mobile Core\n(H.264 / AAC Codec)",
            "• Rapid on-device video transcoding and compression\n• Reduces bandwidth consumption by up to 85% before cloud transmission\n• Generates video poster thumbnails automatically on device"
        ],
        [
            "Backend API Microservices",
            "Node.js (NestJS) / Python\n(FastAPI) on Docker",
            "• High-throughput asynchronous event-driven architecture (5,000+ RPS)\n• Clean modular architecture with strict domain boundaries\n• Auto-generated OpenAPI / Swagger documentation"
        ],
        [
            "Database & Cache",
            "PostgreSQL 16 Enterprise\n+ Redis Caching",
            "• PostgreSQL handles relational data, JSONB curriculums, and RLS\n• Redis handles session caching, token blacklisting, and rate limiting\n• Automated daily snapshots and point-in-time recovery (PITR)"
        ],
        [
            "Cloud Object Storage\n& Video CDN",
            "AWS S3 / Azure Blob +\nCloudFront / Fastly CDN",
            "• Secure, scalable bucket storage with automated lifecycle policies\n• Global edge caching ensures stutter-free video playback for admins\n• Pre-signed time-limited URLs preventing unauthorized media sharing"
        ],
        [
            "Security & Compliance",
            "TLS 1.3, JWT, OWASP Mobile,\nDPDP Act 2023 Compliant",
            "• Strict compliance with India's Digital Personal Data Protection Act 2023\n• Role-scoped bearer tokens with automated expiration\n• Zero third-party tracker or ad network SDKs"
        ]
    ]
    create_styled_table(tech_headers, tech_rows, [Inches(1.5), Inches(1.8), Inches(3.2)])

    # -------------------------------------------------------------
    # SECTION 7: DETAILED APP DEVELOPMENT COSTING (EXPLICIT USER REQUEST)
    # -------------------------------------------------------------
    add_h1("7. Detailed App Development Costing & Commercial Proposal")
    
    add_body(
        "In direct compliance with DIET Gangtok's tender guidelines, we present a transparent, itemized commercial costing for the turnkey design, engineering, cloud deployment, and maintenance of the Kuzu Phonics platform.",
        space_after=6
    )

    add_h2("7.1 Itemized Module-by-Module Development Costing")
    add_body(
        "The development costs are structured around the functional work packages required to deliver a robust, enterprise-grade system:"
    )

    cost_headers = ["Module Ref", "Functional Module & Scope Description", "Resource Effort", "Commercial Cost (INR ₹)"]
    cost_rows = [
        [
            "MOD-01",
            "Cross-Platform Mobile Application (Teachers & Field Mentors):\n"
            "• LKG & UKG customized dashboards & activity schedule\n"
            "• Integrated studio audio player & phonics song engine\n"
            "• In-app camera, video recording & preview sandbox\n"
            "• Digital Student Checklists (Beginner, Developing, Proficient)\n"
            "• Anecdotal record keeper & student attendance roll call\n"
            "• User profile & school UDISE verification module",
            "3.5 Person-Months\n(2 Senior Mobile Devs,\n1 UI/UX Specialist)",
            "₹ 5,50,000"
        ],
        [
            "MOD-02",
            "Client-Side Video Compression & Media Optimization Engine:\n"
            "• Embedded FFmpeg mobile transcoding pipeline\n"
            "• 85% bandwidth reduction algorithms (100MB → 10MB)\n"
            "• Automatic thumbnail generation & video duration validator\n"
            "• Audio track normalization for classroom acoustic clarity",
            "1.5 Person-Months\n(1 Senior Mobile Dev,\n1 Media Specialist)",
            "₹ 2,20,000"
        ],
        [
            "MOD-03",
            "Offline-First Architecture & Delta-Sync Daemon:\n"
            "• Local encrypted SQLite / WatermelonDB caching engine\n"
            "• Network state listener with automatic background retry daemon\n"
            "• Chunked resumable video upload protocol over weak 2G/3G\n"
            "• Conflict-free reconciliation & timestamped event queues",
            "1.5 Person-Months\n(1 Mobile Dev,\n1 Backend Dev)",
            "₹ 2,30,000"
        ],
        [
            "MOD-04",
            "Backend Core API, Multi-Tier RBAC & Database Services:\n"
            "• Decoupled Node.js (NestJS) / FastAPI REST microservices\n"
            "• PostgreSQL 16 schema with Row-Level Security (RLS)\n"
            "• 4-tier cascading permission engine (Super Admin → District → Block → Teacher)\n"
            "• JWT token authentication, refresh flows & audit logging\n"
            "• Curriculum master management & training session code APIs",
            "2.5 Person-Months\n(2 Senior Backend Devs,\n1 Database Architect)",
            "₹ 4,20,000"
        ],
        [
            "MOD-05",
            "Multi-Tier Web Administrative & Monitoring Portals:\n"
            "• Super Admin (DIET Gangtok) State Command Center\n"
            "• District Admin Monitoring & Comparative Block Dashboards (6 Districts)\n"
            "• Block Admin Video Verification Panel & School Compliance Tracker\n"
            "• Pedagogical feedback & voice/text mentoring interface\n"
            "• Automated Excel/PDF progress reports & HPC export tools",
            "2.5 Person-Months\n(2 Full-Stack Devs,\n1 UI/UX Designer)",
            "₹ 3,80,000"
        ],
        [
            "MOD-06",
            "Quality Assurance, Device Compatibility & Security VAPT:\n"
            "• Fragmentation matrix testing across 25+ budget Android devices\n"
            "• Stress & load testing simulating 10,000+ simultaneous uploads\n"
            "• Vulnerability Assessment & Penetration Testing (VAPT)\n"
            "• OWASP Mobile Top 10 hardening & data encryption validation",
            "1.5 Person-Months\n(1 Lead QA Engineer,\n1 Security Auditor)",
            "₹ 1,80,000"
        ],
        [
            "MOD-07",
            "Capacity Building, User Manuals & DIET Pilot Handholding:\n"
            "• Comprehensive illustrated User Guides (Teacher, Block, District)\n"
            "• Bite-sized video tutorials in English and Hindi\n"
            "• 4-day Master Train-the-Trainer (TOT) workshop at DIET Gangtok\n"
            "• Dedicated on-ground pilot deployment and bug-triage support",
            "1.0 Person-Month\n(1 Training Specialist,\n1 Field Coordinator)",
            "₹ 1,60,000"
        ],
        [
            "MOD-08",
            "Comprehensive 1-Year Post-Launch AMC & Warranty Support:\n"
            "• L2/L3 dedicated technical helpdesk (phone, email, ticketing)\n"
            "• Ongoing bug squashing, OS compatibility updates (Android/iOS)\n"
            "• Database performance optimization & quarterly health audits\n"
            "• Regular cloud security patching and backup verification",
            "12 Months Ongoing\n(Dedicated DevOps &\nSupport Engineers)",
            "₹ 2,40,000"
        ]
    ]
    create_styled_table(cost_headers, cost_rows, [Inches(1.0), Inches(2.9), Inches(1.4), Inches(1.2)])

    # Cost Summary Table
    add_h2("7.2 Commercial Summary & Statutory Taxes")
    
    summary_headers = ["Commercial Component", "Financial Amount (INR ₹)", "Notes & Terms"]
    summary_rows = [
        ["Total Fixed-Price Turnkey Software Development (MOD-01 to MOD-07)", "₹ 21,40,000", "Includes all software engineering, UI/UX, QA, TOT training & pilot rollout"],
        ["Comprehensive 1-Year Post-Launch AMC & Technical Warranty (MOD-08)", "₹ 2,40,000", "Covers 12 months SLA-backed support, bug fixing, and platform updates"],
        ["Subtotal Professional Engineering & Implementation Cost", "₹ 23,80,000", "Base Contract Price (Rupees Twenty-Three Lakhs Eighty Thousand Only)"],
        ["Goods & Services Tax (GST @ 18%)", "₹ 4,28,400", "Statutory tax applicable under Government of India norms"],
        ["GRAND TOTAL CONTRACT VALUE (Inclusive of GST)", "₹ 28,08,400", "Rupees Twenty-Eight Lakhs Eight Thousand Four Hundred Only"]
    ]
    create_styled_table(summary_headers, summary_rows, [Inches(2.5), Inches(1.5), Inches(2.5)])

    add_h2("7.3 Estimated Cloud Infrastructure & Hosting Pass-Through Costs")
    add_body(
        "Cloud hosting and media streaming infrastructure can be procured directly by DIET Gangtok under state cloud empanelment (e.g., MeghRaj / NIC / AWS / Azure) or managed on a pass-through cost basis. Below is the estimated monthly/annual expenditure based on actual usage projections for Sikkim schools:",
        space_after=4
    )

    infra_headers = ["Infrastructure Component", "Specification & Sizing", "Estimated Monthly Cost", "Estimated Annual Cost"]
    infra_rows = [
        ["Cloud Virtual Servers", "2 x 4 vCPU, 16GB RAM (Node/Python Backend APIs with Auto-scaling)", "₹ 8,500 / month", "₹ 1,02,000 / year"],
        ["Managed Database", "PostgreSQL 16 High-Availability (2 vCPU, 8GB RAM, 100GB SSD Storage)", "₹ 5,000 / month", "₹ 60,000 / year"],
        ["Media Storage & CDN", "AWS S3 / Azure Blob (500GB Video Storage) + CloudFront CDN Edge Streaming", "₹ 4,500 / month", "₹ 54,000 / year"],
        ["SMS & OTP Services", "Govt / DLT registered transactional SMS gateway for teacher onboarding", "₹ 1,000 / month", "₹ 12,000 / year"],
        ["Total Estimated Hosting", "Highly scalable tier capable of supporting all Sikkim government schools", "₹ 19,000 / month", "₹ 2,28,000 / year"]
    ]
    create_styled_table(infra_headers, infra_rows, [Inches(1.5), Inches(2.3), Inches(1.3), Inches(1.4)])

    add_h2("7.4 Milestone-Linked Payment Schedule")
    add_body(
        "To ensure complete fiscal accountability and alignment with project milestones, payments are linked strictly to tangible project deliverables:"
    )

    mile_headers = ["Milestone", "Project Deliverable & Verification Trigger", "Payment %", "Amount (INR ₹)"]
    mile_rows = [
        ["Milestone 1", "Signing of Agreement, Inception Report, UI/UX Wireframes & Detailed SRS Sign-off", "15 %", "₹ 3,57,000"],
        ["Milestone 2", "Core Backend Architecture, PostgreSQL Schema, 4-Tier RBAC & Auth APIs Completed", "20 %", "₹ 4,76,000"],
        ["Milestone 3", "Mobile App Feature Complete (LKG/UKG Phonics Audio, Video Camera & Offline Engine)", "25 %", "₹ 5,95,000"],
        ["Milestone 4", "Web Administrative Portals (DIET Gangtok, District, Block Verification Panel) Delivered", "20 %", "₹ 4,76,000"],
        ["Milestone 5", "Successful Pilot Rollout across Selected Blocks, Security VAPT Audit Clearance & UAT Sign-off", "10 %", "₹ 2,38,000"],
        ["Milestone 6", "Statewide Production Launch, TOT Workshop at DIET Gangtok & Final Handover", "10 %", "₹ 2,38,000"],
        ["Ongoing AMC", "Comprehensive 1-Year Maintenance & Support (payable quarterly in 4 equal installments)", "Separate", "₹ 60,000 / quarter"]
    ]
    create_styled_table(mile_headers, mile_rows, [Inches(1.0), Inches(3.2), Inches(1.0), Inches(1.3)])

    # -------------------------------------------------------------
    # SECTION 8: IMPLEMENTATION ROADMAP & DELIVERY TIMELINE
    # -------------------------------------------------------------
    add_h1("8. Implementation Roadmap & Delivery Timeline")
    
    add_body(
        "We propose an aggressive yet realistic 24-week implementation schedule, structured into six sequential phases to ensure seamless stakeholder alignment and early pilot validation:"
    )

    road_headers = ["Phase & Period", "Core Work Activities", "Key Deliverables"]
    road_rows = [
        [
            "Phase 1: Inception\n(Weeks 1 – 4)",
            "• Stakeholder interviews with DIET Gangtok academic faculty\n• Detailed pedagogical mapping of LKG & UKG activity plans\n• Interactive Figma design system & teacher ergonomic testing\n• System Requirement Specification (SRS) & Architecture Blueprint",
            "• Approved SRS Document\n• Complete Figma UI/UX Prototypes\n• Database Architecture Design"
        ],
        [
            "Phase 2: Backend & RBAC\n(Weeks 5 – 8)",
            "• Deployment of Dev/Staging cloud infrastructure\n• Implementation of 4-tier RBAC database schemas with PostgreSQL RLS\n• Teacher, Block, District onboarding APIs and JWT auth services\n• Training session QR code generator and verification engine",
            "• Functional Cloud Staging Backend\n• Fully documented OpenAPI/Swagger endpoints\n• Database tenancy test suite"
        ],
        [
            "Phase 3: Mobile App\n(Weeks 9 – 14)",
            "• Flutter mobile front-end implementation (LKG & UKG interfaces)\n• Integrated studio audio player & Kuzu Phonics Song player\n• Embedded FFmpeg video recording, preview & compression pipeline\n• Digital Student Checklists (Beginner, Developing, Proficient)\n• Anecdotal observation logger and photo evidence capture",
            "• Alpha Mobile APK (Android & iOS)\n• Working client video compression module\n• Classroom instruction screens"
        ],
        [
            "Phase 4: Sync & Web Portals\n(Weeks 15 – 18)",
            "• Offline SQLite caching and delta-sync background service\n• Chunked resumable video upload protocol over weak 2G/3G networks\n• Web dashboards for Super Admin (DIET), District Admins & Block Admins\n• Block Admin Video Verification Panel with audio/text feedback engine\n• Real-time compliance tracking and automated PDF/Excel exports",
            "• Beta Mobile Application\n• Responsive Web Admin Portals\n• End-to-end sync & video verification"
        ],
        [
            "Phase 5: Testing & Pilot\n(Weeks 19 – 22)",
            "• Device compatibility testing across 25+ low-cost smartphones/tablets\n• Vulnerability Assessment & Penetration Testing (VAPT) by CERT-In auditor\n• Controlled Field Pilot Rollout across 2 selected Districts and 5 Blocks\n• Teacher feedback collection, bug remediation & performance optimization",
            "• VAPT Security Clearance Certificate\n• Field Pilot Evaluation Report\n• Release Candidate (RC) Build"
        ],
        [
            "Phase 6: Launch & Handover\n(Weeks 23 – 24)",
            "• Production deployment on Google Play Store and Cloud Production\n• 4-day Master Train-the-Trainer (TOT) workshop at DIET Gangtok\n• Distribution of illustrated User Manuals & Video Walkthroughs\n• Delivery of complete source code, deployment scripts & documentation\n• Transition to 1-Year Comprehensive Warranty & AMC Support",
            "• Live Production System\n• Trained Master Trainers & Admins\n• Complete Source Code & IP Handover"
        ]
    ]
    create_styled_table(road_headers, road_rows, [Inches(1.5), Inches(2.7), Inches(2.3)])

    # -------------------------------------------------------------
    # SECTION 9: RISK MANAGEMENT & MITIGATION (SIKKIM CONTEXT)
    # -------------------------------------------------------------
    add_h1("9. Risk Analysis & Mitigation Strategies for Sikkim Field Realities")
    
    add_body(
        "Deploying digital educational solutions across Sikkim's mountainous topography entails unique operational challenges. Our technical strategy proactively mitigates each risk:"
    )

    risk_headers = ["Identified Risk Factor", "Operational Impact", "Proposed Technical & Operational Mitigation Strategy"]
    risk_rows = [
        [
            "Intermittent / Zero Internet in Remote Mountain Blocks",
            "Teachers unable to access activity guidelines or upload evidence.",
            "• 100% Offline-First Architecture: All phonics sounds, instructions, and forms operate locally without internet.\n• Resumable Chunked Uploads: Videos upload in micro-chunks; if connection drops, upload resumes from last byte without restart.\n• Offline Queue: Submissions automatically queue and upload silently when network returns."
        ],
        [
            "Bandwidth & Data Cost of Video Uploads",
            "Teachers hesitant to use personal mobile data; high storage costs for DIET.",
            "• In-App Video Compression: Embedded FFmpeg engine compresses 100MB video to ~10-15MB before upload, cutting data usage by 85%.\n• Strict 1-to-3 minute video length limit enforced inside camera recorder.\n• Wi-Fi Preferred Sync Toggle: Option to sync heavy videos only when connected to school/home Wi-Fi."
        ],
        [
            "Device Fragmentation & Low-Spec Teacher Hardware",
            "App sluggish or crashing on budget Android devices with 2GB RAM.",
            "• Lightweight Flutter architecture compiled to native ARM machine code.\n• Strict memory budgeting limiting RAM consumption to under 120MB.\n• Extensive testing on entry-level Android devices (Android 9.0 through 15.0)."
        ],
        [
            "Student Privacy & Child Protection Mandates",
            "Classroom video recordings could expose student identity.",
            "• Compliance with India's Digital Personal Data Protection (DPDP) Act 2023.\n• Videos stored in private, encrypted S3 buckets with time-limited pre-signed access tokens.\n• Zero public access: Videos are viewable ONLY by verified Block, District, and DIET Admins."
        ],
        [
            "Teacher Resistance & Low Digital Literacy",
            "Teachers struggling to operate complex menus and forms.",
            "• Ultra-simple, high-contrast, visual UI designed specifically for foundational teachers.\n• Step-by-step video tutorials and visual quick-reference cards in English and Nepali/Hindi.\n• In-person onboarding at DIET Gangtok training sessions ensuring zero ambiguity."
        ]
    ]
    create_styled_table(risk_headers, risk_rows, [Inches(1.5), Inches(1.8), Inches(3.2)])

    # -------------------------------------------------------------
    # SECTION 10: PROPOSED TEAM STRUCTURE & RESOURCE PROFILES
    # -------------------------------------------------------------
    add_h1("10. Proposed Project Team & Organizational Governance")
    
    add_body(
        "We propose deploying a dedicated, multidisciplinary engineering team with proven expertise in building large-scale EdTech mobile solutions for state education departments:"
    )

    team_headers = ["Role & Designation", "Deployment Capacity", "Key Qualifications & Project Responsibilities"]
    team_rows = [
        ["Project Director / Agile Manager", "Full-Time (100%)", "12+ years experience in public sector IT delivery; overall project governance, sprint planning, client liaison with DIET Gangtok."],
        ["Lead Solution & Security Architect", "Part-Time (50%)", "15+ years experience; multi-tier RBAC design, PostgreSQL database optimization, microservices topology, VAPT compliance."],
        ["Senior Mobile Developers (Flutter)", "2 Full-Time Engineers", "6+ years experience; Flutter mobile client, FFmpeg media compression, SQLite offline caching, camera/audio engine."],
        ["Senior Backend Developers (Node/Python)", "2 Full-Time Engineers", "7+ years experience; REST/GraphQL microservices, PostgreSQL RLS schema, JWT authentication, video streaming pipeline."],
        ["EdTech UI/UX Designer", "Full-Time (Phase 1–3)", "8+ years experience; child-friendly interface aesthetics, teacher ergonomic workflows, accessibility (WCAG 2.1) standards."],
        ["Lead QA & Security Specialist", "Full-Time (100%)", "7+ years experience; automated test automation, real-device compatibility testing, load testing, OWASP vulnerability scanning."],
        ["Field Training & Support Specialist", "Full-Time (Phase 5–6)", "5+ years in teacher capacity building; user manual authoring, TOT delivery at DIET Gangtok, pilot support coordination."]
    ]
    create_styled_table(team_headers, team_rows, [Inches(1.8), Inches(1.3), Inches(3.4)])

    # -------------------------------------------------------------
    # SECTION 11: FORMAL DECLARATIONS & STATUTORY COMPLIANCE
    # -------------------------------------------------------------
    add_h1("11. Formal Declarations & Statutory Compliance")
    
    add_body(
        "We hereby declare and confirm the following contractual and professional commitments:",
        space_after=4
    )
    add_bullet(" We have completely evaluated the requirements of DIET Gangtok and unconditionally accept the scope, terms, and technical standards outlined.", "1. Unconditional Scope Acceptance:")
    add_bullet(" Our firm / consortium is not debarred, blacklisted, or penalized by the Government of India, the Government of Sikkim, or any multilateral funding agency.", "2. Non-Debarment & Legal Standing:")
    add_bullet(" 100% of all data (teacher profiles, classroom videos, student assessments, observation notes) remains the exclusive proprietary property of DIET Gangtok and the Education Department, Government of Sikkim. Zero commercial exploitation, advertising, or third-party data sharing will occur.", "3. Data Sovereignty & Child Privacy:")
    add_bullet(" Upon project sign-off, complete unencumbered ownership of the source code, database migration scripts, API definitions, and operational manuals will be formally handed over to DIET Gangtok.", "4. Complete Source Code & IP Handover:")

    add_body(
        "\nAuthorized Signatory & Seal of the Bidder:\n\n\n"
        "Name: ___________________________________________________\n"
        "Designation: ____________________________________________\n"
        "Company / Organization: _________________________________\n"
        "Date: ________________________  Place: Gangtok, Sikkim\n"
    )

    # Save to file
    output_docx = r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_Expression_Of_Interest_DIET_Gangtok.docx"
    doc.save(output_docx)
    print(f"Document successfully created: {output_docx}")

    # Also try to update Quzu_Phonics_Expression_Of_Interest.docx if not locked
    try:
        fallback_docx = r"d:\Bhawani Works\Project All\Mobile APP Development\Quzu_Phonics_Expression_Of_Interest.docx"
        doc.save(fallback_docx)
        print(f"Fallback docx also updated: {fallback_docx}")
    except Exception as e:
        print(f"Could not overwrite {fallback_docx} (file locked by Word): {e}")

if __name__ == "__main__":
    create_diet_eoi_document()
