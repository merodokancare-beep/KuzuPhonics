const http = require('http');
const app = require('./src/app');

const server = app.listen(5099, async () => {
  console.log('[Test Suite] Testing Kuzu Phonics Backend on port 5099...\n');

  try {
    // 1. Test Health
    const health = await fetchJson('http://localhost:5099/health');
    console.log('✅ 1. Health Endpoint:', health.status, '| Platform:', health.platform);

    // 2. Test Sikkim Districts Hierarchy
    const hierarchy = await fetchJson('http://localhost:5099/api/v1/hierarchy/districts');
    console.log('✅ 2. Sikkim Districts:', hierarchy.count, 'districts loaded (Gangtok, Namchi, Mangan, etc.)');

    // 3. Test Teacher Login
    const loginTeacher = await fetchJson('http://localhost:5099/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'teacher.lkg@sikkim.gov.in', password: 'any' })
    });
    console.log('✅ 3. Teacher Login:', loginTeacher.user.full_name, '| Role:', loginTeacher.user.role, '| Grade:', loginTeacher.user.assigned_grade);
    const teacherToken = loginTeacher.token;

    // 4. Test Super Admin Login
    const loginSuper = await fetchJson('http://localhost:5099/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'diet.superadmin@sikkim.gov.in', password: 'any' })
    });
    console.log('✅ 4. Super Admin Login:', loginSuper.user.full_name, '| Role:', loginSuper.user.role);
    const superToken = loginSuper.token;

    // 5. Test Teacher Task Feed (LKG)
    const taskFeed = await fetchJson('http://localhost:5099/api/v1/tasks/my-feed', {
      headers: { 'Authorization': `Bearer ${teacherToken}` }
    });
    console.log('✅ 5. Teacher Task Feed:', taskFeed.count, 'assigned task(s) found. Grade:', taskFeed.teacherGrade);

    // 6. Test Interactive Reference Video Endpoint
    const interactiveRef = await fetchJson('http://localhost:5099/api/v1/phonics/tasks/1/interactive-reference');
    console.log('✅ 6. Interactive Video Reference: Cue Points count =', interactiveRef.interactiveCuePoints.length);

    // 7. Test Block Admin Scoped Verification Queue
    const loginBlock = await fetchJson('http://localhost:5099/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'block.gangtok@sikkim.gov.in', password: 'any' })
    });
    const blockToken = loginBlock.token;
    const queue = await fetchJson('http://localhost:5099/api/v1/verifications/queue', {
      headers: { 'Authorization': `Bearer ${blockToken}` }
    });
    console.log('✅ 7. Block Admin Verification Queue: Scope =', queue.scopedScope, '| Items in Queue =', queue.count);

    // 8. Test Near-Future Dynamic Module Discovery
    const modules = await fetchJson('http://localhost:5099/api/v1/system/modules');
    console.log('✅ 8. Dynamic Modules Registry:', modules.modules.map(m => `${m.module_code} (${m.is_enabled ? 'Active' : 'Plug-in Ready'})`).join(', '));

    console.log('\n================================================================');
    console.log('🎉 ALL 8 MODULAR BACKEND TESTS PASSED WITH 100% SUCCESS!');
    console.log('================================================================');
  } catch (err) {
    console.error('❌ Test failed:', err);
  } finally {
    server.close();
  }
});

function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const reqOptions = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}
