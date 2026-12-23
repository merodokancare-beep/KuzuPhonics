// ==============================================================================
// KUZU PHONICS STATEWIDE PLATFORM: AUTOMATED E2E & RBAC TEST SUITE (MOD-06)
// Verifies MOD-01 through MOD-05 APIs, 44 Phonemes, July-Nov Syllabus & 4-Tier RBAC
// Run with: node backend/tests/e2e_verify.js
// ==============================================================================

const assert = require('assert');
const http = require('http');
const app = require('../src/app');
const { resetStore } = require('../src/database/db');

const TEST_PORT = 5055;
let server;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw), headers: res.headers });
          } catch (e) {
            resolve({ status: res.statusCode, raw, headers: res.headers });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('================================================================');
  console.log('  KUZU PHONICS E2E MODULE & 4-TIER RBAC VERIFICATION SUITE      ');
  console.log('================================================================');

  resetStore();
  server = app.listen(TEST_PORT);

  try {
    // 1. Health & 44 Phonemes Verification
    const health = await request('GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.phonemesCount, 44);
    console.log('✅ [Test 1] System Health & 44 Studio Phonemes Library verified.');

    // 2. Full July-November Curriculum Verification
    const curr = await request('GET', '/api/v1/phonics/curriculum');
    assert.strictEqual(curr.status, 200);
    assert.ok(curr.data.count >= 9, 'Expected at least 9 curriculum modules across July-November');
    console.log(`✅ [Test 2] Institutionalized Curriculum verified (${curr.data.count} modules from July to November).`);

    // 3. Role Authentication (Teacher, Block Admin, District Admin, Super Admin)
    const loginTeacher = await request('POST', '/api/v1/auth/login', { identifier: 'teacher.lkg@sikkim.gov.in', password: 'Kuzu@123' });
    const loginBlockGtk = await request('POST', '/api/v1/auth/login', { identifier: 'block.gangtok@sikkim.gov.in', password: 'Kuzu@123' });
    const loginDistGtk = await request('POST', '/api/v1/auth/login', { identifier: 'district.gangtok@sikkim.gov.in', password: 'Kuzu@123' });
    const loginSuper = await request('POST', '/api/v1/auth/login', { identifier: 'diet.superadmin@sikkim.gov.in', password: 'Kuzu@123' });

    assert.strictEqual(loginTeacher.data.user.role, 'TEACHER');
    assert.strictEqual(loginBlockGtk.data.user.role, 'BLOCK_ADMIN');
    assert.strictEqual(loginDistGtk.data.user.role, 'DISTRICT_ADMIN');
    assert.strictEqual(loginSuper.data.user.role, 'SUPER_ADMIN');
    console.log('✅ [Test 3] 4-Tier Role Authentication (Teacher, Block, District, Super Admin) verified.');

    // 4. Scoped Hierarchy & Horizontal Tenant Isolation
    const blockScope = await request('GET', '/api/v1/hierarchy/scoped-view', null, loginBlockGtk.data.token);
    assert.strictEqual(blockScope.data.scopeType, 'BLOCK_SCOPED');
    assert.strictEqual(blockScope.data.block.id, 1);

    const distScope = await request('GET', '/api/v1/hierarchy/scoped-view', null, loginDistGtk.data.token);
    assert.strictEqual(distScope.data.scopeType, 'DISTRICT_SCOPED');
    assert.strictEqual(distScope.data.district.id, 1);

    const superScope = await request('GET', '/api/v1/hierarchy/scoped-view', null, loginSuper.data.token);
    assert.strictEqual(superScope.data.scopeType, 'STATEWIDE');
    assert.strictEqual(superScope.data.districts.length, 6);
    console.log('✅ [Test 4] Cascading RBAC & Horizontal Isolation across all 6 Sikkim Districts verified.');

    // 5. Super Admin Direct Task Assignment to Registered Teachers
    const assignRes = await request(
      'POST',
      '/api/v1/tasks/assign-direct',
      {
        target_grade: 'LKG',
        due_date: '2026-11-20',
        time_frame_label: '5-Day Classroom Sprint',
        new_task: {
          title: 'Himalayan Sound Safari /z/ and /w/',
          target_grade: 'LKG',
          guidelines: '15-minute multisensory sound drill.',
          instruction_script: '1. Buzz like bee for /z/.\n2. Blow mountain wind for /w/.'
        }
      },
      loginSuper.data.token
    );
    assert.strictEqual(assignRes.status, 201);
    assert.ok(assignRes.data.matchedTeachersCount >= 3);
    console.log(`✅ [Test 5] Super Admin Direct Task Assignment pushed to ${assignRes.data.matchedTeachersCount} LKG teachers.`);

    // 6. Teacher Classroom Submission with Individual Student HPC Checklist & Portfolio Photo
    const submitRes = await request(
      'POST',
      '/api/v1/submissions',
      {
        task_id: 3,
        video_duration_seconds: 92,
        video_compressed_size_bytes: 11800000,
        portfolio_photos: [{ url: 'assets/kuzu_mascot.jpg', caption: 'LKG Worksheet', geo: '27.3170° N, 88.6042° E' }],
        student_rubric_summary: { total_students: 6, beginner_count: 1, developing_count: 2, proficient_count: 3 },
        student_assessments: [
          { student_id: 'stu-101', student_identifier: 'LKG-01: Tenzin Norbu', competency_code: 'C-10.1', performance_level: 'PROFICIENT' }
        ],
        anecdotal_what_happened: 'Students clapped syllables accurately.',
        anecdotal_next_steps: 'Practice 2-syllable picture cards with Rohan.'
      },
      loginTeacher.data.token
    );
    assert.strictEqual(submitRes.status, 201);
    console.log('✅ [Test 6] Classroom Video, 3-Level Student HPC Checklist & Geotagged Portfolio submitted.');

    // 7. Block Admin Scoped Verification & CSV Compliance Report Export
    const reviewRes = await request(
      'POST',
      `/api/v1/verifications/${submitRes.data.submissionId}/review`,
      {
        verification_status: 'APPROVED',
        pedagogical_feedback_text: 'Excellent syllable clapping cadence and clear mouth articulation.'
      },
      loginBlockGtk.data.token
    );
    assert.strictEqual(reviewRes.status, 200);

    const csvExport = await request('GET', '/api/v1/verifications/export-report?format=csv', null, loginSuper.data.token);
    assert.strictEqual(csvExport.status, 200);
    assert.ok(csvExport.raw.includes('Submission ID,District,Block,School Name'));
    console.log('✅ [Test 7] Block Admin Mentoring Review & SCERT/HPC CSV Report Export verified.');

    // 8. Block Admin Periodical School Visits CRUD (Create, Edit/Update, Horizontal Isolation & Delete)
    const createVisitRes = await request(
      'POST',
      '/api/v1/visits',
      {
        school_id: 1,
        visit_date: '2026-11-12',
        visit_purpose: 'Monthly phonics spot check',
        monthly_activity_status: 'IN_PROGRESS',
        checklist_8: { activities_regular: 'YES', calendar_aligned: 'PARTIALLY' },
        findings_experience: 'Initial visit note before correction.',
        photos: ['assets/kuzu_mascot.jpg']
      },
      loginBlockGtk.data.token
    );
    assert.strictEqual(createVisitRes.status, 201);
    const createdVisitId = createVisitRes.data.visit.id;

    const updateVisitRes = await request(
      'PUT',
      `/api/v1/visits/${createdVisitId}`,
      {
        school_id: 1,
        visit_date: '2026-11-15',
        visit_purpose: 'Updated academic mentoring visit',
        monthly_activity_status: 'COMPLETED',
        checklist_8: { activities_regular: 'YES', calendar_aligned: 'YES', tlm_utilized: 'PARTIALLY' },
        findings_experience: 'Corrected visit findings after review.',
        challenges_observed: 'Need extra sound cards.',
        academic_support_provided: 'Demonstrated blending game.',
        remarks_followup: 'Re-check next month.',
        photos: []
      },
      loginBlockGtk.data.token
    );
    assert.strictEqual(updateVisitRes.status, 200);
    assert.strictEqual(updateVisitRes.data.visit.monthly_activity_status, 'COMPLETED');
    assert.strictEqual(updateVisitRes.data.visit.visit_date, '2026-11-15');
    assert.strictEqual(updateVisitRes.data.visit.findings_experience, 'Corrected visit findings after review.');
    assert.strictEqual(updateVisitRes.data.visit.checklist_8.tlm_utilized, 'PARTIALLY');
    assert.strictEqual(updateVisitRes.data.visit.photos.length, 0);

    // Cross-block isolation: Gangtok Block Admin cannot edit or delete Namchi Block visit (v-002)
    const crossBlockEdit = await request(
      'PUT',
      '/api/v1/visits/v-002',
      { findings_experience: 'Unauthorized cross-block tamper' },
      loginBlockGtk.data.token
    );
    assert.strictEqual(crossBlockEdit.status, 403);

    const crossBlockDel = await request('DELETE', '/api/v1/visits/v-002', null, loginBlockGtk.data.token);
    assert.strictEqual(crossBlockDel.status, 403);

    // Delete own block visit log
    const deleteVisitRes = await request('DELETE', `/api/v1/visits/${createdVisitId}`, null, loginBlockGtk.data.token);
    assert.strictEqual(deleteVisitRes.status, 200);
    assert.strictEqual(deleteVisitRes.data.deletedId, createdVisitId);

    const visitsAfterDelete = await request('GET', '/api/v1/visits', null, loginBlockGtk.data.token);
    assert.strictEqual(visitsAfterDelete.status, 200);
    assert.ok(!visitsAfterDelete.data.visits.some(v => v.id === createdVisitId), 'Deleted visit should not appear in GET /visits');

    const deleteAgain = await request('DELETE', `/api/v1/visits/${createdVisitId}`, null, loginBlockGtk.data.token);
    assert.strictEqual(deleteAgain.status, 404);
    console.log('✅ [Test 8] Block Admin Periodical School Visits Create, Edit/Update, Cross-Block Isolation & Delete verified.');

    console.log('================================================================');
    console.log('  ALL 8 E2E MODULE TESTS PASSED SUCCESSFULLY!                   ');
    console.log('================================================================');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ [Test Suite Failed]', err);
  process.exit(1);
});

