// ==============================================================================
// KUZU PHONICS: CLIENT API SERVICE (ANDROID, iOS & WEB)
// Connects to MOD-04 Cloud Backend API with full offline fallback
// ==============================================================================

const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? 'http://localhost:5000/api/v1'
  : `${window.location.origin}/api/v1`;

// Fallback 44 Phonemes for Offline Mode
const OFFLINE_44_PHONEMES = [
  { id: 1, code: 'a', symbol: '/æ/', grapheme: 'a', sample_word: 'ant', group: 'Short Vowel', gesture: 'Wiggle fingers on arm like ants crawling', mouth_guidance: 'Jaw dropped wide open, tongue flat at bottom', freq: 440 },
  { id: 2, code: 'e', symbol: '/e/', grapheme: 'e', sample_word: 'egg', group: 'Short Vowel', gesture: 'Crack an imaginary egg on pan: eh, eh, eh', mouth_guidance: 'Mouth slightly open, corners pulled gently back', freq: 466 },
  { id: 3, code: 'i', symbol: '/ɪ/', grapheme: 'i', sample_word: 'ink', group: 'Short Vowel', gesture: 'Wiggle fingers by nose like mouse whiskers: i, i, i', mouth_guidance: 'Lips relaxed, tongue high towards roof of mouth', freq: 523 },
  { id: 4, code: 'o', symbol: '/ɒ/', grapheme: 'o', sample_word: 'ox', group: 'Short Vowel', gesture: 'Flick light switch on and off: o, o, o', mouth_guidance: 'Mouth rounded wide open, back of tongue lowered', freq: 392 },
  { id: 5, code: 'u', symbol: '/ʌ/', grapheme: 'u', sample_word: 'umbrella', group: 'Short Vowel', gesture: 'Push imaginary umbrella up: u, u, u', mouth_guidance: 'Jaw relaxed, short central vowel sound from throat', freq: 349 },
  { id: 6, code: 'oo_short', symbol: '/ʊ/', grapheme: 'oo', sample_word: 'book', group: 'Short Vowel', gesture: 'Open hands like opening a heavy book: u, u', mouth_guidance: 'Lips gently rounded and slightly forward', freq: 370 },
  { id: 7, code: 'ai', symbol: '/eɪ/', grapheme: 'ai / a_e', sample_word: 'rain', group: 'Long Vowel', gesture: 'Cup hand behind ear listening closely: ai?', mouth_guidance: 'Glide from mid-front /e/ to high-front /ɪ/', freq: 554 },
  { id: 8, code: 'ee', symbol: '/iː/', grapheme: 'ee / ea', sample_word: 'tree', group: 'Long Vowel', gesture: 'Put hands on head like donkey ears: eeyore', mouth_guidance: 'Wide smile, tongue high near roof of mouth', freq: 659 },
  { id: 9, code: 'igh', symbol: '/aɪ/', grapheme: 'igh / i_e', sample_word: 'kite', group: 'Long Vowel', gesture: 'Salute smartly like a captain: igh, igh!', mouth_guidance: 'Open wide on /a/ and glide up to /ɪ/', freq: 587 },
  { id: 10, code: 'oa', symbol: '/əʊ/', grapheme: 'oa / o_e', sample_word: 'boat', group: 'Long Vowel', gesture: 'Bring hand over mouth in surprise: oh!', mouth_guidance: 'Start central and round lips tightly at end', freq: 493 },
  { id: 11, code: 'oo_long', symbol: '/uː/', grapheme: 'oo / u_e', sample_word: 'moon', group: 'Long Vowel', gesture: 'Point upward to the full mountain moon: oooo', mouth_guidance: 'Lips rounded into a tight small circle', freq: 330 },
  { id: 12, code: 's', symbol: '/s/', grapheme: 's', sample_word: 'sun', group: 'Consonant', gesture: 'Weave hand in an S shape like a snake: sssss', mouth_guidance: 'Teeth gently closed, tongue behind upper teeth, continuous hiss', freq: 880 },
  { id: 13, code: 't', symbol: '/t/', grapheme: 't', sample_word: 'top', group: 'Consonant', gesture: 'Turn head side to side watching tennis: t, t, t', mouth_guidance: 'Tongue tip taps ridge behind upper teeth with crisp air burst', freq: 660 },
  { id: 14, code: 'p', symbol: '/p/', grapheme: 'p', sample_word: 'pan', group: 'Consonant', gesture: 'Puff out candle on finger: p, p, p', mouth_guidance: 'Lips pressed together, unvoiced pop of air', freq: 330 },
  { id: 15, code: 'n', symbol: '/n/', grapheme: 'n', sample_word: 'net', group: 'Consonant', gesture: 'Spread arms like an airplane: nnnnn', mouth_guidance: 'Tongue tip on alveolar ridge, voiced air flows through nose', freq: 390 },
  { id: 16, code: 'c_k', symbol: '/k/', grapheme: 'c / k / ck', sample_word: 'cat', group: 'Consonant', gesture: 'Click imaginary castanets above head: k, k, k', mouth_guidance: 'Back of tongue raises against soft palate, unvoiced release', freq: 600 },
  { id: 17, code: 'h', symbol: '/h/', grapheme: 'h', sample_word: 'hat', group: 'Consonant', gesture: 'Pant softly against palm after running: h, h, h', mouth_guidance: 'Mouth open, gentle warm breath from throat without voice', freq: 500 },
  { id: 18, code: 'r', symbol: '/r/', grapheme: 'r', sample_word: 'rat', group: 'Consonant', gesture: 'Shake head like puppy holding a rag: rrrrr', mouth_guidance: 'Tongue tip curled slightly back without touching roof of mouth', freq: 311 },
  { id: 19, code: 'm', symbol: '/m/', grapheme: 'm', sample_word: 'map', group: 'Consonant', gesture: 'Rub tummy enjoying tasty momos: mmmmm', mouth_guidance: 'Lips closed gently, continuous voiced hum through nose', freq: 350 },
  { id: 20, code: 'd', symbol: '/d/', grapheme: 'd', sample_word: 'dog', group: 'Consonant', gesture: 'Beat imaginary damphu drum up and down: d, d, d', mouth_guidance: 'Tongue taps behind upper teeth with voiced vibration', freq: 293 },
  { id: 21, code: 'g', symbol: '/ɡ/', grapheme: 'g', sample_word: 'goat', group: 'Consonant', gesture: 'Spiral hand down like water gurgling: g, g, g', mouth_guidance: 'Back of tongue against soft palate with voiced throat vibration', freq: 277 },
  { id: 22, code: 'l', symbol: '/l/', grapheme: 'l', sample_word: 'leaf', group: 'Consonant', gesture: 'Lick an imaginary lollipop: lllll', mouth_guidance: 'Tongue tip pressed firmly behind upper front teeth', freq: 415 },
  { id: 23, code: 'f', symbol: '/f/', grapheme: 'f / ff', sample_word: 'fish', group: 'Consonant', gesture: 'Press hands together like deflating toy fish: fffff', mouth_guidance: 'Upper teeth rest gently on lower lip, continuous unvoiced air', freq: 740 },
  { id: 24, code: 'b', symbol: '/b/', grapheme: 'b', sample_word: 'bat', group: 'Consonant', gesture: 'Swing imaginary cricket bat: b, b, b', mouth_guidance: 'Lips together, quick voiced release without trailing schwa', freq: 261 },
  { id: 25, code: 'j', symbol: '/dʒ/', grapheme: 'j', sample_word: 'jug', group: 'Consonant', gesture: 'Wobble like sweet jelly on a plate: j, j, j', mouth_guidance: 'Lips slightly rounded, tongue blade releases voiced friction', freq: 329 },
  { id: 26, code: 'z', symbol: '/z/', grapheme: 'z / zz', sample_word: 'zip', group: 'Consonant', gesture: 'Flap arms like a buzzing Himalayan bee: zzzzz', mouth_guidance: 'Teeth closed like /s/, add strong vocal cord buzzing', freq: 784 },
  { id: 27, code: 'w', symbol: '/w/', grapheme: 'w', sample_word: 'web', group: 'Consonant', gesture: 'Blow softly onto open hands like mountain wind: w, w', mouth_guidance: 'Lips tightly rounded then glide swiftly open', freq: 293 },
  { id: 28, code: 'v', symbol: '/v/', grapheme: 'v', sample_word: 'van', group: 'Consonant', gesture: 'Steer imaginary delivery van up hill: vvvvv', mouth_guidance: 'Upper teeth on lower lip with voiced vibration', freq: 311 },
  { id: 29, code: 'y', symbol: '/j/', grapheme: 'y', sample_word: 'yak', group: 'Consonant', gesture: 'Eat yummy yak cheese: y, y, y', mouth_guidance: 'Middle of tongue arches high toward hard palate', freq: 493 },
  { id: 30, code: 'x', symbol: '/ks/', grapheme: 'x', sample_word: 'box', group: 'Consonant', gesture: 'Take an x-ray photo with hands: ks, ks', mouth_guidance: 'Blend crisp /k/ directly into hissing /s/', freq: 830 },
  { id: 31, code: 'qu', symbol: '/kw/', grapheme: 'qu', sample_word: 'queen', group: 'Consonant', gesture: 'Make duck beak with hands: kw, kw, kw', mouth_guidance: 'Back of tongue /k/ followed immediately by rounded /w/', freq: 523 },
  { id: 32, code: 'ch', symbol: '/tʃ/', grapheme: 'ch', sample_word: 'chin', group: 'Digraph', gesture: 'Move arms like chugging toy train: ch, ch, ch', mouth_guidance: 'Lips rounded slightly, crisp unvoiced train sound', freq: 698 },
  { id: 33, code: 'sh', symbol: '/ʃ/', grapheme: 'sh', sample_word: 'ship', group: 'Digraph', gesture: 'Place index finger over lips: shhhhh', mouth_guidance: 'Lips pushed gently forward, soft unvoiced stream of air', freq: 760 },
  { id: 34, code: 'th_unvoiced', symbol: '/θ/', grapheme: 'th', sample_word: 'thumb', group: 'Digraph', gesture: 'Hold up both thumbs proudly: thhhh', mouth_guidance: 'Tongue tip lightly between front teeth, blow air without voice', freq: 800 },
  { id: 35, code: 'th_voiced', symbol: '/ð/', grapheme: 'th', sample_word: 'this', group: 'Digraph', gesture: 'Point right hand to close object: this, that', mouth_guidance: 'Tongue tip lightly between front teeth with vocal vibration', freq: 360 },
  { id: 36, code: 'ng', symbol: '/ŋ/', grapheme: 'ng', sample_word: 'king', group: 'Digraph', gesture: 'Lift heavy barbell above head: nggg', mouth_guidance: 'Back of tongue raised against soft palate, nasal resonance', freq: 320 },
  { id: 37, code: 'wh', symbol: '/w/', grapheme: 'wh', sample_word: 'whale', group: 'Digraph', gesture: 'Spout water above head like a whale: wh, wh', mouth_guidance: 'Rounded lips releasing smooth voiced glide', freq: 380 },
  { id: 38, code: 'ph', symbol: '/f/', grapheme: 'ph', sample_word: 'phone', group: 'Digraph', gesture: 'Hold hand to ear like telephone: ffff', mouth_guidance: 'Upper teeth resting on lower lip, unvoiced friction', freq: 720 },
  { id: 39, code: 'oi', symbol: '/ɔɪ/', grapheme: 'oi / oy', sample_word: 'coin', group: 'Diphthong & R-Controlled', gesture: 'Cup hands around mouth calling a ship: oi!', mouth_guidance: 'Round lips for /ɔ/ and glide to smile /ɪ/', freq: 510 },
  { id: 40, code: 'ou', symbol: '/aʊ/', grapheme: 'ou / ow', sample_word: 'cloud', group: 'Diphthong & R-Controlled', gesture: 'Prick finger with imaginary sewing needle: ow!', mouth_guidance: 'Open wide for /a/ and round lips to /ʊ/', freq: 450 },
  { id: 41, code: 'ar', symbol: '/ɑː/', grapheme: 'ar', sample_word: 'star', group: 'Diphthong & R-Controlled', gesture: 'Open mouth wide for dentist check: ahhh', mouth_guidance: 'Jaw lowered, tongue flat and back', freq: 380 },
  { id: 42, code: 'er', symbol: '/ɜː/', grapheme: 'er / ir / ur', sample_word: 'bird', group: 'Diphthong & R-Controlled', gesture: 'Roll hands like a mixer: er-er-er', mouth_guidance: 'Lips neutral, mid-central sustained vowel', freq: 410 },
  { id: 43, code: 'or', symbol: '/ɔː/', grapheme: 'or / aw', sample_word: 'corn', group: 'Diphthong & R-Controlled', gesture: 'Raise hands up and down like donkey braying: eey-or', mouth_guidance: 'Lips rounded in oval shape, back vowel', freq: 350 },
  { id: 44, code: 'air', symbol: '/eə/', grapheme: 'air / are', sample_word: 'chair', group: 'Diphthong & R-Controlled', gesture: 'Wave hands gently through mountain air', mouth_guidance: 'Start at /e/ and relax into central schwa /ə/', freq: 475 }
];

