// ==============================================================================
// KUZU PHONICS: PRE-CERT-In SECURITY AUDIT VERIFICATION SUITE
// Verifies all 13 Critical, High, and Medium OWASP / CERT-In security controls
// Run with: node backend/tests/security_audit_verify.js
// ==============================================================================

const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');

process.env.DISABLE_RATE_LIMIT = 'true';
const app = require('../src/app');
const { resetStore } = require('../src/database/db');

const TEST_PORT = 5056;
let server;

function request(method, reqPath, body = null, token = null, customHeaders = {}) {
  return new Promise((resolve, reject) => {
    const isBuffer = Buffer.isBuffer(body);
    const payload = body ? (isBuffer ? body : JSON.stringify(body)) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path: reqPath,
        method,
        headers: {
          ...(!isBuffer && payload ? { 'Content-Type': 'application/json' } : {}),
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...customHeaders
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw), raw, headers: res.headers });
          } catch (_) {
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

function buildMultipart(fieldName, filename, mimeType, fileBuffer) {
  const boundary = '----KuzuSecBoundary987654';
  const head = Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    body: Buffer.concat([head, fileBuffer, tail]),
    contentType: `multipart/form-data; boundary=${boundary}`
  };
}

async function runSecurityTests() {
  console.log('================================================================');
  console.log('  KUZU PHONICS PRE-CERT-In SECURITY AUDIT VERIFICATION SUITE    ');
  console.log('================================================================');

  resetStore();
  server = app.listen(TEST_PORT);
  const createdUploadFiles = [];

  try {
    // 1. Auth bypass & user enumeration checks
    const noPwd = await request('POST', '/api/v1/auth/login', { identifier: 'diet.superadmin@sikkim.gov.in' });
    assert.strictEqual(noPwd.status, 400, 'Passwordless login must be rejected with 400');

    const badPwd = await request('POST', '/api/v1/auth/login', { identifier: 'diet.superadmin@sikkim.gov.in', password: 'WrongPassword1!' });
    const badUser = await request('POST', '/api/v1/auth/login', { identifier: 'nonexistent@sikkim.gov.in', password: 'WrongPassword1!' });
    assert.strictEqual(badPwd.status, 401);
    assert.strictEqual(badUser.status, 401);
    assert.strictEqual(badPwd.data.message, badUser.data.message, 'Login error must be identical to prevent user enumeration');
    console.log('✅ [Sec-1] Passwordless auth bypass blocked & user enumeration prevented.');

    // 2. Account Lockout after 5 failed attempts
    for (let i = 0; i < 5; i++) {
      await request('POST', '/api/v1/auth/login', { identifier: 'teacher.ukg@sikkim.gov.in', password: 'WrongPassword1!' });
    }
    const lockedRes = await request('POST', '/api/v1/auth/login', { identifier: 'teacher.ukg@sikkim.gov.in', password: 'Kuzu@123' });
    assert.strictEqual(lockedRes.status, 423, 'Account must lock with HTTP 423 after 5 failed attempts');
    console.log('✅ [Sec-2] Brute-force account lockout (HTTP 423) verified.');

    // Valid logins for role tests
    const loginSuper = await request('POST', '/api/v1/auth/login', { identifier: 'diet.superadmin@sikkim.gov.in', password: 'Kuzu@123' });
    const loginDist = await request('POST', '/api/v1/auth/login', { identifier: 'district.gangtok@sikkim.gov.in', password: 'Kuzu@123' });
    const loginBlock = await request('POST', '/api/v1/auth/login', { identifier: 'block.gangtok@sikkim.gov.in', password: 'Kuzu@123' });
    const loginSchool = await request('POST', '/api/v1/auth/login', { identifier: 'school.deorali@sikkim.gov.in', password: 'Kuzu@123' });
    const loginTeacher = await request('POST', '/api/v1/auth/login', { identifier: 'teacher.lkg@sikkim.gov.in', password: 'Kuzu@123' });
    assert.strictEqual(loginSuper.status, 200);
    assert.strictEqual(loginDist.status, 200);
    assert.strictEqual(loginBlock.status, 200);
    assert.strictEqual(loginSchool.status, 200);
    assert.strictEqual(loginTeacher.status, 200);

    // 3. Unauthenticated PII Leak on /masters-bundle
    const anonMasters = await request('GET', '/api/v1/hierarchy/masters-bundle');
    assert.strictEqual(anonMasters.status, 200);
    assert.strictEqual(anonMasters.data.users.length, 0, 'Unauthenticated /masters-bundle must expose 0 users');
    assert.ok(anonMasters.data.districts.length >= 6, 'Public districts master must remain available');
    console.log('✅ [Sec-3] Unauthenticated /masters-bundle leaks 0 user PII while preserving public masters.');

    // 4. Unauthenticated /training-sessions strips qr_token_hash
    const anonSessions = await request('GET', '/api/v1/auth/training-sessions');
    assert.strictEqual(anonSessions.status, 200);
    assert.ok(anonSessions.data.sessions.every(s => !s.qr_token_hash), 'Public training sessions must not expose qr_token_hash');
    console.log('✅ [Sec-4] Training session QR token secret stripped from public endpoint.');

    // 5. Privilege escalation on PUT /hierarchy/users/:id blocked
    const selfEscalate = await request(
      'PUT',
      `/api/v1/hierarchy/users/${loginBlock.data.user.id}`,
      { role: 'SUPER_ADMIN' },
      loginBlock.data.token
    );
    assert.strictEqual(selfEscalate.status, 403, 'Block Admin must NOT be able to escalate role to SUPER_ADMIN');
    console.log('✅ [Sec-5] Vertical privilege escalation on PUT /hierarchy/users/:id blocked (HTTP 403).');

    // 6. Unauthenticated self-approval bypass on /register-teacher blocked
    const fakeSuperReg = await request('POST', '/api/v1/auth/register-teacher', {
      full_name: 'Bypass Tester',
      phone: '9800099901',
      password: 'StrongPassword@1',
      school_udise: '11010100101',
      assigned_grade: 'LKG',
      registered_by_super_admin: true
    });
    assert.strictEqual(fakeSuperReg.status, 403, 'Unauthenticated registered_by_super_admin must be rejected');

    const legitSelfReg = await request('POST', '/api/v1/auth/register-teacher', {
      full_name: 'Pending Self Teacher',
      phone: '9800099902',
      password: 'StrongPassword@1',
      school_udise: '11010100101',
      assigned_grade: 'LKG'
    });
    assert.strictEqual(legitSelfReg.status, 201);
    assert.strictEqual(legitSelfReg.data.user.registration_status, 'PENDING_APPROVAL');
    assert.strictEqual(legitSelfReg.data.token, undefined, 'Pending self-registration must not receive an active JWT');
    console.log('✅ [Sec-6] Teacher self-registration bypass blocked & pending accounts receive no token.');

    // 7. Cross-jurisdiction IDOR checks
    const crossDistrictBlock = await request('POST', '/api/v1/hierarchy/blocks', { name: 'Rogue Block', district_id: 2 }, loginDist.data.token);
    assert.strictEqual(crossDistrictBlock.status, 403, 'District 1 Admin must not create block in District 2');

    const crossBlockTask = await request('POST', '/api/v1/tasks/assign-direct', { task_id: 1, target_block_id: 3 }, loginBlock.data.token);
    assert.strictEqual(crossBlockTask.status, 403, 'Block 1 Admin must not assign tasks to Block 3');

    const crossSchoolNom = await request('POST', '/api/v1/schools/nominations', {
      school_id: 2,
      nominations: [{ standard: 'LKG', teacher_name: 'Test Teacher' }]
    }, loginSchool.data.token);
    assert.strictEqual(crossSchoolNom.status, 403, 'School 1 User must not submit nominations for School 2');

    const blockUsers = await request('GET', '/api/v1/hierarchy/users', null, loginBlock.data.token);
    assert.strictEqual(blockUsers.status, 200);
    assert.ok(blockUsers.data.users.every(u => Number(u.block_id) === 1), 'Block Admin must only see users in Block 1');
    console.log('✅ [Sec-7] Cross-district, cross-block, and cross-school IDOR attacks blocked.');

    // 8. File upload validation (reject HTML & spoofed magic bytes, accept valid PNG)
    const htmlUpload = buildMultipart('media', 'evil.html', 'text/html', Buffer.from('<script>alert(1)</script>'));
    const htmlRes = await request('POST', '/api/v1/submissions/upload-media', htmlUpload.body, loginTeacher.data.token, { 'Content-Type': htmlUpload.contentType });
    assert.strictEqual(htmlRes.status, 400, 'HTML upload must be rejected');

    const spoofJpg = buildMultipart('media', 'spoof.jpg', 'image/jpeg', Buffer.from('<html><script>alert(1)</script></html>'));
    const spoofRes = await request('POST', '/api/v1/submissions/upload-media', spoofJpg.body, loginTeacher.data.token, { 'Content-Type': spoofJpg.contentType });
    assert.strictEqual(spoofRes.status, 400, 'Spoofed JPEG with HTML content must fail magic-byte check');

    const realPngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const validPng = buildMultipart('media', 'worksheet.png', 'image/png', realPngBuf);
    const pngRes = await request('POST', '/api/v1/submissions/upload-media', validPng.body, loginTeacher.data.token, { 'Content-Type': validPng.contentType });
    assert.strictEqual(pngRes.status, 201, 'Genuine PNG upload must succeed');
    if (pngRes.data?.media?.filename) {
      createdUploadFiles.push(path.join(__dirname, '../public/uploads', pngRes.data.media.filename));
    }
    console.log('✅ [Sec-8] File upload whitelist & magic-byte validation verified (HTML/spoof blocked, genuine PNG allowed).');

    // 9. Stored XSS payload sanitization
    const xssStudent = await request('POST', '/api/v1/hierarchy/students', {
      full_name: '<img src=x onerror=alert(1)>Tenzin',
      grade: 'LKG'
    }, loginTeacher.data.token);
    assert.strictEqual(xssStudent.status, 201);
    assert.ok(!xssStudent.data.student.full_name.includes('<img'), 'HTML tags must be escaped before storage');
    console.log('✅ [Sec-9] Stored XSS payload neutralized at API input boundary.');

    // 10. CSV Formula Injection neutralization
    const subForCsv = await request('POST', '/api/v1/submissions', {
      task_id: 1,
      anecdotal_what_happened: 'Classroom phonics session completed',
      anecdotal_next_steps: 'Continue drills'
    }, loginTeacher.data.token);
    await request('POST', `/api/v1/verifications/${subForCsv.data.submissionId}/review`, {
      verification_status: 'APPROVED',
      pedagogical_feedback_text: '=CMD("calc")'
    }, loginBlock.data.token);
    const csvRes = await request('GET', '/api/v1/verifications/export-report?format=csv', null, loginSuper.data.token);
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.raw.includes(`"'=CMD`), 'CSV cells starting with = must be prefixed with apostrophe');
    console.log('✅ [Sec-10] CSV Formula Injection neutralized.');

    // 11. Token revocation on logout
    const logoutRes = await request('POST', '/api/v1/auth/logout', {}, loginTeacher.data.token);
    assert.strictEqual(logoutRes.status, 200);
    const afterLogout = await request('GET', '/api/v1/auth/me', null, loginTeacher.data.token);
    assert.strictEqual(afterLogout.status, 401, 'Revoked JWT must be rejected after logout');
    console.log('✅ [Sec-11] Server-side JWT revocation on logout verified.');

    // 12. HTTP Security Headers check
    const healthRes = await request('GET', '/health');
    assert.strictEqual(healthRes.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual(healthRes.headers['x-frame-options'], 'DENY');
    assert.ok(healthRes.headers['content-security-policy'], 'CSP header must be present');
    assert.ok(healthRes.headers['referrer-policy'], 'Referrer-Policy must be present');
    assert.strictEqual(healthRes.headers['x-powered-by'], undefined, 'X-Powered-By header must be removed');
    console.log('✅ [Sec-12] OWASP/CERT-In HTTP security headers verified & X-Powered-By suppressed.');

    // 13. Self-service Change Password for logged-in users (with token rotation & old-password rejection)
    const cpWrong = await request('POST', '/api/v1/auth/change-password', {
      current_password: 'WrongPassword@99',
      new_password: 'SikkimNew#2026'
    }, loginBlock.data.token);
    assert.strictEqual(cpWrong.status, 401, 'Wrong current password must be rejected');

    const cpSame = await request('POST', '/api/v1/auth/change-password', {
      current_password: 'Kuzu@123',
      new_password: 'Kuzu@123'
    }, loginBlock.data.token);
    assert.strictEqual(cpSame.status, 400, 'Reusing the same password must be rejected');

    const cpOk = await request('POST', '/api/v1/auth/change-password', {
      current_password: 'Kuzu@123',
      new_password: 'SikkimNew#2026'
    }, loginBlock.data.token);
    assert.strictEqual(cpOk.status, 200, 'Valid password change must succeed');
    assert.ok(cpOk.data.token, 'Fresh JWT must be returned after password change');

    const oldTokCheck = await request('GET', '/api/v1/auth/me', null, loginBlock.data.token);
    assert.strictEqual(oldTokCheck.status, 401, 'Old JWT must be revoked after password change');

    const newTokCheck = await request('GET', '/api/v1/auth/me', null, cpOk.data.token);
    assert.strictEqual(newTokCheck.status, 200, 'Fresh JWT returned on password change must work immediately');

    const loginOldPwd = await request('POST', '/api/v1/auth/login', {
      identifier: 'block.gangtok@sikkim.gov.in',
      password: 'Kuzu@123'
    });
    assert.strictEqual(loginOldPwd.status, 401, 'Login with old password must fail after change');

    const loginNewPwd = await request('POST', '/api/v1/auth/login', {
      identifier: 'block.gangtok@sikkim.gov.in',
      password: 'SikkimNew#2026'
    });
    assert.strictEqual(loginNewPwd.status, 200, 'Login with new password must succeed');
    console.log('✅ [Sec-13] Self-service Change Password, token rotation & old-password invalidation verified.');

    // 14. Self-service Profile Name/Phone Update (Mass-Assignment & Privilege Lock Verification)
    const profRes = await request('PUT', '/api/v1/auth/profile', {
      full_name: 'Smt. D. Lepcha (Senior BRCC)',
      phone: '9800888999',
      role: 'SUPER_ADMIN',
      district_id: 2
    }, loginNewPwd.data.token);
    assert.strictEqual(profRes.status, 200, 'Authenticated user must be able to update their own name & phone');
    assert.strictEqual(profRes.data.user.full_name, 'Smt. D. Lepcha (Senior BRCC)');
    assert.strictEqual(profRes.data.user.phone, '9800888999');
    assert.strictEqual(profRes.data.user.role, 'BLOCK_ADMIN', 'Self profile update must NEVER escalate role');
    assert.strictEqual(Number(profRes.data.user.district?.id), 1, 'Self profile update must NEVER alter district_id');
    console.log('✅ [Sec-14] Self-service profile name/phone update & privilege lock verified.');

    console.log('================================================================');
    console.log('  ALL 14 SECURITY AUDIT VERIFICATION TESTS PASSED!              ');
    console.log('================================================================');
  } finally {
    server.close();
    // Clean up test upload files & restore seeded store
    createdUploadFiles.forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
    resetStore();
  }
}

runSecurityTests().catch((err) => {
  console.error('❌ [Security Audit Suite Failed]', err);
  process.exit(1);
});
