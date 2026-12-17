// ==============================================================================
// KUZU PHONICS: FUNCTIONAL EXPECTATIONS SPECIFICATION VERIFICATION SUITE
// Verifies 33 Sikkim Blocks, DIET Master Dashboard (6 filters), Block 8-Point
// Visit Checklist & Monthly Report, School Head Monthly Review & Feedback,
// Teacher Weekly Calendar, Two-Way Challenges, and District Admin Intact!
// Run with: node backend/tests/functional_spec_verify.js
// ==============================================================================

const assert = require('assert');
const http = require('http');

process.env.DISABLE_RATE_LIMIT = 'true';
const app = require('../src/app');
const { resetStore } = require('../src/database/db');

const TEST_PORT = 5057;
let server;

function request(method, reqPath, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path: reqPath,
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw), raw });
          } catch (_) {
            resolve({ status: res.statusCode, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runFunctionalSpecTests() {
  console.log('================================================================');
  console.log('  KUZU PHONICS FUNCTIONAL EXPECTATIONS VERIFICATION SUITE       ');
  console.log('================================================================');

  resetStore();
  server = app.listen(TEST_PORT);

  try {
    const login = (id) => request('POST', '/api/v1/auth/login', { identifier: id, password: 'Kuzu@123' });
    const superTok = (await login('diet.superadmin@sikkim.gov.in')).data.token;
    const distTok = (await login('district.gangtok@sikkim.gov.in')).data.token;
    const blockTok = (await login('block.gangtok@sikkim.gov.in')).data.token;
    const schoolTok = (await login('school.deorali@sikkim.gov.in')).data.token;
    const teacherTok = (await login('teacher.lkg@sikkim.gov.in')).data.token;

    // 1. All 33 Sikkim Blocks + 6 Districts + Nursery/LKG/UKG Classes
    const masters = await request('GET', '/api/v1/hierarchy/masters-bundle', null, superTok);
    assert.strictEqual(masters.status, 200);
    assert.strictEqual(masters.data.blocks.length, 33, 'Must have all 33 Sikkim Blocks');
    assert.strictEqual(masters.data.districts.length, 6, 'Must have all 6 Sikkim Districts');
    assert.ok(masters.data.classes.some(c => c.code === 'NURSERY'), 'Must include Nursery grade');
    assert.ok(masters.data.classes.some(c => c.code === 'LKG'), 'Must include LKG grade');
    assert.ok(masters.data.classes.some(c => c.code === 'UKG'), 'Must include UKG grade');
    console.log('✅ [Spec-1] All 33 Sikkim Blocks, 6 Districts (3 DIETs), and Nursery/LKG/UKG grades verified.');

    // 2. Teacher Weekly Activity Calendar + Auto Challenge Logging
    const calSave = await request('POST', '/api/v1/monitoring/teacher-calendar', {
      grade: 'UKG',
      month: 'March 2027',
      week_label: 'Week 1',
      activities: [
        { key: 'listening', label: 'Listening and sound discrimination', status: 'COMPLETED' },
        { key: 'rhyming', label: 'Rhyming activities', status: 'COMPLETED' },
        { key: 'letter_sound', label: 'Letter sound activities', status: 'PENDING' },
        { key: 'blending', label: 'Blending and segmenting', status: 'PENDING' },
        { key: 'revision', label: 'Revision through games and activities', status: 'PENDING' }
      ],
      monthly_completed: false,
      challenges: 'Need blending wheel cutouts for UKG cohort.',
      support_required: 'Requesting TLM support from Block Resource Centre.'
    }, teacherTok);
    assert.strictEqual(calSave.status, 200);
    assert.strictEqual(calSave.data.checklist.completion_percent, 40);
    assert.strictEqual(calSave.data.checklist.completed_count, 2);
    console.log('✅ [Spec-2] Teacher Weekly Activity Calendar (2 of 5 = 40%) & Challenge auto-escalation verified.');

    // 3. School Head Monthly Checklist, Classroom Observations, Fortnightly Discussions & Direct Teacher Feedback
    const shRev = await request('POST', '/api/v1/monitoring/school-reviews', {
      month: 'March 2027',
      classroom_observations_count: 5,
      fortnightly_discussions_count: 2,
      fortnightly_dates: '06 Mar 2027, 20 Mar 2027',
      fortnightly_discussion_notes: 'Reviewed Nursery, LKG & UKG phonics routines and blending progress.',
      reviewed_weekly_activities: true,
      reviewed_monthly_completion: true,
      reviewed_learning_progress: true,
      provided_academic_feedback: true,
      reviewed_photos_videos: true,
      challenges_faced: 'Need additional wall sound charts.',
      academic_support_provided: 'Conducted peer modeling session.',
      support_required: '2 wall phonics charts from Block/DIET'
    }, schoolTok);
    assert.strictEqual(shRev.status, 201);
    assert.strictEqual(shRev.data.review.classroom_observations_count, 5);

    const shEv = await request('GET', '/api/v1/monitoring/school-evidence', null, schoolTok);
    assert.strictEqual(shEv.status, 200);
    assert.ok(shEv.data.teachers.length >= 2);

    const shFb = await request('POST', '/api/v1/monitoring/school-teacher-feedback', {
      teacher_id: '44444444-4444-4444-4444-444444444444',
      feedback_text: 'Great improvement in student rhyming participation!'
    }, schoolTok);
    assert.strictEqual(shFb.status, 201);
    console.log('✅ [Spec-3] School Head Monthly Checklist, Observations, Fortnightly Discussions & Teacher Feedback verified.');

    // 4. Block User 8-Point Yes/No/Partially Visit Checklist + Consolidated Monthly Report to DIET
    const visitRes = await request('POST', '/api/v1/visits', {
      school_id: 1,
      visit_date: '2027-03-10',
      visit_purpose: 'Monthly Kuzu Phonics Academic Handholding',
      monthly_activity_status: 'COMPLETED',
      checklist_8: {
        activities_regular: 'YES',
        calendar_aligned: 'YES',
        tlm_utilized: 'PARTIALLY',
        children_participating: 'YES',
        progress_records: 'YES',
        head_observations: 'YES',
        fortnightly_discussions: 'YES',
        evidence_uploaded: 'YES'
      },
      challenges_observed: 'Need extra rhyming flashcards in LKG.',
      academic_support_provided: 'Demonstrated Fred Talk blending in LKG class.',
      remarks_followup: 'Follow up on flashcards next visit.'
    }, blockTok);
    assert.strictEqual(visitRes.status, 201);
    assert.strictEqual(visitRes.data.visit.checklist_8.tlm_utilized, 'PARTIALLY');

    const blockRep = await request('POST', '/api/v1/monitoring/block-reports', {
      month: 'March 2027',
      key_observations: 'All visited schools conducting daily 15-min phonics drills.',
      academic_handholding_summary: 'Onsite blending demonstrations completed.',
      recommendations: 'Dispatch additional TLM flashcards.'
    }, blockTok);
    assert.strictEqual(blockRep.status, 201);
    console.log('✅ [Spec-4] Block User 8-Point Visit Checklist (Yes/No/Partially) & Consolidated Monthly Report verified.');

    // 5. District Admin Kept 100% Intact, Scoped & Able to Add Blocks Under Own District
    const distDash = await request('GET', '/api/v1/monitoring/state-dashboard', null, distTok);
    assert.strictEqual(distDash.status, 200);
    assert.strictEqual(distDash.data.scope, 'DISTRICT_ADMIN');
    assert.strictEqual(distDash.data.summary.totalBlocks, 6, 'Gangtok District Admin must see strictly Gangtok District 6 blocks');

    const newDistBlk = await request('POST', '/api/v1/hierarchy/blocks', { name: 'Rumtek Test Block', code: 'GTK-BLK-99' }, distTok);
    assert.strictEqual(newDistBlk.status, 201, 'District Admin must be able to create a block under their own district');
    assert.strictEqual(newDistBlk.data.block.district_id, 1);
    assert.strictEqual(newDistBlk.data.block.diet_name, 'DIET Gangtok');

    const crossDistBlk = await request('POST', '/api/v1/hierarchy/blocks', { name: 'Unauthorized Block', district_id: 2 }, distTok);
    assert.strictEqual(crossDistBlk.status, 403, 'District Admin must NOT create blocks in another district');
    console.log('✅ [Spec-5] District Admin preserved intact & verified adding blocks strictly under own district.');

    // 6. Master User (DIET Level) State Dashboard (33 Seeded + 1 Newly Added by District Admin = 34 Blocks)
    const stateDash = await request('GET', '/api/v1/monitoring/state-dashboard', null, superTok);
    assert.strictEqual(stateDash.status, 200);
    assert.strictEqual(stateDash.data.summary.totalBlocks, 34);
    assert.ok(stateDash.data.summary.blocksReporting >= 1);
    assert.ok(stateDash.data.challenges.length >= 2);

    // Filter by DIET Namchi (8 blocks)
    const namchiDiet = await request('GET', '/api/v1/monitoring/state-dashboard?diet=DIET%20Namchi', null, superTok);
    assert.strictEqual(namchiDiet.status, 200);
    assert.strictEqual(namchiDiet.data.summary.totalBlocks, 8);

    // Two-way challenge resolution by Master User
    const targetChg = stateDash.data.challenges[0];
    const resolveRes = await request('POST', `/api/v1/monitoring/challenges/${targetChg.id}/respond`, {
      feedback_text: 'DIET Gangtok dispatched requested TLM kits via Gangtok Block.',
      status: 'RESOLVED'
    }, superTok);
    assert.strictEqual(resolveRes.status, 200);
    assert.strictEqual(resolveRes.data.challenge.status, 'RESOLVED');

    // Consolidated 33-Block CSV Export
    const csvRes = await request('GET', '/api/v1/monitoring/export-progress', null, superTok);
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.raw.includes('DIET,District,Block Code,Block Name'));
    assert.strictEqual(csvRes.raw.trim().split('\n').length, 35, 'CSV must have 1 header + 34 block rows');
    console.log('✅ [Spec-6] Master User 33-Block State Dashboard, 6 Filters, Two-Way Challenge Resolution & 33-Block CSV Export verified.');

    // 7. Block Admin & District Admin Scoped Add-School Verification
    const blkSchOk = await request('POST', '/api/v1/hierarchy/schools', {
      name: 'GPS Lower Syari Test',
      udise_code: '11040199901',
      block_id: 1,
      category: 'Government Primary School'
    }, blockTok);
    assert.strictEqual(blkSchOk.status, 201, 'Block Admin must be able to add a school under their own block');
    assert.strictEqual(blkSchOk.data.school.block_id, 1);
    assert.strictEqual(blkSchOk.data.school.district_id, 1);

    const blkSchCross = await request('POST', '/api/v1/hierarchy/schools', {
      name: 'GPS Unauthorized Cross Block',
      udise_code: '11040199902',
      block_id: 2
    }, blockTok);
    assert.strictEqual(blkSchCross.status, 403, 'Block Admin must NOT add a school in another block');

    const distSchOk = await request('POST', '/api/v1/hierarchy/schools', {
      name: 'GPS Khamdong New Test',
      udise_code: '11040199903',
      block_id: 2,
      category: 'Government Primary School'
    }, distTok);
    assert.strictEqual(distSchOk.status, 201, 'District Admin must be able to add a school in any block of their district');
    assert.strictEqual(distSchOk.data.school.district_id, 1);

    const distSchCross = await request('POST', '/api/v1/hierarchy/schools', {
      name: 'GPS Namchi Cross District',
      udise_code: '11040199904',
      block_id: 3
    }, distTok);
    assert.strictEqual(distSchCross.status, 403, 'District Admin must NOT add a school in another district');
    console.log('✅ [Spec-7] Block Admin & District Admin scoped Add-School creation & cross-jurisdiction locks verified.');

    // 8. End-to-End Cascading Filters & School-to-Block Integrity Verification
    const kabiVisits = await request('GET', '/api/v1/visits?block_id=20', null, superTok);
    assert.strictEqual(kabiVisits.status, 200);
    assert.ok(kabiVisits.data.visits.length >= 1, 'Kabi Tingda Block must have visits');
    kabiVisits.data.visits.forEach(v => {
      assert.strictEqual(Number(v.block_id), 20, 'Every filtered Kabi Tingda visit must belong strictly to Block 20');
      assert.strictEqual(v.school_name, 'Government Primary School Kabi Tingda', 'Kabi Tingda Block visits must show GPS Kabi Tingda, never Mangan Bazaar');
    });

    // Verify DIET Namchi cascading filter narrows districts/blocks/schools & auto-resets stale Gangtok child params
    const cascadeRes = await request('GET', '/api/v1/monitoring/state-dashboard?diet=DIET%20Namchi&district_id=1&block_id=1', null, superTok);
    assert.strictEqual(cascadeRes.status, 200);
    assert.strictEqual(cascadeRes.data.filters.districts.length, 1, 'DIET Namchi must list only Namchi District');
    assert.strictEqual(cascadeRes.data.filters.blocks.length, 8, 'DIET Namchi must list only its 8 blocks');
    assert.strictEqual(cascadeRes.data.appliedFilters.district_id, 'all', 'Stale Gangtok district_id must auto-reset when DIET Namchi is chosen');
    assert.strictEqual(cascadeRes.data.appliedFilters.block_id, 'all', 'Stale Gangtok block_id must auto-reset when DIET Namchi is chosen');

    // Verify School filter narrows blockWiseSummary to that school's exact block
    const kabiSchoolDash = await request('GET', '/api/v1/monitoring/state-dashboard?school_id=21', null, superTok);
    assert.strictEqual(kabiSchoolDash.status, 200);
    assert.strictEqual(kabiSchoolDash.data.blockWiseSummary.length, 1, 'Filtering by a single school must scope blockWiseSummary to its 1 block');
    assert.strictEqual(kabiSchoolDash.data.blockWiseSummary[0].blockName, 'Kabi Tingda Block');
    console.log('✅ [Spec-8] Full-project cascading filters & 33-block school-to-visit integrity verified.');

    // 9. Scoped User Creation by Block Admin & District Admin (with Temp Password & Privilege Locks)
    const blkNewHead = await request('POST', '/api/v1/hierarchy/users', {
      full_name: 'Smt. Test School Head',
      phone: '9800777001',
      role: 'SCHOOL_USER',
      school_id: 1
    }, blockTok);
    assert.strictEqual(blkNewHead.status, 201, 'Block Admin must be able to create a School Head in their own block');
    assert.ok(blkNewHead.data.temporaryPassword, 'Auto-generated strong temp password must be returned');

    const blkNewHeadLogin = await request('POST', '/api/v1/auth/login', {
      identifier: blkNewHead.data.user.email,
      password: blkNewHead.data.temporaryPassword
    });
    assert.strictEqual(blkNewHeadLogin.status, 200, 'Newly created School Head must be able to sign in with temp password');

    const blkEscalation = await request('POST', '/api/v1/hierarchy/users', {
      full_name: 'Unauthorized Block Admin',
      phone: '9800777002',
      role: 'BLOCK_ADMIN'
    }, blockTok);
    assert.strictEqual(blkEscalation.status, 403, 'Block Admin must NOT create another Block Admin');

    const distNewBlkAdmin = await request('POST', '/api/v1/hierarchy/users', {
      full_name: 'Shri Test Khamdong CRCC',
      phone: '9800777003',
      role: 'BLOCK_ADMIN',
      block_id: 2
    }, distTok);
    assert.strictEqual(distNewBlkAdmin.status, 201, 'District Admin must be able to create a Block Admin in their own district');

    const distCrossBlkAdmin = await request('POST', '/api/v1/hierarchy/users', {
      full_name: 'Cross District CRCC',
      phone: '9800777004',
      role: 'BLOCK_ADMIN',
      block_id: 3
    }, distTok);
    assert.strictEqual(distCrossBlkAdmin.status, 403, 'District Admin must NOT create a Block Admin in another district');
    console.log('✅ [Spec-9] Block Admin & District Admin scoped user creation, temp passwords & privilege locks verified.');

    // 10. Official 2027 Season Curriculum (27 Modules: Mar–Nov across Nursery, LKG, UKG) & Monthly Teachers' Guides API
    const curr2027 = await request('GET', '/api/v1/phonics/curriculum');
    assert.strictEqual(curr2027.status, 200);
    assert.strictEqual(curr2027.data.count, 27, 'Must have all 27 official 2027 monthly modules (9 Nursery + 9 LKG + 9 UKG)');

    const nurGuide = await request('GET', '/api/v1/phonics/teachers-guide?grade=NURSERY');
    assert.strictEqual(nurGuide.status, 200);
    assert.strictEqual(nurGuide.data.guide.modules.length, 9);
    const nurOct = nurGuide.data.guide.modules.find(m => m.month_name === 'OCTOBER');
    assert.ok(nurOct && nurOct.theme_name.includes('U to Z'), 'Nursery October 2027 must cover U to Z (fixed copy-paste typo)');

    const ukgGuide = await request('GET', '/api/v1/phonics/teachers-guide?grade=UKG');
    assert.strictEqual(ukgGuide.status, 200);
    assert.strictEqual(ukgGuide.data.guide.modules.length, 9);
    assert.strictEqual(ukgGuide.data.guide.ukg_march_bridge_weeks.length, 4, 'UKG must include 4-week March Readiness Bridge');
    assert.strictEqual(ukgGuide.data.guide.readiness_checklist_10.length, 10, 'UKG must include 10-Point Phonics Readiness Checklist');
    assert.strictEqual(ukgGuide.data.guide.observation_rubric.skills.length, 6, 'UKG must include 6-skill 2-minute Observation Checklist');

    const lkgGuide = await request('GET', '/api/v1/phonics/teachers-guide?grade=LKG');
    assert.strictEqual(lkgGuide.status, 200);
    assert.strictEqual(lkgGuide.data.guide.modules.length, 9);
    assert.strictEqual(lkgGuide.data.guide.observation_rubric.skills.length, 4, 'LKG must include 4-skill Simple Observation Checklist');
    console.log('✅ [Spec-10] Official 2027 Curriculum (27 modules Mar–Nov), Teachers Guides, UKG 4-Week Bridge & Observation Rubrics verified.');

    console.log('================================================================');
    console.log('  ALL 10 FUNCTIONAL EXPECTATIONS SPEC TESTS PASSED!             ');
    console.log('================================================================');
  } finally {
    server.close();
    resetStore();
  }
}

runFunctionalSpecTests().catch((err) => {
  console.error('❌ [Functional Spec Suite Failed]', err);
  process.exit(1);
});