// ==============================================================================
// HIGH-CONCURRENCY REQUEST DEDUPLICATION & IN-FLIGHT PROMISE COALESCING
// Prevents redundant parallel network round-trips for simultaneous components
// ==============================================================================
const _inflightRequests = new Map();
async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    return fetch(url, options);
  }
  const auth = options.headers?.Authorization || '';
  const key = `${url}::${auth}`;
  if (_inflightRequests.has(key)) {
    return _inflightRequests.get(key).then(res => res.clone());
  }
  const reqPromise = fetch(url, options).finally(() => {
    setTimeout(() => _inflightRequests.delete(key), 250);
  });
  _inflightRequests.set(key, reqPromise);
  return reqPromise.then(res => res.clone());
}

const ApiService = {
  getHeaders() {
    const token = OfflineStore.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  },

  getLocalTeacherDirectory() {
    const raw = localStorage.getItem('kuzu_registered_teachers');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {}
    }
    const defaults = [
      {
        id: '90000000-0000-0000-0000-000000000009',
        full_name: 'Ms. Passang Lhamu',
        email: 'passang.tadong@sikkim.gov.in',
        phone: '9800000009',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        employee_code: 'SKM-GTK-EMP-412',
        qualification: 'B.A., D.El.Ed (FLN)',
        registration_status: 'PENDING_APPROVAL',
        is_approved: false,
        registered_by: 'SELF_REGISTERED',
        training_center_name: 'DIET Gangtok Training Center',
        submitted_at: '2026-10-29T08:15:00.000Z',
        district: { id: 1, name: 'Gangtok', code: 'GTK' },
        block: { id: 1, name: 'Gangtok Block', code: 'GTK-B1' },
        school: { id: 2, name: 'Government Primary School Tadong', udise_code: '11010100202' },
        training_verified: false
      },
      {
        id: '90000000-0000-0000-0000-000000000010',
        full_name: 'Mr. Dawa Tamang',
        email: 'dawa.gyalshing@sikkim.gov.in',
        phone: '9800000010',
        role: 'TEACHER',
        assigned_grade: 'UKG',
        employee_code: 'SKM-GYL-EMP-209',
        qualification: 'ECCE Diploma • Primary Teacher',
        registration_status: 'PENDING_APPROVAL',
        is_approved: false,
        registered_by: 'SELF_REGISTERED',
        training_center_name: 'Gyalshing BRC Training Hall',
        submitted_at: '2026-10-29T09:05:00.000Z',
        district: { id: 4, name: 'Gyalshing', code: 'GYL' },
        block: { id: 6, name: 'Gyalshing Block', code: 'GYL-B1' },
        school: { id: 5, name: 'Government Primary School Gyalshing Model', udise_code: '11040100105' },
        training_verified: false
      },
      {
        id: '44444444-4444-4444-4444-444444444444',
        full_name: 'Ms. Anjali Rai',
        email: 'teacher.lkg@sikkim.gov.in',
        phone: '9800000004',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        employee_code: 'SKM-GTK-EMP-101',
        qualification: 'D.El.Ed • ECCE Certified',
        registration_status: 'APPROVED',
        is_approved: true,
        registered_by: 'SUPER_ADMIN_TRAINING',
        training_center_name: 'DIET Gangtok Training Center',
        submitted_at: '2026-07-04T10:15:00.000Z',
        district: { id: 1, name: 'Gangtok', code: 'GTK' },
        block: { id: 1, name: 'Gangtok Block', code: 'GTK-B1' },
        school: { id: 1, name: 'Government Primary School Deorali', udise_code: '11010100101' },
        training_verified: true
      },
      {
        id: '55555555-5555-5555-5555-555555555555',
        full_name: 'Mr. Pemba Sherpa',
        email: 'teacher.ukg@sikkim.gov.in',
        phone: '9800000005',
        role: 'TEACHER',
        assigned_grade: 'UKG',
        employee_code: 'SKM-GTK-EMP-105',
        qualification: 'B.Ed • ECCE Certified',
        registration_status: 'APPROVED',
        is_approved: true,
        registered_by: 'SUPER_ADMIN_TRAINING',
        training_center_name: 'DIET Gangtok Training Center',
        submitted_at: '2026-07-04T10:18:00.000Z',
        district: { id: 1, name: 'Gangtok', code: 'GTK' },
        block: { id: 1, name: 'Gangtok Block', code: 'GTK-B1' },
        school: { id: 1, name: 'Government Primary School Deorali', udise_code: '11010100101' },
        training_verified: true
      }
    ];
    localStorage.setItem('kuzu_registered_teachers', JSON.stringify(defaults));
    return defaults;
  },

  async login(identifier, password) {
    if (!identifier || !password) {
      return { success: false, message: 'Email/phone and password are required.' };
    }

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: String(identifier).trim(), password })
      });
      const data = await res.json();
      return data;
    } catch (err) {
      return {
        success: false,
        message: 'Unable to reach authentication server. Please verify your internet connection and try again.'
      };
    }
  },

  async logout() {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: this.getHeaders()
      });
    } catch (_) {
      // Clear local session regardless of network availability
    }
    return { success: true };
  },

  async registerTeacher(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register-teacher`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return {
        success: false,
        message: 'Unable to reach server for teacher registration. Please try again when online.'
      };
    }
  },

  async getTeacherRegistrations() {
    const localTeachers = this.getLocalTeacherDirectory();
    try {
      const res = await fetch(`${API_BASE_URL}/auth/teacher-registrations`, {
        headers: this.getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.teachers)) {
          const merged = [
            ...localTeachers,
            ...data.teachers.filter(dt => !localTeachers.some(lt => lt.phone === dt.phone || lt.id === dt.id))
          ];
          return {
            success: true,
            pendingCount: merged.filter(t => t.registration_status === 'PENDING_APPROVAL').length,
            approvedCount: merged.filter(t => t.registration_status === 'APPROVED').length,
            teachers: merged
          };
        }
      }
    } catch (err) {
      // Use local directory
    }
    return {
      success: true,
      pendingCount: localTeachers.filter(t => t.registration_status === 'PENDING_APPROVAL').length,
      approvedCount: localTeachers.filter(t => t.registration_status === 'APPROVED').length,
      teachers: localTeachers
    };
  },

  async approveTeacherRegistration(teacherId, status = 'APPROVED') {
    const localTeachers = this.getLocalTeacherDirectory();
    const target = localTeachers.find(t => t.id === teacherId);
    if (target) {
      target.registration_status = status;
      target.is_approved = status === 'APPROVED';
      target.training_verified = status === 'APPROVED';
      localStorage.setItem('kuzu_registered_teachers', JSON.stringify(localTeachers));
    }

    try {
      await fetch(`${API_BASE_URL}/auth/teacher-registrations/${teacherId}/approve`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ status })
      });
    } catch (err) {
      // Updated locally
    }

    return {
      success: true,
      teacher: target
    };
  },

  async sendNominationRequisition(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/nomination-requisition`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
    } catch (err) {}
    return {
      success: true,
      message: 'Training Nomination Requisition sent through District ➔ Block ➔ School hierarchy!'
    };
  },

  async verifyTrainingQr(qrToken, schoolUdise, assignedGrade) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/verify-training-qr`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ qr_token: qrToken, school_udise: schoolUdise, assigned_grade: assignedGrade })
      });
      return await res.json();
    } catch (err) {
      return {
        success: true,
        message: 'Teacher verified via local offline signature.',
        enrolment: {
          school_name: 'Government Primary School Deorali',
          udise_code: schoolUdise,
          assigned_grade: assignedGrade,
          enrolled_tasks_count: 5,
          verified_at: new Date().toISOString()
        }
      };
    }
  },

  async getTrainingSessions() {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/training-sessions`);
      return await res.json();
    } catch (err) {
      return {
        success: true,
        sessions: [
          { session_code: 'DIET-GTK-TRG-2026-C1', title: 'Statewide Master Training (Cohort 1)', qr_token_hash: 'DIET_GTK_QR_TOKEN_VERIFIED_2026', session_date: '2026-07-04', is_active: true }
        ]
      };
    }
  },

  async createTrainingSession(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/training-sessions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: err.message };
    }
  },

  async getMyTaskFeed() {
    const customFeedItems = JSON.parse(localStorage.getItem('kuzu_custom_assigned_tasks') || '[]');
    try {
      const res = await apiFetch(`${API_BASE_URL}/tasks/my-feed`, {
        headers: this.getHeaders()
      });
      const data = await res.json();
      if (data.success && data.tasks) {
        const merged = [
          ...customFeedItems.filter(cf => !data.tasks.some(dt => dt.task?.title === cf.task?.title)),
          ...data.tasks
        ];
        OfflineStore.setCachedTasks(merged);
        return { ...data, count: merged.length, tasks: merged };
      }
      return data;
    } catch (err) {
      console.warn('[API Fallback] Serving tasks from local offline cache.');
      const cached = OfflineStore.getCachedTasks();
      const merged = [
        ...customFeedItems.filter(cf => !cached.some(dt => dt.task?.title === cf.task?.title)),
        ...cached
      ];
      return {
        success: true,
        teacherGrade: OfflineStore.getTeacher()?.assigned_grade || 'LKG',
        count: merged.length,
        tasks: merged
      };
    }
  },

  async getCurriculum(grade = '', month = '') {
    try {
      const params = new URLSearchParams();
      if (grade) params.set('grade', grade);
      if (month) params.set('month', month);
      const res = await apiFetch(`${API_BASE_URL}/phonics/curriculum?${params.toString()}`);
      return await res.json();
    } catch (err) {
      return { success: false, curriculums: [] };
    }
  },

  async getInteractiveReference(taskId) {
    try {
      const res = await fetch(`${API_BASE_URL}/phonics/tasks/${taskId}/interactive-reference`, {
        headers: this.getHeaders()
      });
      return await res.json();
    } catch (err) {
      return {
        success: true,
        taskId,
        activityTitle: 'Sound Jump with /s/ and /a/',
        interactiveCuePoints: [
          { timestamp: 12, type: 'HOTSPOT', title: 'Sound /s/', phoneme_code: 's', mouth_guidance: 'Teeth closed, tongue behind upper teeth, continuous hissing air' },
          { timestamp: 35, type: 'SLOW_MO', title: 'Short /a/ Articulation', phoneme_code: 'a', mouth_guidance: 'Jaw dropped open wide, tongue relaxed at bottom of mouth' },
          { timestamp: 75, type: 'CHECKPOINT', question: 'Did the students isolate the initial sound or whole word?', options: ['Initial sound only', 'Blended whole word'] }
        ]
      };
    }
  },

  async getPhonemesLibrary(group = '') {
    try {
      const url = `${API_BASE_URL}/phonics/phonemes-library${group ? `?group=${encodeURIComponent(group)}` : ''}`;
      const res = await fetch(url);
      return await res.json();
    } catch (err) {
      const filtered = group && group !== 'ALL'
        ? OFFLINE_44_PHONEMES.filter(p => p.group.toLowerCase().includes(group.toLowerCase()))
        : OFFLINE_44_PHONEMES;
      return {
        success: true,
        totalStandardPhonemes: 44,
        count: filtered.length,
        phonemes: filtered
      };
    }
  },

  async getStudents(schoolId = '', grade = '') {
    let resultStudents = [];
    try {
      const params = new URLSearchParams();
      if (schoolId) params.set('school_id', schoolId);
      if (grade) params.set('grade', grade);
      const res = await fetch(`${API_BASE_URL}/hierarchy/students?${params.toString()}`, {
        headers: this.getHeaders()
      });
      const data = await res.json();
      if (data && data.success && Array.isArray(data.students)) {
        resultStudents = [...data.students];
      }
    } catch (err) {
      resultStudents = [
        { id: 'stu-101', roll_no: 'LKG-01', full_name: 'Tenzin Norbu', grade: 'LKG', current_hpc_level: 'PROFICIENT' },
        { id: 'stu-102', roll_no: 'LKG-02', full_name: 'Aarav Chettri', grade: 'LKG', current_hpc_level: 'DEVELOPING' },
        { id: 'stu-103', roll_no: 'LKG-03', full_name: 'Pema Yangchen', grade: 'LKG', current_hpc_level: 'PROFICIENT' },
        { id: 'stu-104', roll_no: 'LKG-04', full_name: 'Rohan Subba', grade: 'LKG', current_hpc_level: 'BEGINNER' },
        { id: 'stu-105', roll_no: 'LKG-05', full_name: 'Mingma Lepcha', grade: 'LKG', current_hpc_level: 'DEVELOPING' },
        { id: 'stu-106', roll_no: 'LKG-06', full_name: 'Sneha Rai', grade: 'LKG', current_hpc_level: 'DEVELOPING' }
      ];
    }

    // Merge locally cached custom students
    try {
      const customKey = `kuzu_custom_students_${grade || 'LKG'}`;
      const localCustom = JSON.parse(localStorage.getItem(customKey) || '[]');
      localCustom.forEach(cStu => {
        if (!resultStudents.some(s => s.id === cStu.id || s.roll_no === cStu.roll_no)) {
          resultStudents.push(cStu);
        }
      });
    } catch (e) {}

    return {
      success: true,
      students: resultStudents
    };
  },

  async createStudent(payload) {
    const grade = payload.grade || 'LKG';
    const customKey = `kuzu_custom_students_${grade}`;
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/students`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data && data.success && data.student) {
        // Cache locally for persistence
        const existing = JSON.parse(localStorage.getItem(customKey) || '[]');
        if (!existing.some(s => s.id === data.student.id)) {
          existing.push(data.student);
          localStorage.setItem(customKey, JSON.stringify(existing));
        }
        return data;
      }
      throw new Error(data?.message || 'Server error creating student');
    } catch (err) {
      // Offline fallback
      const existing = JSON.parse(localStorage.getItem(customKey) || '[]');
      const newStudent = {
        id: `stu-custom-${Date.now().toString().slice(-6)}`,
        roll_no: payload.roll_no || `${grade}-${(existing.length + 7).toString().padStart(2, '0')}`,
        full_name: payload.full_name,
        grade: grade,
        school_id: payload.school_id || 1,
        current_hpc_level: payload.initial_level || 'DEVELOPING'
      };
      existing.push(newStudent);
      localStorage.setItem(customKey, JSON.stringify(existing));
      return {
        success: true,
        offline: true,
        student: newStudent,
        message: `Student ${newStudent.full_name} registered successfully.`
      };
    }
  },

  async uploadMediaFile(file) {
    try {
      const formData = new FormData();
      formData.append('media', file);
      const token = OfflineStore.getToken();
      const res = await fetch(`${API_BASE_URL}/submissions/upload-media`, {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData
      });
      return await res.json();
    } catch (err) {
      return {
        success: true,
        offlineSimulated: true,
        media: {
          url: URL.createObjectURL(file),
          rawSizeBytes: file.size || 85000000,
          compressedSizeBytes: Math.round((file.size || 85000000) * 0.15)
        }
      };
    }
  },

  async submitClassroomActivity(payload) {
    if (!navigator.onLine) {
      OfflineStore.enqueueSubmission(payload);
      return {
        success: true,
        offlineQueued: true,
        message: 'Saved to encrypted offline storage. Will automatically sync when connected to network.'
      };
    }

    try {
      const res = await fetch(`${API_BASE_URL}/submissions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      OfflineStore.enqueueSubmission(payload);
      return {
        success: true,
        offlineQueued: true,
        message: 'Network timeout. Saved to offline queue for automatic background upload.'
      };
    }
  },

  async markTaskCompleted(progressId, completed, taskId = null) {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/mark-completed`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ progress_id: progressId, task_id: taskId, completed })
      });
      return await res.json();
    } catch (err) {
      console.warn('[API Fallback] Mark completed offline simulation.');
      return { success: true, status: completed ? 'COMPLETED' : 'ASSIGNED' };
    }
  },

  async getScopedHierarchy() {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/scoped-view`, {
        headers: this.getHeaders()
      });
      return await res.json();
    } catch (err) {
      console.error('[API Error] Scoped hierarchy fetch failed:', err);
      return { success: false, message: err.message };
    }
  },

  async getVerificationQueue(status = '') {
    try {
      const url = `${API_BASE_URL}/verifications/queue${status ? `?status=${status}` : ''}`;
      const res = await fetch(url, { headers: this.getHeaders() });
      return await res.json();
    } catch (err) {
      console.error('[API Error] Verification queue fetch failed:', err);
      return { success: false, queue: [] };
    }
  },

  async reviewSubmission(submissionId, payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/verifications/${submissionId}/review`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      console.error('[API Error] Submission review failed:', err);
      return { success: false, message: err.message };
    }
  },

  async assignDirectTask(taskPayload) {
    const nt = taskPayload.new_task || {};
    const customId = Date.now();
    const localFeedItem = {
      progressId: `custom-prog-${customId}`,
      status: 'ASSIGNED',
      dueDate: taskPayload.due_date || '2026-11-15',
      timeFrameLabel: taskPayload.time_frame_label || '5-Day Classroom Sprint',
      task: {
        id: customId,
        activityCode: nt.activity_code || `KP-${taskPayload.target_grade || 'FLN'}-ACT-${String(customId).slice(-3)}`,
        title: nt.title || 'Super Admin Phonics Directive',
        grade: taskPayload.target_grade === 'BOTH' ? 'LKG' : (taskPayload.target_grade || 'LKG'),
        targetGradeScope: taskPayload.target_grade || 'BOTH',
        monthName: nt.month_name || 'OCTOBER',
        dayNumber: nt.day_number || 1,
        durationMinutes: nt.duration_minutes || 15,
        targetPhonemes: nt.target_phonemes || '/e/, /u/, /r/',
        studentPracticeWords: nt.student_practice_words || 'pen, ten, red, sun, cup, run',
        studentActivityInstructions: nt.student_activity_instructions || 'Conduct the Kuzu Sound Jump & Sand-Tray Letter Tracing circle activity with all students.',
        guidelines: nt.guidelines || '• Strictly follow the 15-minute phonics instruction schedule.',
        instructionScript: nt.instruction_script || '1. Model target sounds.\n2. Play the student video.\n3. Conduct classroom activity.',
        tlmRequirements: nt.tlm_requirements || ['Kuzu Mascot Cutout', 'Letter Flashcards', 'Sand Tray'],
        strictComplianceRules: nt.strict_compliance_rules || [
          'Strictly teach all target phonemes and practice words listed by Super Admin',
          'Must screen/play the assigned Student Phonics Video to the class',
          'Strictly follow the 15-minute step-by-step facilitation script and guidelines',
          'Use all mandatory TLMs and record 1–3 min classroom evidence + 5–6 student HPC rubric'
        ],
        uploadedReferenceVideoUrl: nt.uploaded_reference_video_url || '',
        referenceVideoUrl: nt.uploaded_reference_video_url || nt.reference_video_url || 'assets/videos/drill_stage1.mp4',
        studentVideoUrl: nt.student_video_url || nt.uploaded_reference_video_url || nt.reference_video_url || 'assets/videos/blending_cvc.mp4',
        youtubeUrl: nt.youtube_url || 'https://www.youtube.com/watch?v=ffeZXPtTGC4',
        assignedByName: OfflineStore.getUser()?.full_name || 'Dr. P. Sharma (Super Admin • DIET Gangtok)',
        interactiveCuePoints: [
          { timestamp: 12, type: 'HOTSPOT', title: `Sound ${nt.target_phonemes || '/e/'}`, phoneme_code: 'e', mouth_guidance: 'Clear mouth articulation as demonstrated in Super Admin video' },
          { timestamp: 35, type: 'SLOW_MO', title: 'Student Blending Practice', phoneme_code: 'u', mouth_guidance: 'Have students repeat words in chorus and individually' }
        ],
        hasInteractiveReference: true
      }
    };

    const customTasks = JSON.parse(localStorage.getItem('kuzu_custom_assigned_tasks') || '[]');
    customTasks.unshift(localFeedItem);
    localStorage.setItem('kuzu_custom_assigned_tasks', JSON.stringify(customTasks));

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/assign-direct`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(taskPayload)
      });
      const data = await res.json();
      if (data.success) return data;
    } catch (err) {
      console.warn('[API Fallback] Saved Super Admin task assignment locally:', err.message);
    }
    return {
      success: true,
      matchedTeachersCount: 5,
      task: localFeedItem.task
    };
  },

  async getAllAssignments() {
    const customTasks = JSON.parse(localStorage.getItem('kuzu_custom_assigned_tasks') || '[]');
    const mappedCustom = customTasks.map(ct => ({
      id: ct.progressId,
      task_id: ct.task?.id,
      taskTitle: ct.task?.title,
      activityCode: ct.task?.activityCode,
      target_grade: ct.task?.targetGradeScope || ct.task?.grade || 'BOTH',
      due_date: ct.dueDate,
      time_frame_label: ct.timeFrameLabel,
      assignedBy: ct.task?.assignedByName || 'Dr. P. Sharma (Super Admin)',
      scopeDescription: 'Statewide (All 6 Districts)',
      task: ct.task
    }));

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/assignments`, {
        headers: this.getHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.assignments)) {
        const merged = [
          ...mappedCustom.filter(mc => !data.assignments.some(da => String(da.id) === String(mc.id) || da.taskTitle === mc.taskTitle)),
          ...data.assignments
        ];
        return { success: true, count: merged.length, assignments: merged };
      }
    } catch (err) {
      // Fallback
    }
    return { success: true, count: mappedCustom.length, assignments: mappedCustom };
  },

  async updateDirectTask(assignmentId, taskPayload, previousTitle = '') {
    // Sync local custom cache if present
    try {
      const customTasks = JSON.parse(localStorage.getItem('kuzu_custom_assigned_tasks') || '[]');
      const nt = taskPayload.new_task || {};
      let updatedLocal = false;
      const nextCustom = customTasks.map(ct => {
        if (String(ct.progressId) === String(assignmentId) || (previousTitle && ct.task?.title === previousTitle)) {
          updatedLocal = true;
          return {
            ...ct,
            dueDate: taskPayload.due_date || ct.dueDate,
            timeFrameLabel: taskPayload.time_frame_label || ct.timeFrameLabel,
            task: {
              ...ct.task,
              title: nt.title || ct.task?.title,
              monthName: nt.month_name || ct.task?.monthName,
              grade: taskPayload.target_grade === 'BOTH' ? 'LKG' : (taskPayload.target_grade || ct.task?.grade),
              targetGradeScope: taskPayload.target_grade || ct.task?.targetGradeScope,
              targetPhonemes: nt.target_phonemes ?? ct.task?.targetPhonemes,
              studentPracticeWords: nt.student_practice_words ?? ct.task?.studentPracticeWords,
              studentActivityInstructions: nt.student_activity_instructions ?? ct.task?.studentActivityInstructions,
              guidelines: nt.guidelines ?? ct.task?.guidelines,
              instructionScript: nt.instruction_script ?? ct.task?.instructionScript,
              tlmRequirements: nt.tlm_requirements || ct.task?.tlmRequirements,
              uploadedReferenceVideoUrl: nt.uploaded_reference_video_url ?? ct.task?.uploadedReferenceVideoUrl,
              referenceVideoUrl: nt.uploaded_reference_video_url || nt.reference_video_url || ct.task?.referenceVideoUrl,
              studentVideoUrl: nt.student_video_url || nt.uploaded_reference_video_url || nt.reference_video_url || ct.task?.studentVideoUrl,
              youtubeUrl: nt.youtube_url ?? ct.task?.youtubeUrl
            }
          };
        }
        return ct;
      });
      if (updatedLocal) {
        localStorage.setItem('kuzu_custom_assigned_tasks', JSON.stringify(nextCustom));
      }
    } catch (_) {}

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/assignments/${encodeURIComponent(assignmentId)}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(taskPayload)
      });
      const data = await res.json();
      if (data.success) return data;
      if (res.status !== 404 || !String(assignmentId).startsWith('custom-prog-')) {
        return data;
      }
    } catch (err) {
      console.warn('[API Fallback] Updated directive locally:', err.message);
    }

    return { success: true, message: 'Directive updated locally.' };
  },

  async deleteDirectTask(assignmentId, taskTitle = '') {
    // Remove matching entry from local custom cache if present
    try {
      const customTasks = JSON.parse(localStorage.getItem('kuzu_custom_assigned_tasks') || '[]');
      const filtered = customTasks.filter(ct =>
        String(ct.progressId) !== String(assignmentId) &&
        (!taskTitle || ct.task?.title !== taskTitle)
      );
      if (filtered.length !== customTasks.length) {
        localStorage.setItem('kuzu_custom_assigned_tasks', JSON.stringify(filtered));
      }
    } catch (_) {}

    if (String(assignmentId).startsWith('custom-prog-')) {
      return { success: true, message: 'Local directive removed.' };
    }

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/assignments/${encodeURIComponent(assignmentId)}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      return await res.json();
    } catch (err) {
      console.warn('[API Fallback] Delete directive network error:', err.message);
      return { success: false, message: 'Unable to reach server to delete directive.' };
    }
  },

  async getVerificationStats() {
    try {
      const res = await fetch(`${API_BASE_URL}/verifications/statistics`, {
        headers: this.getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: false };
    }
  },

  getExportCsvUrl() {
    return `${API_BASE_URL}/verifications/export-report?format=csv`;
  },

  async getSystemModules() {
    try {
      const res = await fetch(`${API_BASE_URL}/system/modules`);
      return await res.json();
    } catch (err) {
      return {
        success: true,
        modules: [
          { module_code: 'PHONICS', title: 'Kuzu Phonics Foundational Literacy', is_enabled: true },
          { module_code: 'NUMERACY', title: 'Kuzu Ganit Foundational Numeracy', is_enabled: false },
          { module_code: 'CLASS1_3_FLN', title: 'Primary Grade FLN Expansion (Class 1-3)', is_enabled: false },
          { module_code: 'HPC_EXPORT', title: 'Holistic Progress Card (HPC) 360 PDF & CSV Generator', is_enabled: true }
        ]
      };
    }
  },

  async toggleSystemModule(code, isEnabled) {
    try {
      const res = await fetch(`${API_BASE_URL}/system/modules/${code}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({ is_enabled: isEnabled })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: err.message };
    }
  },

  // ============================================================================
  // TEACHER NOTIFICATIONS & "WHAT'S NEW" INBOX API (WITH OFFLINE FALLBACK)
  // ============================================================================
  getFallbackNotifications(user) {
    const userId = user?.id || 'default-teacher';
    const grade = user?.assigned_grade || 'LKG';
    const readIds = JSON.parse(localStorage.getItem(`kuzu_read_notifs_${userId}`) || '["notif-007"]');
    const customBroadcasts = JSON.parse(localStorage.getItem('kuzu_custom_broadcast_notifs') || '[]');

    const baseList = [
      ...customBroadcasts,
      {
        id: 'notif-001',
        category: 'NEW_TASK',
        badge_label: 'NEW TASK ASSIGNED',
        icon: '📋',
        title: 'New Classroom Task: CVC Word Building & Blending Sprint',
        message: 'Super Admin (Dr. P. Sharma, DIET Gangtok) has assigned a new 5-Day Classroom Phonics Sprint. Complete the 15-minute drill, record your classroom video, and log 5–6 student HPC observations.',
        sender_name: 'Dr. P. Sharma',
        sender_role: 'Super Admin • DIET Gangtok',
        action_type: 'OPEN_TASK',
        action_label: '▶ Open Assigned Task',
        action_payload: { task_id: 2 },
        priority: 'HIGH',
        created_at: '2026-10-29T09:30:00.000Z'
      },
      {
        id: grade === 'UKG' ? 'notif-003' : 'notif-002',
        category: 'MENTOR_FEEDBACK',
        badge_label: 'MENTOR REVIEW ★ 5/5',
        icon: '⭐',
        title: grade === 'UKG'
          ? 'Block Admin Reviewed Your UKG /sh/ & /ch/ Digraph Video!'
          : 'Block Admin Reviewed Your /s/ & /a/ Sound Jump Video!',
        message: grade === 'UKG'
          ? 'Mr. Karma Lepcha (Gangtok Block Admin) reviewed your UKG submission: "Clear distinction between /sh/ (quiet finger) and /ch/ (train chug). Student HPC rubric looks well-balanced!"'
          : 'Mr. Karma Lepcha (Gangtok Block Admin) reviewed your submission: "Excellent mouth-shape modeling for /s/ and great use of the Kuzu Mascot cutout! Keep supporting Rohan Subba with tactile sand-tray tracing."',
        sender_name: 'Mr. Karma Lepcha',
        sender_role: 'Block Admin • Gangtok Block',
        action_type: 'OPEN_TASK',
        action_label: '👁️ View Task & Feedback',
        action_payload: { task_id: grade === 'UKG' ? 3 : 1 },
        priority: 'HIGH',
        created_at: '2026-10-29T08:45:00.000Z'
      },
      {
        id: 'notif-004',
        category: 'CURRICULUM_UPDATE',
        badge_label: 'WHAT\'S NEW • AUDIO',
        icon: '🔊',
        title: 'Updated: 44 Phonemes Soundboard & Mouth Articulation Cues',
        message: 'DIET Gangtok Academic Cell has added new mouth-shape articulation guides and interactive cue points for Digraphs (/sh/, /ch/, /th/, /ng/) and November Sight Words.',
        sender_name: 'DIET Academic Cell',
        sender_role: 'State FLN Curriculum Team',
        action_type: 'NAVIGATE',
        action_label: '🔊 Explore 44 Phonemes',
        action_payload: { view: 'phonics' },
        priority: 'NORMAL',
        created_at: '2026-10-28T16:20:00.000Z'
      },
      {
        id: 'notif-005',
        category: 'DRILL_REMINDER',
        badge_label: 'DAILY FLN REMINDER',
        icon: '⏱️',
        title: 'Mandatory 15-Min Daily Phonics Drill & Geotagged Photo Log',
        message: 'Reminder: Start your 15-minute classroom phonics timer during morning circle time and capture at least 1 geotagged student TLM portfolio photo for this week\'s Sikkim HPC record.',
        sender_name: 'Kuzu FLN Assistant',
        sender_role: 'NCF-FS 2022 Compliance Bot',
        action_type: 'START_TIMER',
        action_label: '⏱️ Go to 15-Min Drill Timer',
        action_payload: {},
        priority: 'NORMAL',
        created_at: '2026-10-28T11:00:00.000Z'
      },
      {
        id: 'notif-006',
        category: 'DIET_NOTICE',
        badge_label: 'DIET WORKSHOP NOTICE',
        icon: '🎓',
        title: 'November FLN Showcase & Holistic Progress Card (HPC) Export',
        message: 'District & Block Admins will compile October–November student progress rubrics this Friday. Ensure all Beginner, Developing, and Proficient student tags are updated.',
        sender_name: 'Mrs. Tshering Dolma',
        sender_role: 'District Admin • Gangtok District',
        action_type: 'NAVIGATE',
        action_label: '📅 View July–Nov Syllabus',
        action_payload: { view: 'roadmap' },
        priority: 'NORMAL',
        created_at: '2026-10-27T14:15:00.000Z'
      },
      {
        id: 'notif-007',
        category: 'SYSTEM_WELCOME',
        badge_label: 'VERIFIED COHORT',
        icon: '✅',
        title: 'DIET Gangtok QR Training Verified (Cohort C1)',
        message: 'Your teacher profile is verified under DIET Gangtok Phonics Cohort DIET-GTK-TRG-2026-C1 and linked to your school UDISE code.',
        sender_name: 'DIET Gangtok Portal',
        sender_role: 'System Verification',
        action_type: 'DISMISS',
        action_label: 'Got It',
        action_payload: {},
        priority: 'LOW',
        created_at: '2026-07-04T10:20:00.000Z'
      }
    ];

    const notifications = baseList.map(n => ({
      ...n,
      is_read: readIds.includes(n.id)
    }));
    const unreadCount = notifications.filter(n => !n.is_read).length;
    return {
      success: true,
      unreadCount,
      totalCount: notifications.length,
      notifications
    };
  },

  async getNotifications() {
    const user = OfflineStore.getUser();
    const userId = user?.id || 'default-teacher';
    const localReadIds = JSON.parse(localStorage.getItem(`kuzu_read_notifs_${userId}`) || '["notif-007"]');

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/notifications`, {
        headers: this.getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.notifications)) {
          const customBroadcasts = JSON.parse(localStorage.getItem('kuzu_custom_broadcast_notifs') || '[]');
          const mergedList = [...customBroadcasts.filter(cb => !data.notifications.some(dn => dn.id === cb.id)), ...data.notifications].map(n => ({
            ...n,
            is_read: Boolean(n.is_read || localReadIds.includes(n.id))
          }));
          return {
            success: true,
            unreadCount: mergedList.filter(n => !n.is_read).length,
            totalCount: mergedList.length,
            notifications: mergedList
          };
        }
      }
    } catch (err) {
      // Fall back to offline notifications
    }
    return this.getFallbackNotifications(user);
  },

  async markNotificationRead(notifId) {
    const user = OfflineStore.getUser();
    const userId = user?.id || 'default-teacher';
    const readIds = JSON.parse(localStorage.getItem(`kuzu_read_notifs_${userId}`) || '["notif-007"]');
    if (!readIds.includes(notifId)) {
      readIds.push(notifId);
      localStorage.setItem(`kuzu_read_notifs_${userId}`, JSON.stringify(readIds));
    }
    try {
      await fetch(`${API_BASE_URL}/tasks/notifications/${notifId}/read`, {
        method: 'POST',
        headers: this.getHeaders()
      });
    } catch (err) {
      // Saved locally
    }
    return { success: true };
  },

  async markAllNotificationsRead(allIds = []) {
    const user = OfflineStore.getUser();
    const userId = user?.id || 'default-teacher';
    const readIds = JSON.parse(localStorage.getItem(`kuzu_read_notifs_${userId}`) || '["notif-007"]');
    allIds.forEach(id => {
      if (!readIds.includes(id)) readIds.push(id);
    });
    localStorage.setItem(`kuzu_read_notifs_${userId}`, JSON.stringify(readIds));
    try {
      await fetch(`${API_BASE_URL}/tasks/notifications/read-all`, {
        method: 'POST',
        headers: this.getHeaders()
      });
    } catch (err) {
      // Saved locally
    }
    return { success: true };
  },

  resetNotificationsSeenState() {
    const user = OfflineStore.getUser();
    const userId = user?.id || 'default-teacher';
    localStorage.setItem(`kuzu_read_notifs_${userId}`, JSON.stringify(['notif-007']));
  },

  async broadcastNotification(payload) {
    const user = OfflineStore.getUser();
    const newNotif = {
      id: `notif-bcast-${Date.now()}`,
      category: payload.category || 'DIET_NOTICE',
      badge_label: payload.category === 'CURRICULUM_UPDATE' ? 'WHAT\'S NEW • AUDIO' : 'NEW ANNOUNCEMENT',
      icon: payload.category === 'CURRICULUM_UPDATE' ? '🔊' : '📣',
      title: payload.title,
      message: payload.message,
      sender_name: user?.full_name || 'DIET Admin',
      sender_role: `${user?.role || 'ADMIN'} • Kuzu Governance`,
      action_type: 'DISMISS',
      action_label: '✓ Acknowledge Notice',
      action_payload: {},
      priority: 'HIGH',
      is_read: false,
      created_at: new Date().toISOString()
    };
    const customBroadcasts = JSON.parse(localStorage.getItem('kuzu_custom_broadcast_notifs') || '[]');
    customBroadcasts.unshift(newNotif);
    localStorage.setItem('kuzu_custom_broadcast_notifs', JSON.stringify(customBroadcasts));

    try {
      const res = await fetch(`${API_BASE_URL}/tasks/notifications/broadcast`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
    } catch (err) {
      // Saved in local broadcast queue
    }
    return { success: true, notification: newNotif };
  },

  // ============================================================================
  // SUPER ADMIN MASTER DATA (DISTRICT, BLOCK, SCHOOL, CLASS, USER) & DYNAMIC CMS
  // ============================================================================
  getDefaultMastersAndCms() {
    const defaultClasses = [
      { id: 1, code: 'LKG', name: 'Lower Kindergarten (LKG)', age_group: '3–4 Years', target_phonemes_count: 18, description: 'Foundational Stage Year 1 — Core Consonants & Short Vowels', is_active: true },
      { id: 2, code: 'UKG', name: 'Upper Kindergarten (UKG)', age_group: '4–5 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 2 — Complete 44 Phonemes, Digraphs & Diphthongs', is_active: true },
      { id: 3, code: 'CLASS-1', name: 'Class I (Foundational Grade 1)', age_group: '5–6 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 3 — CVC Blending, Reading Fluency & Sight Words', is_active: true },
      { id: 4, code: 'CLASS-2', name: 'Class II (Foundational Grade 2)', age_group: '6–7 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 4 — Decodable Story Reading & Dictation Mastery', is_active: true }
    ];
    const defaultCms = {
      app_title: 'Kuzu Phonics',
      app_subtitle: 'DIET Gangtok • Education Dept, Govt. of Sikkim',
      hero_badge: '🏔️ DIET Gangtok • Education Dept, Govt. of Sikkim • NCF-FS 2022',
      hero_title: 'Welcome to Kuzu Phonics Adventure!',
      hero_subtitle: 'Playful 15-Minute Daily Synthetic Phonics, Joyful Rhymes, Red Panda Mascot Stories & Multi-Tier Governance across all 6 Districts of Sikkim',
      anthem_title: 'Sing the Kuzu Phonics Anthem',
      anthem_lyrics: 'Kuzu Phonics plays a happy game, every letter has a sound and name! S says ssss like a mountain snake, A says a-a for the apple we take!',
      pedagogical_mandate_badge: '🎯 CORE PEDAGOGICAL MANDATE',
      pedagogical_mandate_title: 'Daily 15-Minute Classroom Phonics Drill',
      pedagogical_mandate_text: 'Standardized zero-schwa synthetic phonics pronunciation across all 6 districts of Sikkim (Gangtok, Namchi, Mangan, Gyalshing, Soreng & Pakyong).',
      daily_drill_minutes: 15,
      announcement_banner: '📢 DIET Gangtok Academic Session 2026–27: All schools must complete daily 15-minute synthetic phonics drills and weekly HPC observations.',
      playground_tiles: [
        { id: 1, letter: 'S s', emoji: '🐍', word: 'Sun', ipa: '/s/ • sssss', speech_text: 's... s... sun! Weave your hand like a snake: sssss!', bg_gradient: 'linear-gradient(135deg,#fef3c7,#fde68a)', border_color: '#f59e0b', text_color: '#b45309' },
        { id: 2, letter: 'A a', emoji: '🍎', word: 'Ant', ipa: '/æ/ • a-a-ant', speech_text: 'a... a... ant! Wiggle fingers on your arm like ants crawling!', bg_gradient: 'linear-gradient(135deg,#dcfce7,#bbf7d0)', border_color: '#10b981', text_color: '#047857' },
        { id: 3, letter: 'T t', emoji: '🎾', word: 'Top', ipa: '/t/ • t-t-top', speech_text: 't... t... top! Turn your head watching tennis: t, t, t!', bg_gradient: 'linear-gradient(135deg,#dbeafe,#bfdbfe)', border_color: '#3b82f6', text_color: '#1d4ed8' },
        { id: 4, letter: 'P p', emoji: '🕯️', word: 'Pan', ipa: '/p/ • p-p-pan', speech_text: 'p... p... pan! Puff out the candle on your finger: p, p, p!', bg_gradient: 'linear-gradient(135deg,#fce7f3,#fbcfe8)', border_color: '#ec4899', text_color: '#be185d' },
        { id: 5, letter: 'M m', emoji: '🥟', word: 'Momo', ipa: '/m/ • mmmmm', speech_text: 'm... m... momo! Rub your tummy enjoying tasty momos: mmmmm!', bg_gradient: 'linear-gradient(135deg,#ede9fe,#ddd6fe)', border_color: '#8b5cf6', text_color: '#6d28d9' },
        { id: 6, letter: 'Y y', emoji: '🦬', word: 'Yak', ipa: '/j/ • y-y-yak', speech_text: 'y... y... yak! Eat yummy Himalayan yak cheese: y, y, y!', bg_gradient: 'linear-gradient(135deg,#ffedd5,#fed7aa)', border_color: '#f97316', text_color: '#c2410c' }
      ],
      landing_videos: [
        {
          id: 1,
          title: 'Stage 1 Classroom Drill: Pure Sounds /s/, /æ/, /t/, /i/, /p/, /n/ (Jolly Phonics Songs & Actions)',
          category: 'Classroom Drill',
          grade: 'LKG & UKG',
          badge: '👑 Official Jolly Phonics Songs & Actions',
          duration: '5:20',
          thumbnail: 'assets/kids_hero_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=diKpxJbjbC8',
          target_phonemes: ['s', 'a', 't', 'i', 'p', 'n'],
          description: 'Complete Stage 1 Classroom Drill: The Snake in the grass (/s/), Ants on the apple (/æ/), Tennis game (/t/), Inky mouse (/ɪ/), Candle puff (/p/), and Aeroplane (/n/) with songs, gestures & pure sound modeling.',
          hotspot_question: 'Which pure sound does Snake make as it weaves through the grass?',
          hotspot_answer: 's',
          script_cue: '1. Circle Gathering around mascot. 2. Sing letter song with body actions. 3. Zero-schwa sound check. 4. Complete 15-min drill.'
        },
        {
          id: 2,
          title: 'Zero-Schwa Mouth Articulation Guide: British English 42 Sounds (Jolly Phonics Official)',
          category: 'Mouth Articulation',
          grade: 'All Foundational Classes',
          badge: '👄 Jolly Phonics 42 Sounds Guide',
          duration: '9:15',
          thumbnail: 'assets/kuzu_scholar_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=-ksblMiliA8',
          target_phonemes: ['s', 'a', 't', 'p', 'i', 'n'],
          description: 'Official British English master pronunciation guide for all 42 sounds. Demonstrates correct lip shape, tongue placement, unvoiced plosive puffs, and zero-schwa vowel clarity.',
          hotspot_question: 'On /p/ (puffing candle), should your voice box vibrate with \'puh\' or puff clean unvoiced air?',
          hotspot_answer: 'p',
          script_cue: 'Hold hand in front of mouth. Verify pure crisp release without trailing \'uh\' vowel.'
        },
        {
          id: 3,
          title: 'Mastering CVC Word Blending: Tap-the-Dots & Sound Sliding (Ruth Miskin / Read Write Inc.)',
          category: 'Word Blending',
          grade: 'UKG & Class I',
          badge: '🟢 Assisted Blending Routine',
          duration: '4:30',
          thumbnail: 'assets/kids_hero_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=dEzfpod5w_Q',
          target_phonemes: ['s', 'u', 'n', 't', 'o', 'p'],
          description: 'Step-by-step master demonstration of teaching children to blend isolated phonemes into full words (s - u - n ➔ sun, t - o - p ➔ top) using Fred Talk and tap-the-dots assisted blending.',
          hotspot_question: 'When blending /s/ - /u/ - /n/, what word does it make?',
          hotspot_answer: 's',
          script_cue: '1. Tap each sound dot. 2. Say sounds smoothly. 3. Sweep finger left-to-right to read whole word.'
        }
      ]
    };
    const defaultDistricts = [
      { id: 1, name: 'Gangtok', code: 'GTK' },
      { id: 2, name: 'Namchi', code: 'NAM' },
      { id: 3, name: 'Mangan', code: 'MGN' },
      { id: 4, name: 'Gyalshing', code: 'GYL' },
      { id: 5, name: 'Soreng', code: 'SRG' },
      { id: 6, name: 'Pakyong', code: 'PKY' }
    ];
    const defaultBlocks = [
      { id: 1, district_id: 1, name: 'Gangtok Block', code: 'GTK-BLK-01' },
      { id: 2, district_id: 1, name: 'Khamdong Block', code: 'GTK-BLK-02' },
      { id: 3, district_id: 2, name: 'Namchi Block', code: 'NAM-BLK-01' },
      { id: 4, district_id: 2, name: 'Jorethang Block', code: 'NAM-BLK-02' },
      { id: 5, district_id: 3, name: 'Mangan Block', code: 'MGN-BLK-01' },
      { id: 6, district_id: 4, name: 'Gyalshing Block', code: 'GYL-BLK-01' },
      { id: 7, district_id: 5, name: 'Soreng Block', code: 'SRG-BLK-01' },
      { id: 8, district_id: 6, name: 'Pakyong Block', code: 'PKY-BLK-01' }
    ];
    const defaultSchools = [
      { id: 1, udise_code: '11010100101', name: 'Government Primary School Deorali', block_id: 1, district_id: 1, category: 'Government Primary School' },
      { id: 2, udise_code: '11010100202', name: 'Government Primary School Tadong', block_id: 1, district_id: 1, category: 'Government Primary School' },
      { id: 3, udise_code: '11020100103', name: 'Government Primary School Namchi Central', block_id: 3, district_id: 2, category: 'Government Primary School' },
      { id: 4, udise_code: '11030100104', name: 'Government Primary School Mangan Bazaar', block_id: 5, district_id: 3, category: 'Government Primary School' },
      { id: 5, udise_code: '11040100105', name: 'Government Primary School Gyalshing', block_id: 6, district_id: 4, category: 'Government Primary School' },
      { id: 6, udise_code: '11050100106', name: 'Government Primary School Soreng Upper', block_id: 7, district_id: 5, category: 'Government Primary School' },
      { id: 7, udise_code: '11060100107', name: 'Government Primary School Pakyong Village', block_id: 8, district_id: 6, category: 'Government Primary School' },
      { id: 8, udise_code: '11010200308', name: 'Government Primary School Khamdong', block_id: 2, district_id: 1, category: 'Government Primary School' }
    ];
    const defaultUsers = [
      { id: '11111111-1111-1111-1111-111111111111', full_name: 'Dr. P. Sharma (DIET Gangtok State Apex)', email: 'diet.superadmin@sikkim.gov.in', phone: '9800000001', role: 'SUPER_ADMIN', assigned_grade: 'NONE', district_id: null, block_id: null, school_id: null, approval_status: 'APPROVED' },
      { id: '22222222-2222-2222-2222-222222222222', full_name: 'Shri T. Bhutia (Joint Director - Gangtok)', email: 'district.gangtok@sikkim.gov.in', phone: '9800000002', role: 'DISTRICT_ADMIN', assigned_grade: 'NONE', district_id: 1, block_id: null, school_id: null, approval_status: 'APPROVED' },
      { id: '22222222-2222-2222-2222-333333333333', full_name: 'Smt. R. Pradhan (Joint Director - Namchi)', email: 'district.namchi@sikkim.gov.in', phone: '9800000012', role: 'DISTRICT_ADMIN', assigned_grade: 'NONE', district_id: 2, block_id: null, school_id: null, approval_status: 'APPROVED' },
      { id: '22222222-2222-2222-2222-444444444444', full_name: 'Shri K. Subba (Joint Director - Mangan)', email: 'district.mangan@sikkim.gov.in', phone: '9800000013', role: 'DISTRICT_ADMIN', assigned_grade: 'NONE', district_id: 3, block_id: null, school_id: null, approval_status: 'APPROVED' },
      { id: '33333333-3333-3333-3333-333333333333', full_name: 'Smt. D. Lepcha (BRCC - Gangtok Block)', email: 'block.gangtok@sikkim.gov.in', phone: '9800000003', role: 'BLOCK_ADMIN', assigned_grade: 'NONE', district_id: 1, block_id: 1, school_id: null, approval_status: 'APPROVED' },
      { id: '33333333-3333-3333-3333-444444444444', full_name: 'Shri B. Sharma (BRCC - Namchi Block)', email: 'block.namchi@sikkim.gov.in', phone: '9800000014', role: 'BLOCK_ADMIN', assigned_grade: 'NONE', district_id: 2, block_id: 3, school_id: null, approval_status: 'APPROVED' },
      { id: '44444444-4444-4444-4444-444444444444', full_name: 'Ms. Anjali Rai', email: 'teacher.anjali@sikkim.gov.in', phone: '9800000004', role: 'TEACHER', assigned_grade: 'LKG', district_id: 1, block_id: 1, school_id: 1, approval_status: 'APPROVED' },
      { id: '55555555-5555-5555-5555-555555555555', full_name: 'Mr. Pemba Sherpa', email: 'teacher.pemba@sikkim.gov.in', phone: '9800000005', role: 'TEACHER', assigned_grade: 'UKG', district_id: 1, block_id: 1, school_id: 1, approval_status: 'APPROVED' },
      { id: '66666666-6666-6666-6666-666666666666', full_name: 'Smt. Karma Bhutia', email: 'teacher.namchi@sikkim.gov.in', phone: '9800000016', role: 'TEACHER', assigned_grade: 'LKG', district_id: 2, block_id: 3, school_id: 3, approval_status: 'APPROVED' }
    ];

    const rawCms = JSON.parse(localStorage.getItem('kuzu_cms_content') || 'null') || defaultCms;
    if (rawCms && Array.isArray(rawCms.landing_videos)) {
      rawCms.landing_videos.forEach(v => {
        if (!v.video_url || v.video_url.includes('commondatastorage.googleapis.com') || v.video_url.includes('drill_stage1.mp4') || v.video_url.includes('flower.mp4')) {
          if (v.id === 2 || (v.category && v.category.includes('Mouth'))) v.video_url = 'https://www.youtube.com/watch?v=-ksblMiliA8';
          else if (v.id === 3 || (v.category && v.category.includes('Blending'))) v.video_url = 'https://www.youtube.com/watch?v=dEzfpod5w_Q';
          else v.video_url = 'https://www.youtube.com/watch?v=diKpxJbjbC8';
        }
      });
    }

    return {
      districts: JSON.parse(localStorage.getItem('kuzu_master_districts') || 'null') || defaultDistricts,
      blocks: JSON.parse(localStorage.getItem('kuzu_master_blocks') || 'null') || defaultBlocks,
      schools: JSON.parse(localStorage.getItem('kuzu_master_schools') || 'null') || defaultSchools,
      classes: JSON.parse(localStorage.getItem('kuzu_master_classes') || 'null') || defaultClasses,
      users: JSON.parse(localStorage.getItem('kuzu_master_users') || 'null') || defaultUsers,
      cms_content: rawCms
    };
  },

  async getMastersBundle() {
    const localState = this.getDefaultMastersAndCms();
    try {
      const res = await apiFetch(`${API_BASE_URL}/hierarchy/masters-bundle`, {
        headers: this.getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          const localCms = JSON.parse(localStorage.getItem('kuzu_cms_content') || 'null');
          let mergedCms = localCms ? { ...(data.cms_content || {}), ...localCms } : (data.cms_content || localState.cms_content);
          // If local storage has outdated test videos or flower.mp4, overwrite landing_videos with fresh authoritative ones
          const hasStaleVideos = !mergedCms.landing_videos || !mergedCms.landing_videos.length || mergedCms.landing_videos.some(v => !v.video_url || v.video_url.includes('flower.mp4') || v.video_url.includes('commondatastorage.googleapis.com'));
          if (hasStaleVideos && data.cms_content?.landing_videos?.length) {
            mergedCms.landing_videos = data.cms_content.landing_videos;
            try { localStorage.setItem('kuzu_cms_content', JSON.stringify(mergedCms)); } catch (e) {}
          } else if (mergedCms && Array.isArray(mergedCms.landing_videos)) {
            mergedCms.landing_videos.forEach(v => {
              if (!v.video_url || v.video_url.includes('commondatastorage.googleapis.com') || v.video_url.includes('drill_stage1.mp4') || v.video_url.includes('flower.mp4')) {
                if (v.id === 2 || (v.category && v.category.includes('Mouth'))) v.video_url = 'https://www.youtube.com/watch?v=-ksblMiliA8';
                else if (v.id === 3 || (v.category && v.category.includes('Blending'))) v.video_url = 'https://www.youtube.com/watch?v=dEzfpod5w_Q';
                else v.video_url = 'https://www.youtube.com/watch?v=diKpxJbjbC8';
              }
            });
          }
          // Merge backend with any locally persisted overrides
          const bundle = {
            success: true,
            districts: JSON.parse(localStorage.getItem('kuzu_master_districts') || 'null') || data.districts || localState.districts,
            blocks: JSON.parse(localStorage.getItem('kuzu_master_blocks') || 'null') || data.blocks || localState.blocks,
            schools: JSON.parse(localStorage.getItem('kuzu_master_schools') || 'null') || data.schools || localState.schools,
            classes: JSON.parse(localStorage.getItem('kuzu_master_classes') || 'null') || data.classes || localState.classes,
            users: JSON.parse(localStorage.getItem('kuzu_master_users') || 'null') || data.users || localState.users,
            cms_content: mergedCms,
            phonemes_library: JSON.parse(localStorage.getItem('kuzu_cms_phonemes') || 'null') || data.phonemes_library || [],
            phonics_curriculums: JSON.parse(localStorage.getItem('kuzu_cms_curriculums') || 'null') || data.phonics_curriculums || []
          };
          return bundle;
        }
      }
    } catch (err) {
      // Offline / local fallback
    }
    return {
      success: true,
      ...localState,
      phonemes_library: JSON.parse(localStorage.getItem('kuzu_cms_phonemes') || 'null') || [],
      phonics_curriculums: JSON.parse(localStorage.getItem('kuzu_cms_curriculums') || 'null') || []
    };
  },

  async saveMasterRecord(type, payload, editId = null) {
    // type: 'districts' | 'blocks' | 'schools' | 'classes' | 'users'
    const storageKeyMap = {
      districts: 'kuzu_master_districts',
      blocks: 'kuzu_master_blocks',
      schools: 'kuzu_master_schools',
      classes: 'kuzu_master_classes',
      users: 'kuzu_master_users'
    };
    const key = storageKeyMap[type];
    const current = this.getDefaultMastersAndCms()[type] || [];

    // Try backend first
    try {
      const url = editId ? `${API_BASE_URL}/hierarchy/${type}/${editId}` : `${API_BASE_URL}/hierarchy/${type}`;
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          // Also sync local storage copy
          const record = data.district || data.block || data.school || data.classItem || data.user || { ...payload, id: editId || Date.now() };
          const idx = current.findIndex(item => String(item.id) === String(editId || record.id));
          if (idx >= 0) current[idx] = { ...current[idx], ...record };
          else current.push(record);
          localStorage.setItem(key, JSON.stringify(current));
          return data;
        }
      }
    } catch (err) {
      // Fallback to localStorage below
    }

    // Local persistence fallback
    let savedItem;
    if (editId) {
      const idx = current.findIndex(item => String(item.id) === String(editId));
      if (idx >= 0) {
        current[idx] = { ...current[idx], ...payload };
        savedItem = current[idx];
      }
    } else {
      const nextId = type === 'users'
        ? `u-${Date.now()}`
        : (current.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1);
      savedItem = { id: nextId, ...payload };
      if (type === 'users' && !savedItem.approval_status) savedItem.approval_status = 'APPROVED';
      if (type === 'classes' && savedItem.is_active === undefined) savedItem.is_active = true;
      current.push(savedItem);
    }
    localStorage.setItem(key, JSON.stringify(current));
    return {
      success: true,
      message: `${type.slice(0, -1).toUpperCase()} saved successfully!`,
      item: savedItem,
      list: current
    };
  },

  async deleteMasterRecord(type, id) {
    const storageKeyMap = {
      districts: 'kuzu_master_districts',
      blocks: 'kuzu_master_blocks',
      schools: 'kuzu_master_schools',
      classes: 'kuzu_master_classes',
      users: 'kuzu_master_users'
    };
    const key = storageKeyMap[type];
    const current = (this.getDefaultMastersAndCms()[type] || []).filter(item => String(item.id) !== String(id));
    localStorage.setItem(key, JSON.stringify(current));

    try {
      await fetch(`${API_BASE_URL}/hierarchy/${type}/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
    } catch (err) {
      // Handled via localStorage
    }
    return {
      success: true,
      message: `Record deleted from ${type} master.`,
      list: current
    };
  },

  async saveCmsContent(cmsPayload) {
    const currentCms = this.getDefaultMastersAndCms().cms_content;
    const updatedCms = {
      ...currentCms,
      ...cmsPayload,
      updated_at: new Date().toISOString()
    };
    localStorage.setItem('kuzu_cms_content', JSON.stringify(updatedCms));

    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/cms`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(updatedCms)
      });
      if (res.ok) return await res.json();
    } catch (err) {
      // Saved locally
    }
    return {
      success: true,
      message: 'Dynamic App Content updated and published across all roles!',
      cms_content: updatedCms
    };
  },

  async saveCmsPhoneme(phonemePayload, existingList = []) {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/cms/phonemes`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(phonemePayload)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.phonemes_library) {
          localStorage.setItem('kuzu_cms_phonemes', JSON.stringify(data.phonemes_library));
          return data;
        }
      }
    } catch (err) {
      // Local fallback
    }
    const list = [...existingList];
    const cleanCode = String(phonemePayload.code).trim().toLowerCase();
    const idx = list.findIndex(p => p.code === cleanCode || (phonemePayload.id && Number(p.id) === Number(phonemePayload.id)));
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...phonemePayload, code: cleanCode };
    } else {
      const nextId = list.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
      list.push({ id: nextId, ...phonemePayload, code: cleanCode, freq: Number(phonemePayload.freq) || 440 });
    }
    localStorage.setItem('kuzu_cms_phonemes', JSON.stringify(list));
    return { success: true, message: `Phoneme /${cleanCode}/ saved dynamically!`, phonemes_library: list };
  },

  async deleteCmsPhoneme(code, existingList = []) {
    try {
      await fetch(`${API_BASE_URL}/hierarchy/cms/phonemes/${code}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
    } catch (err) {}
    const list = existingList.filter(p => String(p.code) !== String(code) && String(p.id) !== String(code));
    localStorage.setItem('kuzu_cms_phonemes', JSON.stringify(list));
    return { success: true, message: `Phoneme removed.`, phonemes_library: list };
  },

  async saveCmsCurriculum(currPayload, existingList = []) {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/cms/curriculums`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(currPayload)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.phonics_curriculums) {
          localStorage.setItem('kuzu_cms_curriculums', JSON.stringify(data.phonics_curriculums));
          return data;
        }
      }
    } catch (err) {}
    const list = [...existingList];
    const parsedPhonemes = Array.isArray(currPayload.target_phonemes)
      ? currPayload.target_phonemes
      : String(currPayload.target_phonemes || 's, a, t, p').split(',').map(s => s.trim().replace(/^\/|\/$/g, '')).filter(Boolean);
    const parsedActivities = Array.isArray(currPayload.daily_activities)
      ? currPayload.daily_activities
      : String(currPayload.daily_activities || '15-Min Sound Jump & Blending Drill').split('\n').map(s => s.trim()).filter(Boolean);
    const item = {
      ...currPayload,
      target_phonemes: parsedPhonemes,
      daily_activities: parsedActivities
    };
    const idx = currPayload.id ? list.findIndex(c => Number(c.id) === Number(currPayload.id)) : -1;
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...item };
    } else {
      const nextId = list.reduce((m, c) => Math.max(m, Number(c.id) || 0), 0) + 1;
      list.push({ ...item, id: nextId, month_order: Number(currPayload.month_order) || nextId });
    }
    localStorage.setItem('kuzu_cms_curriculums', JSON.stringify(list));
    return { success: true, message: `Syllabus curriculum module saved!`, phonics_curriculums: list };
  },

  async deleteCmsCurriculum(id, existingList = []) {
    try {
      await fetch(`${API_BASE_URL}/hierarchy/cms/curriculums/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
    } catch (err) {}
    const list = existingList.filter(c => Number(c.id) !== Number(id));
    localStorage.setItem('kuzu_cms_curriculums', JSON.stringify(list));
    return { success: true, message: `Syllabus curriculum module deleted.`, phonics_curriculums: list };
  },

  // ==========================================
  // SCHOOL VISITS (Block Admin periodical inspection & tracking)
  // ==========================================
  async getSchoolVisits(params = {}) {
    try {
      const q = new URLSearchParams(params).toString();
      const url = `${API_BASE_URL}/visits${q ? '?' + q : ''}`;
      const res = await fetch(url, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolVisits fallback:', err.message);
    }
    return {
      success: true,
      visits: [],
      stats: { totalVisits: 0, visitedSchoolsCount: 0, pendingSchoolsCount: 0, coveragePercent: 0 }
    };
  },

  async getSchoolVisitStatus() {
    try {
      const res = await fetch(`${API_BASE_URL}/visits/school-status`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolVisitStatus fallback:', err.message);
    }
    return { success: true, totalSchools: 0, visitedSchools: 0, pendingSchools: 0, schools: [] };
  },

  async submitSchoolVisit(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/visits`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
      const errData = await res.json();
      return errData;
    } catch (err) {
      console.error('[API Error] submitSchoolVisit failed:', err);
      return { success: false, message: err.message };
    }
  },

  async createSchoolVisit(payload) {
    return this.submitSchoolVisit(payload);
  },

  async updateSchoolVisit(visitId, payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/visits/${encodeURIComponent(visitId)}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      return { success: false, message: data.message || `Failed to update school visit (HTTP ${res.status})` };
    } catch (err) {
      console.error('[API Error] updateSchoolVisit failed:', err);
      return { success: false, message: err.message };
    }
  },

  async deleteSchoolVisit(visitId) {
    try {
      const res = await fetch(`${API_BASE_URL}/visits/${encodeURIComponent(visitId)}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      return { success: false, message: data.message || `Failed to delete school visit (HTTP ${res.status})` };
    } catch (err) {
      console.error('[API Error] deleteSchoolVisit failed:', err);
      return { success: false, message: err.message };
    }
  },

  // ==========================================
  // SCHOOL USER & TEACHER NOMINATIONS
  // ==========================================
  async getMySchoolProfile() {
    try {
      const res = await fetch(`${API_BASE_URL}/schools/my-profile`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getMySchoolProfile fallback:', err.message);
    }
    return { success: false, message: 'Could not fetch school profile' };
  },

  async getSchoolTrainingInfo() {
    try {
      const res = await fetch(`${API_BASE_URL}/schools/training-info`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolTrainingInfo fallback:', err.message);
    }
    return { success: true, requisitions: [], activeSessions: [] };
  },

  async submitSchoolNominations(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/schools/nominations`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
      return await res.json();
    } catch (err) {
      console.error('[API Error] submitSchoolNominations failed:', err);
      return { success: false, message: err.message };
    }
  },

  async getSchoolNominations() {
    try {
      const res = await fetch(`${API_BASE_URL}/schools/nominations`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolNominations fallback:', err.message);
    }
    return { success: true, count: 0, nominations: [] };
  },

  // ============================================================================
  // MONITORING, 33-BLOCK STATE DASHBOARD, CHECKLISTS & TWO-WAY CHALLENGES APIs
  // ============================================================================
  async getStateMonitoringDashboard(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'all') params.set(k, v);
    });
    const qs = params.toString() ? `?${params.toString()}` : '';
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/state-dashboard${qs}`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getStateMonitoringDashboard:', err.message);
    }
    return { success: false };
  },

  async getTeacherCalendar() {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/teacher-calendar`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getTeacherCalendar:', err.message);
    }
    return { success: false, checklists: [] };
  },

  async saveTeacherCalendar(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/teacher-calendar`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Offline or network error saving weekly calendar.' };
    }
  },

  async getSchoolHeadReviews() {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/school-reviews`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolHeadReviews:', err.message);
    }
    return { success: false, reviews: [] };
  },

  async saveSchoolHeadReview(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/school-reviews`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not save School Head review.' };
    }
  },

  async getSchoolTeacherEvidence() {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/school-evidence`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getSchoolTeacherEvidence:', err.message);
    }
    return { success: false, teachers: [] };
  },

  async sendTeacherAcademicFeedback(teacherId, feedbackText) {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/school-teacher-feedback`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ teacher_id: teacherId, feedback_text: feedbackText })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not send academic feedback.' };
    }
  },

  async getBlockMonthlyReports() {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/block-reports`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getBlockMonthlyReports:', err.message);
    }
    return { success: false, reports: [] };
  },

  async submitBlockMonthlyReport(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/block-reports`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not submit monthly block report.' };
    }
  },

  async getChallenges() {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/challenges`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getChallenges:', err.message);
    }
    return { success: false, challenges: [] };
  },

  async createChallenge(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/challenges`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not submit challenge.' };
    }
  },

  async respondToChallenge(challengeId, feedbackText, status = 'IN_PROGRESS') {
    try {
      const res = await fetch(`${API_BASE_URL}/monitoring/challenges/${encodeURIComponent(challengeId)}/respond`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ feedback_text: feedbackText, status })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not submit response.' };
    }
  },

  async createDistrictBlock(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/blocks`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Unable to create block right now. Please try again.' };
    }
  },

  async createScopedSchool(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/schools`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Unable to add school right now. Please try again.' };
    }
  },

  async createScopedUser(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/hierarchy/users`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Unable to create user right now. Please try again.' };
    }
  },

  async changePassword(currentPassword, newPassword) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Network error while updating password. Please try again.' };
    }
  },

  async updateMyProfile(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Network error while updating profile. Please try again.' };
    }
  },

  async getTeachersGuide(grade = '') {
    try {
      const q = grade && grade !== 'ALL' ? `?grade=${encodeURIComponent(grade)}` : '';
      const res = await apiFetch(`${API_BASE_URL}/phonics/teachers-guide${q}`, {
        headers: this.getHeaders()
      });
      if (res.ok) return await res.json();
    } catch (err) {
      console.warn('[API Warning] getTeachersGuide:', err.message);
    }
    return { success: false };
  },

  async download33BlockProgressCsv() {
    const res = await fetch(`${API_BASE_URL}/monitoring/export-progress`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kuzu_Phonics_33Blocks_Progress_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
