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
    # DOCUMENT CONTENT
    # =============================================================
    
    # Title & Metadata
    add_main_title(
        "EXPRESSION OF INTEREST (EOI)",
        "End-to-End Design, Development, Cloud Deployment, and Technical Support of the Statewide Kuzu Phonics Mobile Application & Multi-Tier Governance Platform for DIET Gangtok (Full-Scale Statewide Implementation)"
    )

    meta_headers = ["Attribute", "Project & Submission Details"]
    meta_rows = [
        ["Project Title", "Statewide Kuzu Phonics Mobile Application & Hierarchical Learning Governance Platform"],
        ["Initiating Authority", "District Institute of Education and Training (DIET) Gangtok, Education Department, Government of Sikkim"],
        ["Program Mascot & Cultural Identity", "Kuzu (Snow Leopard) — Official Mascot of the 50th Statehood Celebration of Sikkim"],
        ["Project Classification", "Permanent Statewide Production System (Post-Pilot Full-Scale Implementation across Sikkim)"],
        ["Target Beneficiaries", "Early Childhood Literacy: All LKG & UKG Teachers, Students, Block & District Education Admins, DIET Master Trainers"],
        ["Submission Category", "Expression of Interest (EOI) for Full-Scale System Architecture, Workflow Design & Detailed Turnkey Costing"],
        ["Document Reference", "EOI-DIET-GTK-KP-2026-V3.0 (Revised Commercial Submission)"],
        ["Core Governance Hierarchy", "Super Admin (DIET Gangtok) → District Admins (Districts 1..N) → Block Admins (Blocks 1..N) → Teachers (LKG & UKG per School)"],
        ["Core Operational Paradigm", "Super Admin Direct Task Assignment to Registered Teachers + Scoped Monitoring by Upper Hierarchy"],
        ["Pedagogical Framework", "National Curriculum Framework for Foundational Stage (NCF-FS 2022: C-10.1 & C-10.3), Four Blocks Model & Sikkim HPC"],
        ["Commercial Envelope", "INR ₹ 5,50,000 (Rupees Five Lakhs Fifty Thousand Only) — Turnkey Fixed Price"],
        ["Submission Date", "November 2026"]
    ]
    create_styled_table(meta_headers, meta_rows, [Inches(2.2), Inches(4.3)])

    # SECTION 1: FORMAL LETTER OF SUBMISSION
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
        "Subject: Submission of Expression of Interest (EOI) for the Turnkey Design, Development, Cloud Deployment, Video Streaming Pipeline, and Technical Maintenance of the Statewide Kuzu Phonics Mobile Application & Multi-Tier Governance Platform (Full-Scale Statewide Implementation with Itemized Commercial Costing)",
        bold_prefix="",
        space_after=6
    )
    add_body("Respected Sir / Madam,", space_after=4)
    add_body(
        "We are honored to submit our formal Expression of Interest (EOI) to partner with the District Institute of Education and Training (DIET) Gangtok as the Technology Solution Provider for the design, development, cloud infrastructure setup, and operational support of the permanent, statewide Kuzu Phonics Mobile Application and Administrative Governance Platform.",
        space_after=6
    )
    add_body(
        "The Foundational Stage of literacy (LKG and UKG) represents the most decisive educational window for children in Sikkim, where English serves as the medium of instruction (R1). DIET Gangtok has already successfully designed, piloted, and concluded the initial Kuzu Phonics Pilot Project (July–November 2026), proving beyond doubt the efficacy of systematic phonological awareness and synthetic phonics. With the pilot phase now successfully concluded, DIET Gangtok and the Education Department are moving decisively to full-scale statewide adoption. Kuzu Phonics is no longer an experiment or pilot—it is now being established as the permanent foundational literacy platform across all government schools in Sikkim.",
        space_after=6
    )
    add_body(
        "To institutionalize this program at state scale, our proposed turnkey solution provides the complete digital ecosystem required post-training: (1) Rapid on-site mobile onboarding of two teachers per school (one LKG and one UKG) during DIET Gangtok training workshops; (2) Direct centralized task and activity assignment from Super Admin to registered teachers' mobile devices; (3) In-app recording and bandwidth-optimized video uploads demonstrating authentic classroom activity execution; (4) Scoped hierarchical monitoring consoles for Block and District Admins to supervise and verify schools in their jurisdiction; and (5) An offline-first local database engine ensuring uninterrupted classroom delivery across Sikkim's rugged mountain topography.",
        space_after=6
    )
    add_body(
        "In direct alignment with your procurement mandates, this submission includes a comprehensive architectural schema, post-training workflow blueprints, and a transparent, itemized App Development and Deployment Costing (Commercial Estimate) covering turnkey software development, cloud infrastructure sizing, and comprehensive 1-year maintenance.",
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

    # SECTION 2: EXECUTIVE SUMMARY & BACKGROUND
    add_h1("2. Executive Summary & Project Background")
    add_body(
        "The Kuzu Phonics initiative, spearheaded by DIET Gangtok (Education Department, Government of Sikkim), is the definitive early literacy program designed to guarantee foundational phonemic awareness and synthetic phonics mastery among early childhood learners across Sikkim.",
        space_after=6
    )
    add_body(
        "Named after Kuzu (the Snow Leopard)—the official mascot of the 50th Statehood Celebration of Sikkim—the program instills state pride, ecological consciousness, and joyful learning in young learners.",
        space_after=6
    )
    add_callout(
        "TRANSITIONING FROM PILOT SUCCESS TO STATEWIDE IMPLEMENTATION:\n"
        "The initial 2026 pilot project proved that 10–15 minutes of structured daily phonics activities creates dramatic gains in early reading decoding. However, running a statewide program across all 6 districts (Gangtok, Pakyong, Namchi, Gyalshing, Soreng, Mangan) and hundreds of schools without dedicated digital infrastructure is impossible. With the pilot successfully completed, DIET Gangtok is establishing Kuzu Phonics as an institutionalized, permanent statewide program. The proposed mobile application and cloud platform serves as the central operational backbone—empowering Super Admin to directly assign ongoing curriculum tasks to thousands of registered teachers, receiving verified classroom video evidence, and enabling Block and District administrators to monitor schools within their jurisdiction.",
        title="FROM CONCLUDED PILOT TO FULL-SCALE STATEWIDE OPERATIONAL PLATFORM",
        border_color="2B6CB0",
        bg_color="F0F4F8"
    )
    add_body("The full-scale statewide platform is built upon four architectural pillars:", space_after=4)
    add_bullet(" Enforces the exact 4-tier governance structure (Super Admin → District Admins → Block Admins → LKG & UKG Teachers) with strict descending visibility and complete horizontal tenant isolation.", "1. Hierarchical Multi-Tier RBAC:")
    add_bullet(" Super Admin can directly assign tasks, weekly phonics activities, and assessment schedules directly to registered teachers' mobile app feeds across the entire state or filtered by grade/district.", "2. Centralized Direct Task Assignment Engine:")
    add_bullet(" Lightweight on-device video recording and compression engine (reducing 100MB files to ~10-15MB) allowing teachers to submit classroom demonstration videos even over 2G/3G networks.", "3. Bandwidth-Optimized Video Evidence:")
    add_bullet(" Fully functional offline SQLite database enabling audio playback, activity planning, and assessment recording without active cellular coverage, with silent cloud delta-synchronization.", "4. Offline-First Hill-Terrain Architecture:")

    # SECTION 3: PEDAGOGICAL HERITAGE & STATEWIDE CURRICULUM
    add_h1("3. Pedagogical Heritage: Transitioning the Proven Pilot Curriculum into a Statewide Annual Learning Platform")
    add_body(
        "The guidelines tested during the 2026 pilot project established a scientifically rigorous, activity-oriented pedagogy aligned with the National Curriculum Framework for Foundational Stage (NCF-FS 2022) and the Language and Literacy Programme (LLP). For this full-scale statewide future project, the mobile app digitally formalizes and expands this framework into a repeatable annual teaching engine:",
        space_after=6
    )
    add_h2("3.1 Key Pedagogical Principles Embedded in the App")
    add_bullet(" Phonics instruction is strictly restricted to 10–15 minutes daily. The mobile app incorporates an intuitive countdown timer and quick-step micro-lesson format to prevent cognitive overload.", "Short, Daily Focused Drills (10–15 Mins):")
    add_bullet(" Incorporates Synthetic Phonics (pre-determined sequence of 44 English phonemes and symbols), Analytic Phonics (noticing sound patterns in known words like cat, cap, can), and Incidental Phonics (contextual spelling support during reading/writing).", "Tri-Partite Phonics Methodology:")
    add_bullet(" Seamlessly connects phonics with oral language development, vocabulary, reading comprehension, and writing, as recommended in NCF-FS 2022.", "Four Blocks Model of Literacy:")
    add_bullet(" Integrates high-definition pronunciation audio for the 44 English phonemes, native audio chants, and the official Kuzu Phonics Song directly inside the app to eliminate reliance on external streaming in the classroom.", "Integrated Audio & Song Player:")

    add_h2("3.2 Full-Scale Curricular Progression (Institutionalized Annual Syllabus)")
    add_body("The table below illustrates how the proven pilot curriculum is digitally codified into assignable, repeatable classroom modules for the statewide program:")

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
    add_body("The pilot project mandates two complementary assessment methods, which are natively integrated into the teacher's mobile application:", space_after=4)
    add_bullet(" In accordance with the pilot guidelines, teachers select 5–6 students each week for close observation. The app provides a one-tap Digital Checklist evaluating students on the official 3-level rubrics mandated by NCF-SE 2023 and the Sikkim Contextualised Holistic Progress Card (HPC): (1) Beginner [Participates with support]; (2) Developing [Participates with occasional support]; (3) Proficient [Participates independently].", "Method 1: Continuous Observation & Digital Checklists:")
    add_bullet(" Replaces loose paper logs with a structured digital form capturing: Student Name, Assessment Date, Phonics Skill, Specific Observation ('What happened?'), and Actionable Next Steps.", "Digital Anecdotal Records:")
    add_bullet(" Teachers use the device camera to photograph student worksheets, whiteboard exercises, and student notebook portfolios. Photos are geotagged, timestamped, and linked to student profiles for parental review and head teacher inspection.", "Method 2: Student Portfolio & Written Work Capture:")

    # SECTION 4: ADMINISTRATIVE HIERARCHY & RBAC
    add_h1("4. Administrative Hierarchy & Cascading RBAC Architecture")
    add_body("The operational hierarchy strictly mirrors the organizational structure of education governance in Sikkim, as depicted in the project architecture diagram. The platform enforces multi-tenant cascading Role-Based Access Control (RBAC) with a specialized dual-flow paradigm: (1) Direct Top-Down Task Assignment by Super Admin to Teachers, and (2) Scoped Upward Monitoring by the Upper Administrative Hierarchy:")
    add_callout(
        "CORE ARCHITECTURAL PRINCIPLE:\n"
        "1. DIRECT TASK ASSIGNMENT: Super Admin (DIET Gangtok) possesses direct centralized authority to assign phonics tasks, classroom activities, and assessment mandates directly to Registered Teachers (LKG and UKG) across the state, by district, by block, or by grade cohort.\n"
        "2. SCOPED HIERARCHICAL MONITORING: Every level in the upper hierarchy (Super Admin, District Admins, Block Admins) has real-time visibility to view, track, inspect, and evaluate teacher activities STRICTLY WITHIN THEIR JURISDICTIONAL SCOPE.\n"
        "• Super Admin: State-wide scope (all 6 districts, all blocks, all schools, all teachers).\n"
        "• District Admin: District scope (all child blocks, schools, and teachers in assigned district).\n"
        "• Block Admin: Block scope (all schools, LKG teachers, and UKG teachers in assigned block).\n"
        "• Horizontal Isolation: District 1 cannot see District 2; Block 1 cannot see Block 2.",
        title="DIRECT TASK ASSIGNMENT & SCOPED HIERARCHICAL MONITORING",
        border_color="1A365D",
        bg_color="F0F4F8"
    )

    rbac_headers = ["Hierarchical Tier", "Primary Role & Scope", "Task Assignment & Management Capabilities", "Scoped Monitoring & Visibility Boundaries"]
    rbac_rows = [
        [
            "Super Admin\n(DIET Gangtok)",
            "Central Program Leadership & State Governance\n(State-Wide Scope)",
            "• Direct task & activity assignment to all registered teachers statewide\n• Filter assignments by Grade (LKG vs. UKG), District, Block, or Cohort\n• Configure master pilot curriculum & scheduling rules\n• Create/manage District Admin accounts & training session QR codes",
            "• 100% unrestricted global visibility across all 6 districts, all blocks, schools, and teachers\n• State-wide compliance dashboards, master video repository, and SCERT export tools"
        ],
        [
            "District Admin\n(Districts 1..N)",
            "District Oversight & Block Coordination\n(District-Wide Scope)",
            "• Issue district-level academic circulars & training notifications\n• Onboard and manage Block Admin accounts within assigned district\n• Allocate district training quotas & monitor block participation",
            "• Strictly restricted to assigned District (e.g. Gangtok, Pakyong, Namchi)\n• View and monitor all teacher activities, submission rates, and videos within own district\n• ZERO visibility into peer districts (District 1 cannot view District 2)"
        ],
        [
            "Block Admin\n(Blocks 1..N)",
            "Grassroots Verification & Mentoring\n(Block-Wide Scope)",
            "• Verify teacher registration post-DIET training sessions\n• Manage school profiles & teacher assignments within the block\n• Provide pedagogical feedback (voice/text) on submitted videos",
            "• Strictly restricted to schools within the assigned Block\n• Daily Video Verification Panel: view, approve, or request re-submission of teacher videos\n• Track real-time school compliance and flag inactive teachers in the block\n• ZERO visibility into adjacent blocks (Block 1 cannot view Block 2)"
        ],
        [
            "Teachers\n(LKG & UKG per School)",
            "Classroom Instruction & Evidence Submission\n(Classroom Scope)",
            "• Receive direct task assignments pushed by Super Admin\n• Deliver 10-15 min daily phonics activities as per pilot guidelines\n• In-app video recording & compressed upload of student activities\n• Mark weekly student HPC checklists & anecdotal observation notes",
            "• Restricted strictly to assigned classroom, registered students, and task feeds\n• ZERO access to administrative controls, other schools, or peer teachers' private submissions"
        ]
    ]
    create_styled_table(rbac_headers, rbac_rows, [Inches(1.2), Inches(1.5), Inches(2.1), Inches(1.7)])

    # SECTION 5: POST-TRAINING OPERATIONAL WORKFLOW & VIDEO SUBMISSION SYSTEM
    add_h1("5. Post-Training Operational Workflow & Classroom Video Pipeline")
    add_body("The primary mandate of the Kuzu Phonics Mobile Application is to operationalize the training conducted by DIET Gangtok. The workflow below illustrates how the Super Admin directly assigns tasks to registered teachers, and how the upper hierarchy monitors classroom activity within their scope:")
    add_callout(
        "END-TO-END OPERATIONAL LIFECYCLE:\n"
        "Stage 1: In-Person DIET Training Attendance (2 Teachers per School: 1 LKG + 1 UKG summoned to DIET Gangtok).\n"
        "Stage 2: App Registration & Training Verification (Teachers scan DIET master QR code; certified on the spot).\n"
        "Stage 3: Direct Task Assignment by Super Admin (Super Admin pushes structured phonics tasks directly to registered teachers' mobile app feeds, segmented by LKG and UKG).\n"
        "Stage 4: Classroom Execution (Teacher delivers 10-15 min multisensory activity with students in school).\n"
        "Stage 5: In-App Video & Assessment Capture (Teacher records 1-3 min video; compressed on-device from 100MB to 10MB; offline queue auto-syncs).\n"
        "Stage 6: Scoped Monitoring & Verification by Upper Hierarchy (Block Admin approves video within block scope; District Admin monitors district-wide progress; Super Admin tracks state-wide impact).",
        title="END-TO-END OPERATIONAL LIFECYCLE (TOP-DOWN ASSIGNMENT & SCOPED MONITORING)",
        border_color="2B6CB0",
        bg_color="F0F4F8"
    )

    add_h2("5.1 Detailed Operational Mechanics")
    add_bullet(" Each school sends two teachers: one for Class LKG and one for Class UKG. Teachers install the app, enter School UDISE, and scan the dynamic session QR code presented by DIET Master Trainers. The app certifies the teacher and enrolls them into the active teaching roster.", "Stage 1 & 2: Training Attendance & On-Site Registration:")
    add_bullet(" Immediately after training, the Super Admin (DIET Gangtok) directly assigns activities to the registered teachers via the Central Command Portal. Super Admin can push weekly tasks (e.g., 'Race Car Blending' for July, 'Word Joins' for August, 'Digraph Bingo' for September) either statewide or filtered by Grade (LKG vs. UKG), District, or Block. Teachers receive instant push notifications and rich task cards containing step-by-step guides, TLM checklists, and Interactive Reference Demonstration Videos (featuring model classroom demos by DIET trainers, clickable phoneme audio hotspots, slow-motion mouth articulation guides, and offline pre-caching for mountain classrooms).", "Stage 3: Direct Task Assignment & Interactive Activity References:")
    add_bullet(" Teachers conduct the assigned activity in their classrooms and launch the in-app camera to record 1–3 minutes of authentic student demonstration. An embedded FFmpeg engine compresses the video on the device by 85% (100MB → 10–15MB). Submissions include student HPC checklists (Beginner, Developing, Proficient) and anecdotal notes. If offline, submissions queue in local SQLite and auto-sync when network is detected.", "Stage 4 & 5: Classroom Execution & In-App Video Upload Pipeline:")
    add_bullet(" The upper administrative hierarchy actively monitors teacher activity through scope-restricted dashboards: (a) Block Admins operate the daily Video Verification Panel for their block, watching videos and providing pedagogical feedback; (b) District Admins monitor district-wide completion rates, block rankings, and conduct video spot-checks; (c) Super Admin (DIET Gangtok) monitors state-wide compliance, tracks learning outcome attainment, and curates exemplary videos into the state digital repository.", "Stage 6: Scoped Monitoring, Verification & Mentoring by Upper Hierarchy:")

    # SECTION 6: TECHNICAL ARCHITECTURE & STACK
    add_h1("6. Technical Architecture & Technology Stack")
    add_body("The Kuzu Phonics platform is architected according to modern enterprise principles: decoupled microservices, high-performance cross-platform mobile execution, cloud-native storage, and military-grade data protection.")

    tech_headers = ["Layer", "Technology Selected", "Technical Rationale for Sikkim Educational Deployment"]
    tech_rows = [
        [
            "Mobile Application\n(Android & iOS)",
            "Flutter 3.x (Dart)",
            "• Single codebase delivering native 60fps performance on Android & iOS\n• Outstanding hardware acceleration on budget devices (2GB RAM, Android 9+)\n• Native camera, microphone, and background audio service integration\n• High reliability in offline execution"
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

    add_h2("6.1 Future-Proof Modular Architecture & Plug-and-Play Extensibility")
    add_body(
        "A foundational design imperative of the Kuzu platform is Future-Proof Modular Extensibility (Open-Closed Architectural Principle: open for extension, closed for modification). Rather than building a monolithic single-purpose app, the entire system is architected as decoupled, independent domain modules. This guarantees that DIET Gangtok and the Education Department can effortlessly plug in new academic subjects, additional grade levels, or specialized governance tools in the future without refactoring existing code or disrupting active school operations:",
        space_after=4
    )

    ext_headers = ["Architectural Layer", "Modularity Design Pattern", "Future Expansion Capability & Near-Future Use Cases"]
    ext_rows = [
        [
            "Backend Domain Decoupling\n(Clean Architecture)",
            "Modular Monolith / Domain-Driven Design (DDD)",
            "• Every functional capability lives in an isolated domain module (auth, phonics, tasks, rubrics, verifications).\n• Adding a future module (e.g., 'Numeracy / Math' or 'Class 1–3 FLN') simply requires adding a new domain folder with its own routes, without touching existing phonics logic.\n• Event-driven hooks (onTaskSubmitted, onVideoVerified) allow future notification or analytics services to subscribe seamlessly."
        ],
        [
            "Database Schema Agility\n(PostgreSQL 16)",
            "Universal Core Entities +\nPolymorphic JSONB Schemas",
            "• Core entities (Districts, Blocks, Schools, Teachers, Students) are universal and grade-agnostic.\n• Task definitions and evaluation rubrics utilize structured JSONB payloads, allowing new activity types, interactive formats, or HPC grading criteria to be introduced instantly with zero database migrations.\n• Schema namespacing ensures new subject databases can be isolated safely."
        ],
        [
            "Mobile App Feature Architecture\n(Flutter)",
            "Feature-First Clean Architecture\n(Bloc / Riverpod State)",
            "• Mobile codebase is partitioned into self-contained feature packages (features/phonics, features/video, features/assessment).\n• Dynamic Module Registry: The teacher's home grid dynamically displays modules enabled for their profile via backend feature flags (e.g., adding a 'Numeracy' or 'Storytelling' card).\n• Shared core services (offline SQLite, media compression, network sync) serve all current and future modules."
        ],
        [
            "Administrative Extensibility\n(Web Portals)",
            "Dynamic Role-Permission Navigation &\nMicro-Frontends",
            "• Admin portal sidebars render dynamically based on active module permissions in the database.\n• When DIET Gangtok activates a new module, its monitoring dashboard, verification panel, and reporting tools automatically populate in the navigation menu for authorized personnel."
        ]
    ]
    create_styled_table(ext_headers, ext_rows, [Inches(1.5), Inches(1.8), Inches(3.2)])

    add_callout(
        "PRE-PLANNED FUTURE EXPANSION MODULES (PLUG-AND-PLAY READY):\n"
        "1. Foundational Numeracy Module ('Kuzu Ganit'): Counting, number sense, and math manipulatives using the exact same video & rubric pipeline.\n"
        "2. Primary School Grade Expansion: Seamless upward scaling to Class 1, Class 2, and Class 3 FLN roadmaps.\n"
        "3. Holistic Progress Card (HPC) PDF Generator: Automated 360-degree student report cards compliant with NCF-FS / CBSE guidelines.\n"
        "4. Live Virtual Mentoring & Masterclass Clinic: Direct video consultation between DIET Master Trainers and remote rural teachers.\n"
        "5. Automated AI Pronunciation & Voice Assessor: Local speech recognition for immediate student phoneme evaluation.",
        title="FUTURE EXPANSION ROADMAP (DESIGNED FOR EFFORTLESS ADDITION)",
        border_color="2B6CB0",
        bg_color="F0F4F8"
    )

    # SECTION 7: DETAILED APP DEVELOPMENT COSTING (BUDGET: INR 5.50 LAKHS)
    add_h1("7. Turnkey App Development Costing & Commercial Proposal (Budget: ₹ 5.50 Lakhs)")
    add_body(
        "To deliver a robust, enterprise-grade, statewide digital governance and instructional platform within the revised financial envelope of ₹ 5,50,000 (Rupees Five Lakhs Fifty Thousand Only), our engineering strategy encompasses complete turnkey software development, deep mountain-terrain offline synchronization, on-device video optimization, full 4-tier hierarchical governance, integrated Holistic Progress Card (HPC) reporting, security hardening, capacity building, and an extended 1-year (12-month) comprehensive support and maintenance agreement. This delivers 100% of the functional, pedagogical, and administrative requirements mandated by DIET Gangtok and the Education Department, Government of Sikkim.",
        space_after=6
    )

    cost_headers = ["Module Ref", "Functional Module & Scope Description", "Development Methodology", "Commercial Cost (INR ₹)"]
    cost_rows = [
        [
            "MOD-01",
            "Cross-Platform Mobile Application (Class LKG & UKG Teachers):\n"
            "• Teacher registration, school UDISE & training QR verification\n"
            "• Grade-tailored (LKG & UKG) weekly phonics activity roadmaps (centrally assigned by DIET Gangtok, followed & executed by teachers)\n"
            "• Interactive Reference Videos: Model teaching demos with clickable phoneme audio hotspots, slow-mo mouth articulation, in-video checkpoints & offline pre-caching\n"
            "• Integrated studio audio player for 44 phonemes & Kuzu Phonics Song\n"
            "• In-app camera, video recording sandbox (1-3 min) & preview\n"
            "• Digital 3-level assessment checklists (Beginner, Developing, Proficient)\n"
            "• Anecdotal record logger ('What happened?' & 'Next steps') & roll call\n"
            "• Geotagged student portfolio work and worksheet photo capture",
            "Unified Cross-Platform Core\n(Senior Mobile Engineers)",
            "₹ 1,25,000"
        ],
        [
            "MOD-02",
            "Client-Side Video Compression & Media Optimization Engine:\n"
            "• Embedded FFmpeg mobile transcoding pipeline on device (H.264 / AAC)\n"
            "• 85% bandwidth reduction algorithms (100MB raw video → 10–15MB)\n"
            "• Automatic video poster thumbnail generation & duration constraints\n"
            "• Audio track normalization for classroom acoustic clarity in hill schools",
            "Embedded Media Core\n(Mobile Media Specialist)",
            "₹ 55,000"
        ],
        [
            "MOD-03",
            "Offline-First SQLite Caching, Hill-Terrain Delta-Sync & Resumable Protocol:\n"
            "• Local encrypted SQLite database caching for remote mountain schools\n"
            "• Network state listener with automatic background retry daemon\n"
            "• Chunked resumable video upload protocol over weak 2G/3G/4G networks\n"
            "• Conflict-free event reconciliation when device returns online",
            "SQLite / Delta Worker\n(Mobile & DB Engineer)",
            "₹ 60,000"
        ],
        [
            "MOD-04",
            "Enterprise Cloud Backend Core API, Multi-Tier RBAC & Database Services:\n"
            "• High-throughput asynchronous FastAPI / Node.js REST microservices\n"
            "• PostgreSQL 16 schema with Row-Level Security (RLS) multi-tenancy\n"
            "• 4-tier cascading permission engine (Super Admin → District → Block → Teacher)\n"
            "• Direct Task Assignment API: Super Admin dispatches tasks directly to teachers\n"
            "• JWT token authentication, refresh flows, rate-limiting & audit logging",
            "Containerized Backend\n(Cloud Backend Architect)",
            "₹ 95,000"
        ],
        [
            "MOD-05",
            "Multi-Tier Web Administrative Portals & Direct Command Center:\n"
            "• Super Admin (DIET Gangtok) State Command Portal & Direct Task Allocator\n"
            "• Interactive Reference Video & Cue-Point Manager (upload model videos & map timestamps)\n"
            "• District Admin Monitoring & Comparative Block Dashboards (6 Districts)\n"
            "• Block Admin Video Verification Panel & School Compliance Tracker\n"
            "• Pedagogical feedback & text/voice mentoring interface\n"
            "• Automated Excel/PDF progress reports for SCERT & Samagra Shiksha",
            "Responsive Web Portals\n(Full-Stack Web Dev)",
            "₹ 85,000"
        ],
        [
            "MOD-06",
            "Integrated Foundation Modules: Holistic Progress Card (HPC) & Numeracy Readiness:\n"
            "• Automated 360-degree Student Holistic Progress Card (HPC) PDF Generator compliant with NCF-FS / Sikkim context\n"
            "• Plug-and-Play Foundational Numeracy ('Kuzu Ganit') early math manipulatives & activity framework\n"
            "• Scalable domain entity hooks for seamless future primary grade scaling (Classes 1–3)",
            "Modular DDD Framework\n(Full-Stack Architect)",
            "₹ 50,000"
        ],
        [
            "MOD-07",
            "System Testing, Security Hardening, DPDP Act Alignment & Deployment:\n"
            "• Real-device testing across entry-level Android smartphones (Android 9 to 15)\n"
            "• India Digital Personal Data Protection (DPDP) Act 2023 compliance & student privacy\n"
            "• Production APK compilation, code signing & Sikkim SDC / Cloud Docker deployment\n"
            "• SSL/TLS 1.3 encryption, secure pre-signed media URLs & OWASP Mobile hardening",
            "QA, Security & DevOps\n(Security Engineer)",
            "₹ 40,000"
        ],
        [
            "MOD-08",
            "Capacity Building, Bilingual User Manuals & 1-Year Comprehensive SLA Support:\n"
            "• Illustrated bilingual digital PDF User Guides (Teacher, Block, District, Super Admin in English & Nepali/Hindi)\n"
            "• In-person Master Trainer onboarding walkthrough at DIET Gangtok\n"
            "• 12 Months (1 Full Year) of post-launch comprehensive maintenance, server monitoring, bug fixes & technical helpdesk",
            "Training & Support SLA\n(Support Engineering)",
            "₹ 40,000"
        ]
    ]
    create_styled_table(cost_headers, cost_rows, [Inches(1.0), Inches(2.9), Inches(1.4), Inches(1.2)])

    # Cost Summary Table
    add_h2("7.2 Commercial Summary & Budget Realignment")
    summary_headers = ["Commercial Component", "Financial Amount (INR ₹)", "Notes & Terms"]
    summary_rows = [
        ["Total Turnkey Software Development & Modules (MOD-01 to MOD-07)", "₹ 5,10,000", "Fixed-price contract covering mobile app, cloud backend, web portals, HPC generator & deployment"],
        ["Capacity Building, Bilingual Manuals & 1-Year Support SLA (MOD-08)", "₹ 40,000", "Comprehensive DIET handover, illustrated bilingual manuals & 12-month full maintenance SLA"],
        ["TOTAL CONTRACT VALUE (Turnkey Fixed Price)", "₹ 5,50,000", "Rupees Five Lakhs Fifty Thousand Only (Enterprise Statewide Implementation for DIET Gangtok)"],
        ["GST Breakdown Option (If inclusive of 18% GST)", "Base: ₹ 4,66,102\nGST: ₹ 83,898", "Total invoice value strictly capped at ₹ 5,50,000 (Rupees Five Lakhs Fifty Thousand All-Inclusive)"]
    ]
    create_styled_table(summary_headers, summary_rows, [Inches(2.5), Inches(1.5), Inches(2.5)])

    add_h2("7.3 Zero-Cost Government Cloud & Economical Hosting Options")
    add_body(
        "To protect project finances, cloud infrastructure can be hosted at zero recurring cost through official state government channels, or on ultra-low-cost managed Linux VPS:",
        space_after=4
    )

    infra_headers = ["Hosting Strategy", "Platform & Sizing", "Monthly Outlay", "Annual Cost & Rationale"]
    infra_rows = [
        ["Option A: Govt Cloud (Recommended)", "Sikkim State Data Centre (SDC) / NIC / MeghRaj (GI Cloud)", "₹ 0 / month", "FREE: Official government IT infrastructure for state education projects"],
        ["Option B: Economical Cloud VPS", "Linux VPS (4 vCPU, 8GB RAM, 100GB SSD) on Hostinger / Lightsail", "₹ 1,200 / month", "₹ 14,400 / year: Highly cost-effective commercial hosting tier"],
        ["Media Storage (Video / Audio)", "Object Storage / MinIO with automated local retention policies", "₹ 500 / month", "₹ 6,000 / year: Scalable media storage for compressed classroom videos"]
    ]
    create_styled_table(infra_headers, infra_rows, [Inches(1.8), Inches(2.2), Inches(1.1), Inches(1.4)])

    add_h2("7.4 Milestone-Linked Payment Schedule (Aligned with ₹ 5.50 Lakhs)")
    add_body(
        "Payments are tied directly to tangible software deliverables across the development lifecycle:"
    )

    mile_headers = ["Milestone", "Project Deliverable & Verification Trigger", "Payment %", "Amount (INR ₹)"]
    mile_rows = [
        ["Milestone 1", "Signing of Agreement, Inception Report, UI/UX Wireframes & Architecture Freeze", "20 %", "₹ 1,10,000"],
        ["Milestone 2", "Core Backend Architecture, PostgreSQL Schema, 4-Tier RBAC & Direct Task APIs", "25 %", "₹ 1,37,500"],
        ["Milestone 3", "Mobile App Feature Complete (LKG/UKG Phonics Audio, Video Camera, Interactive Reference Videos & Offline Engine)", "25 %", "₹ 1,37,500"],
        ["Milestone 4", "Web Administrative Portals (DIET Gangtok State Command Center, 6 District Dashboards & Block Video Verification Panel) + HPC Report Generator", "15 %", "₹ 82,500"],
        ["Milestone 5", "Security Hardening, VAPT Compliance, Master Trainer Capacity Building, Bilingual Manuals, Statewide Production Go-Live & Final Handover", "15 %", "₹ 82,500"],
        ["TOTAL", "Full Turnkey Contract Settlement across 5 Defined Milestones", "100 %", "₹ 5,50,000"]
    ]
    create_styled_table(mile_headers, mile_rows, [Inches(1.0), Inches(3.2), Inches(1.0), Inches(1.3)])

    # SECTION 8: IMPLEMENTATION ROADMAP (FAST-TRACK 8 WEEKS)
    add_h1("8. Implementation Roadmap & Delivery Timeline (Fast-Track 8 Weeks)")
    add_body(
        "By employing rapid agile sprints, the end-to-end platform can be delivered and deployed within an accelerated 8-week timeline:",
        space_after=4
    )
    road_headers = ["Phase & Period", "Core Work Activities", "Key Deliverables"]
    road_rows = [
        [
            "Phase 1: Inception & Architecture\n(Weeks 1 – 2)",
            "• Stakeholder alignment with DIET Gangtok academic team\n• Database schema setup (PostgreSQL RLS) & 4-tier RBAC definition\n• Interactive UI wireframes for mobile app and admin dashboards",
            "• Approved System Architecture Document\n• Complete UI/UX Wireframes\n• Core API Swagger Specs"
        ],
        [
            "Phase 2: Mobile App Development\n(Weeks 3 – 5)",
            "• Flutter mobile front-end implementation (Class LKG & UKG roadmaps)\n• Integrated studio audio player (44 phonemes + Kuzu Phonics Song)\n• In-app video recording sandbox & embedded FFmpeg compression (85% reduction)\n• Digital 3-level assessment checklists & offline SQLite caching",
            "• Functional Mobile APK Build\n• Working on-device video compression\n• Classroom activity screens"
        ],
        [
            "Phase 3: Web Portals & Sync Engine\n(Weeks 6 – 7)",
            "• Web dashboards for Super Admin (DIET), District Admins & Block Admins\n• Block Admin Video Verification Panel & Direct Task Assignment Console\n• Offline delta-sync testing under simulated weak network conditions\n• Security configuration, SSL certificates & API rate limiting",
            "• Web Administrative Portals\n• Verified Video Verification Panel\n• End-to-end sync validation"
        ],
        [
            "Phase 4: UAT, Training & Statewide Go-Live\n(Week 8)",
            "• User Acceptance Testing (UAT) with DIET Gangtok faculty\n• Illustrated digital PDF user manuals for teachers and administrators\n• Master onboarding session at DIET Gangtok & statewide production deployment",
            "• Live Production System\n• Signed UAT Certificate\n• Complete Source Code Handover"
        ]
    ]
    create_styled_table(road_headers, road_rows, [Inches(1.6), Inches(2.7), Inches(2.2)])

    # SECTION 9: RISK MANAGEMENT & MITIGATION
    add_h1("9. Risk Analysis & Mitigation Strategies for Sikkim Field Realities")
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

    # SECTION 10: PROPOSED TEAM STRUCTURE
    add_h1("10. Proposed Project Team & Organizational Governance")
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

    # SECTION 11: FORMAL DECLARATIONS
    add_h1("11. Formal Declarations & Statutory Compliance")
    add_body("We hereby declare and confirm the following contractual and professional commitments:", space_after=4)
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

    # Save with graceful lock handling across possible filenames
    targets = [
        r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_EOI_Latest.docx",
        r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_EOI_Latest_latest.docx",
        r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_Expression_Of_Interest_Statewide.docx",
        r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_Expression_Of_Interest_DIET_Gangtok_Updated.docx",
        r"d:\Bhawani Works\Project All\Mobile APP Development\Kuzu_Phonics_Expression_Of_Interest_DIET_Gangtok.docx"
    ]
    saved = []
    for path in targets:
        try:
            doc.save(path)
            saved.append(path)
        except PermissionError:
            pass
        except Exception as e:
            print(f"Error saving to {path}: {e}")
    if saved:
        print(f"Document successfully saved to: {', '.join(saved)}")
    else:
        print("Warning: All target docx files were locked by Word.")

if __name__ == "__main__":
    create_diet_eoi_document()
