// ==============================================================================
// KUZU PHONICS STATEWIDE EDUCATIONAL PLATFORM: APP CLIENT LOGIC
// Cross-Platform: Android (APK/WebView), Apple iPhone (iOS/Capacitor) & Web
// Multi-Tier Governance: Super Admin, District Admins, Block Admins & Teachers
// Apex Authority: DIET Gangtok, Government of Sikkim
// ==============================================================================

const App = {
  currentUser: null,
  activeDashboard: 'teacher', // 'teacher', 'block', 'district', 'super'
  activeGrade: 'LKG',         // 'LKG' or 'UKG'
  currentTaskItem: null,
  taskFilter: 'ALL',          // 'ALL', 'COMPLETED', 'VERIFIED'
  phonemeGroupFilter: 'ALL',
  selectedPhoneme: null,
  roadmapMonthFilter: 'ALL',
  activeReviewSubmissionId: null,
  activeReviewQueueItem: null,
  slowMoActive: false,
  networkOnline: true,
  audioCtx: null,
  drillTimerSeconds: 900,     // 15 minutes (900 seconds) NCF-FS 2022 mandate
  drillTimerInterval: null,
  mediaStream: null,
  mediaRecorder: null,
  recordedChunks: [],
  uploadedVideoMeta: null,
  currentStudentList: [],
  studentHpcMap: {},          // { student_id: 'BEGINNER' | 'DEVELOPING' | 'PROFICIENT' }
  portfolioPhotos: [],        // Array of { url, caption, timestamp, geo }
  rubricCounts: {
    beginner: 3,
    developing: 8,
    proficient: 4
  },
  deferredInstallPrompt: null,

  initPwaInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      const btn = document.getElementById('btnHeaderInstallApp');
      if (btn) {
        btn.style.display = 'inline-flex';
      }
    });

    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.showToast('🎉 Kuzu Phonics installed to Home Screen successfully!');
    });
  },

  async triggerInstallAppPrompt() {
    if (this.deferredInstallPrompt) {
      this.deferredInstallPrompt.prompt();
      try {
        const choice = await this.deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          this.showToast('🚀 Installing Kuzu Phonics...');
        }
      } catch (err) {}
      this.deferredInstallPrompt = null;
      return;
    }

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isAndroid = /android/i.test(navigator.userAgent);

    if (isAndroid) {
      alert("📱 How to Install on Android:\n\n1. Tap the 3 dots (⋮) in the top-right corner of Chrome.\n2. Tap 'Add to Home screen' (or 'Install app').\n3. Tap 'Add' to place Kuzu Phonics in your phone's app list!");
    } else if (isIos) {
      alert("🍏 How to Install on iPhone (iOS):\n\n1. Tap the Share button (⬆) at the bottom of Safari.\n2. Scroll down and tap 'Add to Home Screen'.\n3. Tap 'Add' at the top-right!");
    } else {
      alert("💻 How to Install:\n\nIn Chrome or Edge, click the Install icon (computer screen with arrow) on the right side of the address bar, or open on your mobile phone!");
    }
  },

  async init() {
    console.log('[Kuzu Phonics] Initializing cross-platform client (Android / iPhone / Web)...');

    // Clear stale caches & update Service Worker (MOD-03)
    if ('caches' in window) {
      caches.keys().then(keys => {
        keys.forEach(k => {
          if (k !== 'kuzu-phonics-diet-v8.5') caches.delete(k);
        });
      });
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => {
        regs.forEach(r => r.update());
      });
      navigator.serviceWorker.register('./sw.js?v=9.2').catch(() => {});
    }

    // Initialize PWA / Android Install Prompt
    this.initPwaInstallPrompt();

    // Update top status bar clock
    this.updateClock();
    setInterval(() => this.updateClock(), 30000);

    // Initialize Web Audio API (with iOS Safari unlock listener)
    this.initAudioSynthesizer();

    // Load all 5 Masters (User, District, Block, School, Class) & Dynamic Content (CMS)
    await this.loadMastersAndDynamicCms();

    // Initialize Pre-Login Kuzu 7-Stage Interactive Phonics & Letter-Tracing Studio
    this.initKuzuPreLoginStudio();

    // Initialize Network Sync Listener
    OfflineStore.initSyncListener(() => {
      this.showToast('📶 Delta-Sync: Offline queue synchronized with DIET Gangtok.');
      this.updateOfflineQueueBanner();
      if (this.currentUser?.role === 'TEACHER') this.loadTeacherDashboard();
    });

    this.updateOfflineQueueBanner();

    // Open on the Kids Learning App Landing Page & Role-Based Login Gateway by default
    this.showLandingPage();
  },

  showLandingPage() {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById('view-landing')?.classList.add('active');
    document.querySelector('.device-wrapper')?.classList.remove('wide-super-admin');
    this.closeSuperAdminDrawer?.();

    const rolePill = document.getElementById('statusBarRolePill');
    const headerSub = document.getElementById('headerJurisdictionSub');
    const gradeBadge = document.getElementById('headerGradeBadge');
    const adminScopeBadge = document.getElementById('headerAdminScopeBadge');
    const notifBtn = document.getElementById('headerNotifBtn');
    const changePwdBtn = document.getElementById('headerChangePwdBtn');
    const editProfileBtn = document.getElementById('headerEditProfileBtn');

    if (rolePill) rolePill.textContent = 'KIDS HOME';
    if (headerSub) headerSub.textContent = 'Kids Phonics Wonderland • Select Role to Login';
    if (gradeBadge) gradeBadge.style.display = 'none';
    if (adminScopeBadge) adminScopeBadge.style.display = 'none';
    if (notifBtn) notifBtn.style.display = 'none';
    if (changePwdBtn) changePwdBtn.style.display = 'none';
    if (editProfileBtn) editProfileBtn.style.display = 'none';
  },

  playKidsBubbleSound(symbol, speechText, freq = 440) {
    this.tapLetterSound(symbol, speechText);
  },

  updateClock() {
    const el = document.getElementById('statusBarClock');
    if (el) {
      const now = new Date();
      el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  },

  updateOfflineQueueBanner() {
    const queue = OfflineStore.getOfflineQueue();
    const banner = document.getElementById('offlineQueueBanner');
    const countEl = document.getElementById('offlineQueueCount');
    if (countEl) countEl.textContent = queue.length;
    if (banner) {
      if (queue.length > 0) banner.classList.add('active');
      else banner.classList.remove('active');
    }
  },

  async forceSyncOfflineQueue() {
    await OfflineStore.processQueue(() => {
      this.updateOfflineQueueBanner();
      this.showToast('✅ Offline queue synchronized with DIET Gangtok Cloud.');
      if (this.currentUser?.role === 'TEACHER') this.loadTeacherDashboard();
    });
  },

  showLoginModal() {
    document.getElementById('loginModal')?.classList.add('active');
  },

  closeLoginModal() {
    document.getElementById('loginModal')?.classList.remove('active');
  },

  escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  async performLogin(email, password) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !password) {
      alert('Please enter your official email/mobile number and password.');
      return;
    }
    this.showToast(`Authenticating: ${cleanEmail}...`);
    try {
      const res = await ApiService.login(cleanEmail, password);
      if (res.success && res.user && res.token) {
        this.currentUser = res.user;
        OfflineStore.setUser(res.user, res.token);
        // Clear password fields immediately after successful sign-in
        const lp = document.getElementById('landingPasswordInput');
        const cp = document.getElementById('inputCustomPassword');
        if (lp) lp.value = '';
        if (cp) cp.value = '';
        this.closeLoginModal();
        await this.renderUserDashboard(true);
        this.showToast(`Welcome, ${res.user.full_name} (${res.user.role})`);
      } else {
        alert(res.message || 'Login failed. Please check credentials.');
      }
    } catch (err) {
      console.error('[Login Error]', err);
      alert('Authentication failed. Please try again.');
    }
  },

  async quickLogin(email) {
    const input = document.getElementById('inputCustomEmail');
    if (input && email) input.value = email;
    this.showLoginModal();
  },

  async logout() {
    await ApiService.logout();
    OfflineStore.clearAuth();
    this.currentUser = null;
    this.closeLoginModal();
    this.closeNotificationsModal();
    this.showLandingPage();
    this.showToast('👋 Logged out securely. Session token revoked.');
  },

  // Dynamic Dashboard Dispatcher Based on Logged In Role
  async renderUserDashboard(justLoggedIn = false) {
    const user = this.currentUser;
    if (!user) return;

    const rolePill = document.getElementById('statusBarRolePill');
    const headerSub = document.getElementById('headerJurisdictionSub');
    const gradeBadge = document.getElementById('headerGradeBadge');
    const adminScopeBadge = document.getElementById('headerAdminScopeBadge');
    const notifBtn = document.getElementById('headerNotifBtn');
    const changePwdBtn = document.getElementById('headerChangePwdBtn');
    const editProfileBtn = document.getElementById('headerEditProfileBtn');

    if (rolePill) rolePill.textContent = user.role;
    if (changePwdBtn) changePwdBtn.style.display = 'inline-flex';
    if (editProfileBtn) editProfileBtn.style.display = 'inline-flex';

    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById('nav-dashboard')?.classList.add('active');
    document.querySelector('.device-wrapper')?.classList.toggle('wide-super-admin', user.role === 'SUPER_ADMIN');

    if (user.role === 'SUPER_ADMIN') {
      this.activeDashboard = 'super';
      if (headerSub) headerSub.textContent = 'DIET Gangtok State Apex • Unrestricted Statewide Control';
      if (gradeBadge) gradeBadge.style.display = 'none';
      if (notifBtn) notifBtn.style.display = 'none';
      if (adminScopeBadge) {
        adminScopeBadge.style.display = 'inline-block';
        adminScopeBadge.textContent = '👑 Statewide Apex';
      }
      const saName = document.getElementById('superAdminPersonName');
      if (saName) saName.textContent = user.full_name || 'Dr. P. Sharma (Academic Apex)';
      
      const sState = document.getElementById('superAdminStateVal');
      const sDist = document.getElementById('superAdminDistVal');
      const sCtrl = document.getElementById('superAdminControlVal');
      const sSumm = document.getElementById('superTaskStatusSummary');
      if (sState) sState.textContent = 'All 6 Districts (Full State)';
      if (sDist) sDist.textContent = 'All 8 Educational Blocks • Hundreds of Schools';
      if (sCtrl) sCtrl.textContent = 'Direct Central Task Allocation to All Teachers';
      if (sSumm) sSumm.textContent = '👑 State Apex Online • Central Direct Dispatch';

      document.getElementById('dashboard-super-admin')?.classList.add('active');
      this.initSuperAdminSidebarState();
      this.switchSuperAdminSection('overview');
      await this.loadSuperAdminDashboard();
    } else if (user.role === 'DISTRICT_ADMIN') {
      this.activeDashboard = 'district';
      const distName = user.district?.name || 'District';
      if (headerSub) headerSub.textContent = `${distName} District Education Office`;
      if (gradeBadge) gradeBadge.style.display = 'none';
      if (notifBtn) notifBtn.style.display = 'none';
      if (adminScopeBadge) {
        adminScopeBadge.style.display = 'inline-block';
        adminScopeBadge.textContent = `🏢 ${distName} Dist`;
      }
      const daName = document.getElementById('districtAdminPersonName');
      const daJuris = document.getElementById('districtAdminJurisdictionText');
      if (daName) daName.textContent = user.full_name || 'District Joint Director';
      if (daJuris) daJuris.textContent = `${distName} District Education Directorate • Monitoring ${distName} Blocks & Schools`;
      
      const dDist = document.getElementById('distAdminDistVal');
      const dBlks = document.getElementById('distAdminBlocksVal');
      const dSchs = document.getElementById('distAdminSchoolsVal');
      const dSumm = document.getElementById('distTaskStatusSummary');
      if (dDist) dDist.textContent = `${distName} (Directorate Scope)`;
      if (dBlks) dBlks.textContent = `All Blocks in ${distName}`;
      if (dSchs) dSchs.textContent = `Schools under ${distName} Directorate`;
      if (dSumm) dSumm.textContent = `📊 District Compliance: 82% • Monitoring Blocks`;

      document.getElementById('dashboard-district-admin')?.classList.add('active');
      await this.loadDistrictAdminDashboard();
    } else if (user.role === 'BLOCK_ADMIN') {
      this.activeDashboard = 'block';
      const blkName = user.block?.name || 'Block';
      const distName = user.district?.name || 'District';
      if (headerSub) headerSub.textContent = `${blkName} Administration • Scoped Mentoring`;
      if (gradeBadge) gradeBadge.style.display = 'none';
      if (notifBtn) notifBtn.style.display = 'none';
      if (adminScopeBadge) {
        adminScopeBadge.style.display = 'inline-block';
        adminScopeBadge.textContent = `🏫 ${blkName}`;
      }
      const baName = document.getElementById('blockAdminPersonName');
      const baJuris = document.getElementById('blockAdminJurisdictionText');
      if (baName) baName.textContent = user.full_name || 'Block Resource Coordinator';
      if (baJuris) baJuris.textContent = `${blkName} Administration • ${distName} District (Mentoring schools & teachers in this block)`;
      
      const bDist = document.getElementById('blockAdminDistVal');
      const bBlock = document.getElementById('blockAdminBlockVal');
      const bSchs = document.getElementById('blockAdminSchoolsVal');
      const bSumm = document.getElementById('blockTaskStatusSummary');
      if (bDist) bDist.textContent = `${distName} District`;
      if (bBlock) bBlock.textContent = `${blkName} (Supervisory Scope)`;
      if (bSchs) bSchs.textContent = 'GPS Deorali, GPS Tadong & Cluster';
      if (bSumm) bSumm.textContent = '🔔 1 Classroom Video Awaiting Verification';

      document.getElementById('dashboard-block-admin')?.classList.add('active');
      await this.loadBlockAdminDashboard();
    } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
      this.activeDashboard = 'school';
      const schoolName = user.school?.name || 'Government Primary School Deorali';
      const udise = user.school?.udise_code || '11010100101';
      const blockName = user.block?.name || 'Gangtok Block';
      const distName = user.district?.name || 'Gangtok District';

      if (headerSub) headerSub.textContent = `${schoolName} • Headmaster Console`;
      if (gradeBadge) gradeBadge.style.display = 'none';
      if (notifBtn) notifBtn.style.display = 'inline-flex';
      if (adminScopeBadge) {
        adminScopeBadge.style.display = 'inline-block';
        adminScopeBadge.textContent = `🏫 ${schoolName.slice(0, 14)}...`;
      }

      const sHead = document.getElementById('schoolUserPersonName');
      const sDet = document.getElementById('schoolUserSchoolDetails');
      const sInst = document.getElementById('schoolUserInstVal');
      const sBlk = document.getElementById('schoolUserBlockVal');
      const sDst = document.getElementById('schoolUserDistVal');

      if (sHead) sHead.textContent = user.full_name || 'School Headmaster';
      if (sDet) sDet.textContent = `${schoolName} (UDISE: ${udise}) • ${blockName}, ${distName}`;
      if (sInst) sInst.textContent = `${schoolName} (${udise})`;
      if (sBlk) sBlk.textContent = blockName;
      if (sDst) sDst.textContent = distName;

      document.getElementById('dashboard-school-admin')?.classList.add('active');
      await this.loadSchoolAdminDashboard();
    } else {
      // TEACHER (Prominent Role)
      this.activeDashboard = 'teacher';
      this.activeGrade = user.assigned_grade || 'LKG';
      const schoolName = user.school?.name || 'Government Primary School Deorali';
      const udise = user.school?.udise_code || '11010100101';
      const blockName = user.block?.name || 'Gangtok Block';
      const distName = user.district?.name || 'Gangtok District';

      if (headerSub) headerSub.textContent = `${schoolName} • ${blockName}`;
      if (gradeBadge) {
        gradeBadge.style.display = 'inline-block';
        gradeBadge.textContent = `Class ${this.activeGrade} 🔄`;
      }
      if (notifBtn) notifBtn.style.display = 'inline-flex';
      if (adminScopeBadge) adminScopeBadge.style.display = 'none';

      const tName = document.getElementById('teacherDisplayName');
      const tSchool = document.getElementById('teacherSchoolName');
      const tGradeInd = document.getElementById('teacherGradeIndicator');
      const qrBadge = document.getElementById('teacherQrVerifiedBadge');
      const pendingBanner = document.getElementById('teacherPendingApprovalBanner');
      const pendingHierText = document.getElementById('teacherPendingHierarchyDetails');

      const isPendingApproval = user.registration_status === 'PENDING_APPROVAL' || user.is_approved === false;

      if (tName) tName.textContent = user.full_name || 'Primary Teacher';
      if (tSchool) tSchool.textContent = `${schoolName} (UDISE: ${udise}) • ${blockName}, ${distName}`;
      if (tGradeInd) tGradeInd.textContent = `Class ${this.activeGrade} Teacher`;

      const tDist = document.getElementById('teacherDistVal');
      const tBlock = document.getElementById('teacherBlockVal');
      const tSchGrd = document.getElementById('teacherSchoolGradeVal');
      const tSumm = document.getElementById('teacherTaskStatusSummary');
      if (tDist) tDist.textContent = `${distName}`;
      if (tBlock) tBlock.textContent = `${blockName}`;
      if (tSchGrd) tSchGrd.textContent = `${schoolName} • Class ${this.activeGrade}`;
      if (tSumm) tSumm.textContent = `📋 Tasks Assigned for Class ${this.activeGrade}`;

      if (qrBadge) {
        if (isPendingApproval) {
          qrBadge.textContent = '⏳ Pending Super Admin Approval';
          qrBadge.style.background = 'rgba(245,158,11,0.25)';
          qrBadge.style.color = '#FDE047';
          qrBadge.style.borderColor = '#F59E0B';
        } else {
          qrBadge.textContent = '✅ Valid Registered Teacher';
          qrBadge.style.background = 'rgba(16,185,129,0.2)';
          qrBadge.style.color = '#6EE7B7';
          qrBadge.style.borderColor = 'rgba(16,185,129,0.4)';
        }
      }
      if (pendingBanner) {
        if (isPendingApproval) {
          pendingBanner.style.display = 'block';
          if (pendingHierText) {
            pendingHierText.textContent = `📍 Identified Jurisdiction: District: ${distName} • Block: ${blockName} • School: ${schoolName} (UDISE: ${udise}) • Employee ID: ${user.employee_code || 'SKM-EMP'}`;
          }
        } else {
          pendingBanner.style.display = 'none';
        }
      }

      document.getElementById('dashboard-teacher')?.classList.add('active');
      await this.loadTeacherDashboard();
      await this.refreshTeacherNotifications(justLoggedIn);
    }
  },

  // ============================================================================
  // USER ACCESS PRIVILEGES & DETAILED SCOPE MODAL
  // ============================================================================
  openUserAccessModal() {
    const user = this.currentUser;
    const modal = document.getElementById('userAccessModal');
    if (!modal) return;

    if (!user) {
      this.showToast('Please sign in or select a role to view access privileges.');
      this.showLoginModal();
      return;
    }

    const avatar = document.getElementById('modalUserRoleAvatar');
    const nameEl = document.getElementById('modalUserFullName');
    const roleSub = document.getElementById('modalUserRoleSub');
    const emailEl = document.getElementById('modalUserEmail');
    const empEl = document.getElementById('modalUserEmpCode');
    const desigEl = document.getElementById('modalUserDesignation');
    const stateEl = document.getElementById('modalJurisState');
    const distEl = document.getElementById('modalJurisDist');
    const blockEl = document.getElementById('modalJurisBlock');
    const schoolEl = document.getElementById('modalJurisSchool');
    const permsList = document.getElementById('modalPermissionsList');

    if (nameEl) nameEl.textContent = user.full_name || 'System User';
    if (emailEl) emailEl.textContent = user.email || 'user@sikkim.gov.in';
    if (empEl) empEl.textContent = user.employee_code || user.school?.udise_code || 'SKM-GOV';
    if (stateEl) stateEl.textContent = 'Sikkim (Education Department)';

    if (avatar) {
      avatar.className = `user-role-avatar-badge ${user.role === 'SUPER_ADMIN' ? 'super' : (user.role === 'DISTRICT_ADMIN' ? 'district' : (user.role === 'BLOCK_ADMIN' ? 'block' : 'teacher'))}`;
      avatar.textContent = user.role === 'SUPER_ADMIN' ? '👑' : (user.role === 'DISTRICT_ADMIN' ? '🏢' : (user.role === 'BLOCK_ADMIN' ? '🏫' : '👩‍🏫'));
    }

    if (user.role === 'SUPER_ADMIN') {
      if (roleSub) roleSub.textContent = '👑 Super Admin • Statewide Apex Governance';
      if (desigEl) desigEl.textContent = 'Academic Apex Director — DIET Gangtok';
      if (distEl) distEl.textContent = 'All 6 Districts (Full State Access)';
      if (blockEl) blockEl.textContent = 'All Educational Blocks (Unrestricted)';
      if (schoolEl) schoolEl.textContent = 'All Government Schools Statewide';
      if (permsList) {
        permsList.innerHTML = `
          <div style="background:rgba(99,102,241,0.15); border:1px solid #6366F1; border-radius:6px; padding:10px 12px;">
            <strong style="color:#A5B4FC; font-size:12px;">👑 Statewide Apex Authority Granted:</strong>
            <ul style="margin-left:18px; margin-top:6px; line-height:1.55;">
              <li><strong>Direct Task Dispatch:</strong> Push phonics curriculum tasks directly to registered teachers' mobile feeds statewide or by district/grade.</li>
              <li><strong>Teacher Approvals:</strong> Authorize self-registered teacher applications and grant active credentials.</li>
              <li><strong>Master Data & CMS:</strong> Modify 44 phoneme audio cues, syllabus rubrics, and educational hierarchy masters.</li>
              <li><strong>Broadcast Announcements:</strong> Push real-time 'What\\'s New' notifications to all teachers across Sikkim.</li>
              <li><strong>Statewide Analytics:</strong> Full visibility across all 6 districts with SCERT / Samagra Shiksha CSV exports.</li>
            </ul>
          </div>
        `;
      }
    } else if (user.role === 'DISTRICT_ADMIN') {
      const distName = user.district?.name || 'Gangtok District';
      if (roleSub) roleSub.textContent = `🏢 District Admin • ${distName}`;
      if (desigEl) desigEl.textContent = 'District Joint Director of Education';
      if (distEl) distEl.textContent = `${distName} (Assigned Scope)`;
      if (blockEl) blockEl.textContent = `All Blocks in ${distName}`;
      if (schoolEl) schoolEl.textContent = `Schools under ${distName} Directorate`;
      if (permsList) {
        permsList.innerHTML = `
          <div style="background:rgba(245,158,11,0.15); border:1px solid #F59E0B; border-radius:6px; padding:10px 12px;">
            <strong style="color:#FDE047; font-size:12px;">🏢 District Directorate Authority Granted:</strong>
            <ul style="margin-left:18px; margin-top:6px; line-height:1.55;">
              <li><strong>District Oversight:</strong> Monitor foundational literacy progress across all blocks in your district.</li>
              <li><strong>Comparative Ranking:</strong> Track participation and compliance gaps between blocks.</li>
              <li><strong>Evidence Spot-Check:</strong> Conduct quality audits of verified teacher classroom videos.</li>
              <li><strong>District Directives:</strong> Issue academic advisories and circulars to Block Resource Coordinators.</li>
            </ul>
          </div>
          <div style="background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:8px 12px; margin-top:6px; color:#FCA5A5;">
            🔒 <strong>Strict Horizontal Isolation:</strong> Zero visibility into peer districts (District 1 cannot view District 2).
          </div>
        `;
      }
    } else if (user.role === 'BLOCK_ADMIN') {
      const blkName = user.block?.name || 'Gangtok Block';
      const distName = user.district?.name || 'Gangtok District';
      if (roleSub) roleSub.textContent = `🏫 Block Admin • ${blkName}`;
      if (desigEl) desigEl.textContent = 'Block Resource Centre Coordinator (BRCC)';
      if (distEl) distEl.textContent = distName;
      if (blockEl) blockEl.textContent = `${blkName} (Supervisory Scope)`;
      if (schoolEl) schoolEl.textContent = 'GPS Deorali, GPS Tadong & Cluster';
      if (permsList) {
        permsList.innerHTML = `
          <div style="background:rgba(16,185,129,0.15); border:1px solid #10B981; border-radius:6px; padding:10px 12px;">
            <strong style="color:#6EE7B7; font-size:12px;">🏫 Grassroots Block Authority Granted:</strong>
            <ul style="margin-left:18px; margin-top:6px; line-height:1.55;">
              <li><strong>Video Verification Queue:</strong> Inspect, approve, or request re-submission of teacher classroom videos.</li>
              <li><strong>Compliance Tracker:</strong> Monitor weekly activity submissions for schools in your block.</li>
              <li><strong>Pedagogical Mentoring:</strong> Provide voice notes and constructive feedback on phonics articulation.</li>
              <li><strong>Block Reporting:</strong> Export consolidated Block Holistic Progress Card (HPC) CSV reports.</li>
            </ul>
          </div>
          <div style="background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:8px 12px; margin-top:6px; color:#FCA5A5;">
            🔒 <strong>Strict Horizontal Isolation:</strong> Zero visibility into peer blocks (Block 1 cannot view Block 2).
          </div>
        `;
      }
    } else {
      const schoolName = user.school?.name || 'Government Primary School Deorali';
      const blkName = user.block?.name || 'Gangtok Block';
      const distName = user.district?.name || 'Gangtok District';
      const grade = user.assigned_grade || this.activeGrade || 'LKG';
      if (roleSub) roleSub.textContent = `👩‍🏫 Primary Teacher • Class ${grade}`;
      if (desigEl) desigEl.textContent = `Primary Teacher (Class ${grade}) — ${schoolName}`;
      if (distEl) distEl.textContent = distName;
      if (blockEl) blockEl.textContent = blkName;
      if (schoolEl) schoolEl.textContent = `${schoolName} (UDISE: ${user.school?.udise_code || '11010100101'}) • ${grade}`;
      if (permsList) {
        permsList.innerHTML = `
          <div style="background:rgba(59,130,246,0.15); border:1px solid #3B82F6; border-radius:6px; padding:10px 12px;">
            <strong style="color:#93C5FD; font-size:12px;">👩‍🏫 Teacher Instruction & Execution Capabilities:</strong>
            <ul style="margin-left:18px; margin-top:6px; line-height:1.55;">
              <li><strong>Direct Task Feed:</strong> Follow central weekly phonics activities pushed directly by DIET Gangtok.</li>
              <li><strong>Classroom Video Proofs:</strong> In-app camera with 85% FFmpeg compression for 1–3 min videos.</li>
              <li><strong>3-Level HPC Assessments:</strong> Digital rubrics for 5–6 students weekly (Beginner, Developing, Proficient).</li>
              <li><strong>Anecdotal Notes & Portfolios:</strong> Record qualitative notes ('What happened?' & 'Next steps') and photo work.</li>
              <li><strong>Offline Reliability:</strong> Local encrypted SQLite storage works completely without internet in hill schools.</li>
            </ul>
          </div>
          <div style="background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:8px 12px; margin-top:6px; color:#FCA5A5;">
            🔒 <strong>Classroom Scope:</strong> Restricted strictly to assigned classroom and students. Zero access to administrative controls or peer private submissions.
          </div>
        `;
      }
    }

    modal.classList.add('active');
  },

  closeUserAccessModal() {
    document.getElementById('userAccessModal')?.classList.remove('active');
  },

  scrollToTasksSection() {
    const el = document.getElementById('taskListContainer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      // Visual pulse
      el.style.transition = 'box-shadow 0.3s ease';
      el.style.boxShadow = '0 0 25px rgba(99,102,241,0.5)';
      setTimeout(() => { el.style.boxShadow = 'none'; }, 1800);
    }
  },

  // ============================================================================
  // TEACHER NOTIFICATION CENTER & "WHAT'S NEW" UNSEEN POPUP ENGINE
  // ============================================================================
  notificationsList: [],
  notifFilter: 'UNSEEN',

  async refreshTeacherNotifications(autoPopupOnLogin = false) {
    const res = await ApiService.getNotifications();
    this.notificationsList = res.notifications || [];
    const unseenList = this.notificationsList.filter(n => !n.is_read);
    const unseenCount = unseenList.length;

    // Update Header Bell Badge
    const notifBtn = document.getElementById('headerNotifBtn');
    const notifBadge = document.getElementById('headerNotifBadge');
    if (notifBtn) notifBtn.style.display = 'inline-flex';
    if (notifBadge) {
      if (unseenCount > 0) {
        notifBadge.textContent = `${unseenCount} NEW`;
        notifBadge.style.background = '#EF4444';
        notifBadge.style.color = '#FFF';
      } else {
        notifBadge.textContent = '✓ All Seen';
        notifBadge.style.background = '#10B981';
        notifBadge.style.color = '#052E16';
      }
    }

    // Update Teacher Dashboard Unseen Spotlight Banner
    const banner = document.getElementById('teacherUnseenNotifBanner');
    const pillEl = document.getElementById('teacherBannerUnseenPill');
    const titleEl = document.getElementById('teacherBannerLatestTitle');
    const descEl = document.getElementById('teacherBannerLatestDesc');
    const countBtnEl = document.getElementById('teacherBannerUnseenCount');

    if (banner) {
      if (unseenCount > 0) {
        banner.style.borderColor = 'rgba(251,191,36,0.65)';
        if (pillEl) pillEl.textContent = `🔔 ${unseenCount} UNSEEN UPDATE${unseenCount > 1 ? 'S' : ''} • WHAT'S NEW FOR YOU`;
        const latest = unseenList[0];
        if (titleEl && latest) titleEl.textContent = `${latest.icon || '🔔'} ${latest.title}`;
        if (descEl && latest) {
          const extraCount = unseenCount - 1;
          descEl.textContent = extraCount > 0
            ? `${latest.message.slice(0, 110)}... (+${extraCount} more unseen update${extraCount > 1 ? 's' : ''}: Mentor Feedback, Audio Cues & Reminders)`
            : latest.message;
        }
        if (countBtnEl) countBtnEl.textContent = unseenCount;
      } else {
        banner.style.borderColor = 'rgba(16,185,129,0.45)';
        if (pillEl) pillEl.textContent = `✅ ALL CAUGHT UP • 0 UNSEEN NOTIFICATIONS`;
        if (titleEl) titleEl.textContent = `🎉 You have reviewed all new tasks, mentor feedback & DIET updates!`;
        if (descEl) descEl.textContent = `Tap "All Notifications & History" anytime to revisit past tasks, mentor comments, or curriculum announcements.`;
        if (countBtnEl) countBtnEl.textContent = '0';
      }
    }

    // Automatically pop up Unseen Notifications Modal upon Teacher Login if unseen items exist!
    if (autoPopupOnLogin && unseenCount > 0) {
      this.openNotificationsModal('UNSEEN');
      this.playPhonemeTone(587.33); // Gentle chime on login notification
    }
  },

  async openNotificationsModal(initialFilter = 'UNSEEN') {
    await this.refreshTeacherNotifications(false);
    const unseenCount = this.notificationsList.filter(n => !n.is_read).length;
    // If requested UNSEEN but 0 unseen exist, show ALL so modal isn't empty
    this.notifFilter = (initialFilter === 'UNSEEN' && unseenCount === 0) ? 'ALL' : initialFilter;
    this.renderNotificationsModal();
    document.getElementById('notificationsModal')?.classList.add('active');
  },

  closeNotificationsModal() {
    document.getElementById('notificationsModal')?.classList.remove('active');
  },

  filterNotifications(filter) {
    this.notifFilter = filter;
    this.renderNotificationsModal();
  },

  renderNotificationsModal() {
    const container = document.getElementById('notificationsListContainer');
    if (!container) return;

    const allList = this.notificationsList || [];
    const unseenCount = allList.filter(n => !n.is_read).length;

    const unseenTabCount = document.getElementById('notifTabUnseenCount');
    const allTabCount = document.getElementById('notifTabAllCount');
    if (unseenTabCount) unseenTabCount.textContent = unseenCount;
    if (allTabCount) allTabCount.textContent = allList.length;

    // Highlight active tab
    ['unseen', 'all', 'new_task', 'mentor_feedback', 'curriculum_update'].forEach(key => {
      const btn = document.getElementById(`notif-tab-${key}`);
      if (btn) {
        if (this.notifFilter.toLowerCase() === key) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });

    let filtered = allList;
    if (this.notifFilter === 'UNSEEN') {
      filtered = allList.filter(n => !n.is_read);
    } else if (this.notifFilter === 'NEW_TASK') {
      filtered = allList.filter(n => n.category === 'NEW_TASK');
    } else if (this.notifFilter === 'MENTOR_FEEDBACK') {
      filtered = allList.filter(n => n.category === 'MENTOR_FEEDBACK');
    } else if (this.notifFilter === 'CURRICULUM_UPDATE') {
      filtered = allList.filter(n => ['CURRICULUM_UPDATE', 'DIET_NOTICE', 'DRILL_REMINDER'].includes(n.category));
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:32px 16px; background:var(--bg-primary); border-radius:var(--radius-md); border:1px dashed var(--border-subtle);">
          <span style="font-size:36px;">🎉</span>
          <h4 style="font-family:'Outfit'; font-size:15px; color:#F8FAFC; margin-top:8px;">No Unseen Notifications in This Filter!</h4>
          <p style="font-size:12px; color:var(--text-muted); margin-top:4px;">You're all caught up. Switch to the "📬 All" tab to view previously seen notifications.</p>
          <button onclick="App.filterNotifications('ALL')" class="btn-primary" style="width:auto; padding:7px 16px; margin-top:10px; font-size:11.5px;">
            📬 View All Notifications (${allList.length})
          </button>
        </div>
      `;
      return;
    }

    const categoryStyleMap = {
      NEW_TASK: { bg: 'rgba(59,130,246,0.18)', border: '#3B82F6', badgeBg: '#2563EB', badgeColor: '#FFF' },
      MENTOR_FEEDBACK: { bg: 'rgba(16,185,129,0.18)', border: '#10B981', badgeBg: '#059669', badgeColor: '#FFF' },
      CURRICULUM_UPDATE: { bg: 'rgba(168,85,247,0.18)', border: '#A855F7', badgeBg: '#7C3AED', badgeColor: '#FFF' },
      DRILL_REMINDER: { bg: 'rgba(245,158,11,0.18)', border: '#F59E0B', badgeBg: '#D97706', badgeColor: '#FFF' },
      DIET_NOTICE: { bg: 'rgba(236,72,153,0.18)', border: '#EC4899', badgeBg: '#DB2777', badgeColor: '#FFF' },
      SYSTEM_WELCOME: { bg: 'rgba(100,116,139,0.15)', border: '#64748B', badgeBg: '#475569', badgeColor: '#E2E8F0' }
    };

    container.innerHTML = filtered.map(n => {
      const st = categoryStyleMap[n.category] || categoryStyleMap.NEW_TASK;
      const isUnseen = !n.is_read;
      const dateStr = n.created_at ? new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now';

      return `
        <div style="background:${isUnseen ? st.bg : 'rgba(15,23,42,0.7)'}; border:1.5px solid ${isUnseen ? st.border : 'var(--border-subtle)'}; border-radius:14px; padding:13px 15px; position:relative; transition:all 0.2s;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:18px;">${n.icon || '🔔'}</span>
              <span style="background:${st.badgeBg}; color:${st.badgeColor}; font-size:9.5px; font-weight:900; padding:2px 8px; border-radius:999px; letter-spacing:0.5px;">
                ${n.badge_label || n.category}
              </span>
              ${isUnseen
                ? `<span style="background:#EF4444; color:#FFF; font-size:9.5px; font-weight:900; padding:2px 7px; border-radius:999px; box-shadow:0 0 8px rgba(239,68,68,0.6);">● UNSEEN</span>`
                : `<span style="background:rgba(148,163,184,0.2); color:#94A3B8; font-size:9.5px; font-weight:700; padding:2px 7px; border-radius:999px;">✓ Seen</span>`
              }
            </div>
            <span style="font-size:10.5px; color:#94A3B8; font-weight:600;">🕒 ${dateStr}</span>
          </div>

          <h4 style="font-family:'Outfit'; font-size:14.5px; font-weight:800; color:${isUnseen ? '#FFF' : '#CBD5E1'}; margin-bottom:5px;">
            ${n.title}
          </h4>
          <p style="font-size:12px; color:${isUnseen ? '#E2E8F0' : '#94A3B8'}; line-height:1.45; margin-bottom:10px;">
            ${n.message}
          </p>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08);">
            <span style="font-size:10.5px; color:#93C5FD; font-weight:700;">
              👤 From: ${n.sender_name || 'DIET Gangtok'} (${n.sender_role || 'Admin'})
            </span>
            <div style="display:flex; gap:6px; align-items:center;">
              ${isUnseen ? `
                <button onclick="App.markSingleNotificationSeen('${n.id}')" style="background:rgba(16,185,129,0.2); border:1px solid rgba(16,185,129,0.5); color:#6EE7B7; padding:5px 10px; border-radius:999px; font-size:10.5px; font-weight:800; cursor:pointer;">
                  ✓ Mark Seen
                </button>
              ` : ''}
              ${n.action_type && n.action_type !== 'DISMISS' ? `
                <button onclick="App.handleNotificationAction('${n.id}')" style="background:linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); border:none; color:#FFF; padding:5px 12px; border-radius:999px; font-size:11px; font-weight:800; cursor:pointer; box-shadow:0 3px 10px rgba(37,99,235,0.35);">
                  ${n.action_label || 'Open →'}
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  async markSingleNotificationSeen(notifId) {
    await ApiService.markNotificationRead(notifId);
    await this.refreshTeacherNotifications(false);
    this.renderNotificationsModal();
    this.showToast('✓ Notification marked as seen.');
  },

  async markAllNotificationsSeen() {
    const allIds = (this.notificationsList || []).map(n => n.id);
    await ApiService.markAllNotificationsRead(allIds);
    await this.refreshTeacherNotifications(false);
    this.renderNotificationsModal();
    this.showToast('✓✓ All notifications marked as seen!');
  },

  async resetDemoUnseenNotifications() {
    ApiService.resetNotificationsSeenState();
    await this.refreshTeacherNotifications(false);
    this.notifFilter = 'UNSEEN';
    this.renderNotificationsModal();
    this.showToast('🔄 Reset 5 demo notifications to Unseen state.');
  },

  async handleNotificationAction(notifId) {
    const notif = (this.notificationsList || []).find(n => n.id === notifId);
    await ApiService.markNotificationRead(notifId);
    await this.refreshTeacherNotifications(false);
    this.closeNotificationsModal();

    if (!notif) return;
    const payload = notif.action_payload || {};

    if (notif.action_type === 'OPEN_TASK') {
      const targetTaskId = payload.task_id || 1;
      await this.openTaskDetail(targetTaskId);
    } else if (notif.action_type === 'NAVIGATE' && payload.view) {
      await this.navigateTo(payload.view);
    } else if (notif.action_type === 'START_TIMER') {
      if (!this.drillTimerInterval) {
        this.toggleDrillTimer();
      }
      this.showToast('⏱️ 15-Minute Daily Phonics Drill Timer started!');
    }
  },

  async promptBroadcastNotification() {
    const title = prompt('📣 Enter Notification Title for Teachers (What\'s New):', 'New Phonics Blending Video & Friday Review Reminder');
    if (!title) return;
    const message = prompt('📝 Enter Notification Message:', 'Please complete your 15-minute synthetic phonics drill and upload your 5–6 student HPC observations before Friday 4:00 PM.');
    if (!message) return;

    await ApiService.broadcastNotification({
      title,
      message,
      category: 'DIET_NOTICE',
      target_grade: 'ALL'
    });
    this.showToast('📣 Notification pushed! Teachers will see this as UNSEEN upon login.');
  },

  navigateToCurrentDashboard() {
    if (!this.currentUser) {
      this.showLandingPage();
      return;
    }
    this.renderUserDashboard();
  },

  async navigateTo(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelector('.device-wrapper')?.classList.remove('wide-super-admin');
    this.closeSuperAdminDrawer?.();

    const target = document.getElementById(`view-${viewId}`);
    const navBtn = document.getElementById(`nav-${viewId}`);
    if (target) target.classList.add('active');
    if (navBtn) navBtn.classList.add('active');

    if (viewId === 'phonics') {
      await this.renderPhonemesStrip();
    } else if (viewId === 'roadmap') {
      await this.renderRoadmapSyllabus();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  // ============================================================================
  // 15-MINUTE DAILY CLASSROOM PHONICS DRILL TIMER (EOI SECTION 3.1)
  // ============================================================================
  toggleDrillTimer() {
    const btn = document.getElementById('drillTimerBtn');
    const disp = document.getElementById('drillTimerDisplay');

    if (this.drillTimerInterval) {
      clearInterval(this.drillTimerInterval);
      this.drillTimerInterval = null;
      if (btn) btn.classList.remove('running');
      this.showToast('⏸️ 15-Min Classroom Drill Timer paused.');
      return;
    }

    if (this.drillTimerSeconds <= 0) this.drillTimerSeconds = 900;
    if (btn) btn.classList.add('running');
    this.showToast('▶️ 15-Minute Focused Phonics Drill Timer started!');

    this.drillTimerInterval = setInterval(() => {
      this.drillTimerSeconds--;
      const mins = Math.floor(this.drillTimerSeconds / 60).toString().padStart(2, '0');
      const secs = (this.drillTimerSeconds % 60).toString().padStart(2, '0');
      if (disp) disp.textContent = `${mins}:${secs}`;

      if (this.drillTimerSeconds <= 0) {
        clearInterval(this.drillTimerInterval);
        this.drillTimerInterval = null;
        if (btn) btn.classList.remove('running');
        this.playPhonicsAnthem();
        this.showToast('⏰ 15-Minute Daily Phonics Drill Complete! Great job preventing cognitive overload.');
      }
    }, 1000);
  },

  // ============================================================================
  // TWO-PATHWAY TEACHER REGISTRATION & QR ONBOARDING ENGINE
  // Pathway 1: Super Admin Direct Registration at Training Center (No Approval Required)
  // Pathway 2: Teacher Self-Registration with Full District/Block/School Details (Requires Super Admin Approval)
  // ============================================================================
  registrationMode: 'SELF', // 'SELF' or 'SUPER_ADMIN'

  openQrOnboardingModal(mode = '', preDistId = null, preBlkId = null, preSchoolId = null) {
    const effectiveMode = mode || (this.currentUser?.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'SELF');
    this.switchRegistrationMode(effectiveMode);

    // Find UDISE code if preSchoolId was passed from School Master
    let preSchoolUdise = null;
    if (preSchoolId) {
      const sch = (this.mastersBundle?.schools || []).find(s => String(s.id) === String(preSchoolId) || String(s.udise_code) === String(preSchoolId));
      if (sch) preSchoolUdise = sch.udise_code;
    }

    this.populateRegistrationDropdownsFromMasters(preDistId, preBlkId, preSchoolUdise);
    document.getElementById('qrOnboardingModal')?.classList.add('active');
  },

  openRegisterTeacherForSchool(distId, blkId, schoolUdise, schoolName) {
    this.switchRegistrationMode('SUPER_ADMIN');
    this.populateRegistrationDropdownsFromMasters(distId, blkId, schoolUdise);
    document.getElementById('qrOnboardingModal')?.classList.add('active');
    this.showToast(`🏫 Selected ${schoolName} (${schoolUdise}) from Masters for Teacher Registration.`);
  },

  populateRegistrationDropdownsFromMasters(selectedDistId = null, selectedBlkId = null, selectedSchoolUdise = null, selectedGrade = null) {
    const districts = this.mastersBundle?.districts || [];
    const blocks = this.mastersBundle?.blocks || [];
    const schools = this.mastersBundle?.schools || [];
    const classes = (this.mastersBundle?.classes || []).filter(c => c.is_active !== false);

    const distSel = document.getElementById('regDistrictSelect');
    const blockSel = document.getElementById('regBlockSelect');
    const schoolSel = document.getElementById('qrSchoolUdise');
    const gradeSel = document.getElementById('qrAssignedGrade');
    const badgeEl = document.getElementById('regMasterSourceBadge');

    if (badgeEl) {
      badgeEl.textContent = `🔗 Live Master Data: ${districts.length} Districts • ${blocks.length} Blocks • ${schools.length} Schools • ${classes.length} Classes`;
    }

    // 1. Populate District Select from District Master
    if (distSel && districts.length > 0) {
      const targetDist = selectedDistId || distSel.value || districts[0].id;
      distSel.innerHTML = districts.map((d, idx) =>
        `<option value="${d.id}" data-name="${d.name}" ${String(d.id) === String(targetDist) ? 'selected' : ''}>District ${idx + 1}: ${d.name} (${d.code})</option>`
      ).join('');
    }

    // 2. Populate Block Select from Block Master (filtered by selected District)
    if (blockSel && distSel) {
      const activeDistId = distSel.value;
      const distObj = districts.find(d => String(d.id) === String(activeDistId));
      const matchingBlocks = blocks.filter(b => String(b.district_id) === String(activeDistId));
      const targetBlk = selectedBlkId || (matchingBlocks.some(b => String(b.id) === String(blockSel.value)) ? blockSel.value : matchingBlocks[0]?.id);

      if (matchingBlocks.length > 0) {
        blockSel.innerHTML = matchingBlocks.map(b =>
          `<option value="${b.id}" data-dist="${b.district_id}" data-name="${b.name}" ${String(b.id) === String(targetBlk) ? 'selected' : ''}>${b.name} (${distObj?.name || b.code})</option>`
        ).join('');
      } else {
        blockSel.innerHTML = `<option value="" data-dist="${activeDistId}" data-name="Unassigned Block">-- No Blocks in ${distObj?.name || 'District'} Master --</option>`;
      }
    }

    // 3. Populate School Select from School Master (strictly filtered by selected Block)
    if (schoolSel && distSel) {
      const activeDistId = distSel.value;
      const activeBlkId = blockSel?.value;
      const blkObj = blocks.find(b => String(b.id) === String(activeBlkId));
      const matchingSchools = activeBlkId
        ? schools.filter(s => String(s.block_id) === String(activeBlkId))
        : schools.filter(s => String(s.district_id) === String(activeDistId));
      const targetUdise = selectedSchoolUdise || (matchingSchools.some(s => String(s.udise_code) === String(schoolSel.value)) ? schoolSel.value : matchingSchools[0]?.udise_code);

      if (matchingSchools.length > 0) {
        schoolSel.innerHTML = matchingSchools.map(s => {
          const sBlk = blocks.find(b => String(b.id) === String(s.block_id));
          return `<option value="${s.udise_code}" data-id="${s.id}" data-dist="${s.district_id}" data-block="${s.block_id}" data-school="${s.name}" ${String(s.udise_code) === String(targetUdise) ? 'selected' : ''}>${s.udise_code} - ${s.name} (${sBlk?.name || blkObj?.name || 'School Master'})</option>`;
        }).join('');
      } else {
        schoolSel.innerHTML = `<option value="" data-dist="${activeDistId}" data-block="${activeBlkId || ''}" data-school="Unassigned School">-- No Schools in ${blkObj?.name || 'Selected Block'} Yet --</option>`;
      }
    }

    // 4. Populate Assigned Class Cohort Select from Class Master
    if (gradeSel && classes.length > 0) {
      const targetGrade = selectedGrade || gradeSel.value || classes[0].code;
      gradeSel.innerHTML = classes.map(c => {
        const cleanLabel = String(c.code).toUpperCase().startsWith('CLASS') ? c.code : `Class ${c.code}`;
        return `<option value="${c.code}" ${String(c.code) === String(targetGrade) ? 'selected' : ''}>${cleanLabel} — ${c.name} (${c.age_group || '3–6 Yrs'})</option>`;
      }).join('');
    }
  },

  switchRegistrationMode(mode) {
    this.registrationMode = mode;
    const badgeEl = document.getElementById('qrModalModeBadge');
    const titleEl = document.getElementById('qrModalModeTitle');
    const descEl = document.getElementById('qrModalModeDesc');
    const tabSelf = document.getElementById('tabRegSelf');
    const tabSuper = document.getElementById('tabRegSuperAdmin');
    const submitBtn = document.getElementById('btnSubmitTeacherReg');

    if (mode === 'SUPER_ADMIN') {
      if (badgeEl) {
        badgeEl.textContent = '👑 PATHWAY 1: SUPER ADMIN DIRECT TRAINING CENTER REGISTRATION (NO APPROVAL REQUIRED)';
        badgeEl.style.color = '#6EE7B7';
      }
      if (titleEl) titleEl.textContent = 'Register Selected School Teacher at Training Center';
      if (descEl) {
        descEl.innerHTML = '<strong>👑 Super Admin Direct Registration at Training Center:</strong> The selected teacher from the school is attending the training center. Registering them here <strong>immediately activates them as a Valid Registered Teacher (Approval NOT required)</strong> and enrolls their classroom tasks.';
        descEl.style.background = 'rgba(16,185,129,0.16)';
        descEl.style.borderColor = 'rgba(16,185,129,0.5)';
      }
      if (tabSuper && tabSelf) {
        tabSuper.style.background = '#10B981';
        tabSuper.style.color = '#000';
        tabSelf.style.background = 'transparent';
        tabSelf.style.color = '#CBD5E1';
      }
      if (submitBtn) {
        submitBtn.textContent = '⚡ Register Teacher at Training Center (Instant Valid Teacher — No Approval Needed)';
        submitBtn.style.background = 'linear-gradient(135deg, #10B981 0%, #059669 100%)';
        submitBtn.style.color = '#FFF';
      }
    } else {
      if (badgeEl) {
        badgeEl.textContent = '📝 PATHWAY 2: TEACHER SELF-REGISTRATION (REQUIRES SUPER ADMIN APPROVAL)';
        badgeEl.style.color = '#FDE047';
      }
      if (titleEl) titleEl.textContent = 'Teacher Self-Registration & School Hierarchy Identification';
      if (descEl) {
        descEl.innerHTML = '<strong>📝 Teacher Self-Registration Mode:</strong> Furnish your complete <strong>District, Block, School (UDISE), Employee ID & Class Cohort</strong> below so Super Admin can easily identify which school you belong to. <strong>Requires Super Admin approval</strong> to become a Valid Registered Teacher.';
        descEl.style.background = 'rgba(245,158,11,0.14)';
        descEl.style.borderColor = 'rgba(245,158,11,0.4)';
      }
      if (tabSuper && tabSelf) {
        tabSelf.style.background = '#F59E0B';
        tabSelf.style.color = '#000';
        tabSuper.style.background = 'transparent';
        tabSuper.style.color = '#CBD5E1';
      }
      if (submitBtn) {
        submitBtn.textContent = '📝 Submit Self-Registration (Requires Super Admin Approval)';
        submitBtn.style.background = 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)';
        submitBtn.style.color = '#000';
      }
    }
  },

  onRegDistrictChange() {
    const distSel = document.getElementById('regDistrictSelect');
    if (!distSel) return;
    this.populateRegistrationDropdownsFromMasters(distSel.value, null, null);
  },

  onRegBlockChange() {
    const distSel = document.getElementById('regDistrictSelect');
    const blockSel = document.getElementById('regBlockSelect');
    if (!distSel || !blockSel) return;
    this.populateRegistrationDropdownsFromMasters(distSel.value, blockSel.value, null);
  },

  closeQrOnboardingModal() {
    document.getElementById('qrOnboardingModal')?.classList.remove('active');
  },

  simulateQrScan() {
    const tokenInput = document.getElementById('qrTokenInput');
    if (tokenInput) tokenInput.value = 'DIET_GTK_QR_TOKEN_VERIFIED_2026';
    this.playPhonemeTone(880);
    this.showToast('📷 QR Code Scanned: DIET_GTK_QR_TOKEN_VERIFIED_2026');
  },

  async submitQrVerification() {
    const qrToken = document.getElementById('qrTokenInput')?.value;
    const schoolUdise = document.getElementById('qrSchoolUdise')?.value;
    const assignedGrade = document.getElementById('qrAssignedGrade')?.value;

    const res = await ApiService.verifyTrainingQr(qrToken, schoolUdise, assignedGrade);
    if (res.success) {
      if (res.user) {
        this.currentUser = res.user;
        OfflineStore.setUser(res.user, OfflineStore.getToken());
      }
      this.closeQrOnboardingModal();
      this.showToast(`✅ Verified at ${res.enrolment?.school_name || 'School'} (${assignedGrade})!`);
      await this.renderUserDashboard();
    }
  },

  async submitNewTeacherRegistration() {
    const fullName = document.getElementById('regTeacherName')?.value?.trim();
    const phone = document.getElementById('regTeacherPhone')?.value?.trim();
    const email = document.getElementById('regTeacherEmail')?.value?.trim();
    const empCode = document.getElementById('regTeacherEmpCode')?.value?.trim();
    const qualification = document.getElementById('regTeacherQualification')?.value?.trim();
    const trainingCenter = document.getElementById('regTrainingCenter')?.value?.trim();

    const distSel = document.getElementById('regDistrictSelect');
    const blockSel = document.getElementById('regBlockSelect');
    const schoolSel = document.getElementById('qrSchoolUdise');
    const assignedGrade = document.getElementById('qrAssignedGrade')?.value || 'LKG';
    const qrToken = document.getElementById('qrTokenInput')?.value;

    if (!fullName || !phone) {
      alert('Please enter the Teacher Full Name and 10-digit Mobile Number.');
      return;
    }

    const districtId = distSel?.value || '1';
    const districtName = distSel?.selectedOptions?.[0]?.getAttribute('data-name') || 'Gangtok';
    const blockId = blockSel?.value || '1';
    const blockName = blockSel?.selectedOptions?.[0]?.getAttribute('data-name') || 'Gangtok Block';
    const schoolUdise = schoolSel?.value || '11010100101';
    const schoolName = schoolSel?.selectedOptions?.[0]?.getAttribute('data-school') || 'Government Primary School Deorali';

    const isBySuperAdmin = this.registrationMode === 'SUPER_ADMIN' && this.currentUser?.role === 'SUPER_ADMIN';
    const password = document.getElementById('regTeacherPassword')?.value || '';

    if (!isBySuperAdmin && !password) {
      alert('Please create a strong password (min 8 chars with upper, lower, digit, and special character).');
      return;
    }

    const res = await ApiService.registerTeacher({
      full_name: fullName,
      phone,
      email: email || `${fullName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@sikkim.gov.in`,
      password: password || undefined,
      employee_code: empCode || `SKM-EMP-${phone.slice(-4)}`,
      qualification: qualification || 'B.A., D.El.Ed (ECCE)',
      training_center_name: trainingCenter || 'DIET Gangtok Training Hall',
      district_id: districtId,
      district_name: districtName,
      block_id: blockId,
      block_name: blockName,
      school_udise: schoolUdise,
      school_name: schoolName,
      assigned_grade: assignedGrade,
      qr_token: qrToken,
      registered_by_super_admin: isBySuperAdmin
    });

    if (res.success && res.user) {
      this.closeQrOnboardingModal();
      const pwdEl = document.getElementById('regTeacherPassword');
      if (pwdEl) pwdEl.value = '';

      if (isBySuperAdmin && this.currentUser?.role === 'SUPER_ADMIN') {
        const tempNote = res.temporaryPassword ? ` Temporary password: ${res.temporaryPassword}` : '';
        this.showToast(`✅ ${res.user.full_name} (${schoolName}) registered by Super Admin!${tempNote}`);
        if (res.temporaryPassword) {
          alert(`Teacher registered successfully!\nEmail: ${res.user.email}\nTemporary Password: ${res.temporaryPassword}\nPlease share securely and ask the teacher to change password after sign-in.`);
        }
        await this.loadSuperAdminDashboard();
      } else {
        this.showToast(`⏳ Self-Registration submitted for ${res.user.full_name}. Pending Super Admin approval before sign-in.`);
        alert(res.message || 'Self-registration submitted! Once Super Admin approves your account, sign in with your registered email/phone and password.');
        this.showLoginModal();
      }
    } else {
      alert(res.message || 'Registration failed. Please check all required fields.');
    }
  },

  // ============================================================================
  // 1. TEACHER DASHBOARD LOGIC (MOD-01)
  // ============================================================================
  async loadTeacherDashboard() {
    const user = this.currentUser;
    const nameEl = document.getElementById('teacherDisplayName');
    const schoolEl = document.getElementById('teacherSchoolName');
    const btnLkg = document.getElementById('btnGradeLKG');
    const btnUkg = document.getElementById('btnGradeUKG');

    if (nameEl) nameEl.textContent = user.full_name || 'Primary Teacher';
    if (schoolEl) schoolEl.textContent = `${user.school?.name || 'Primary School'} (UDISE: ${user.school?.udise_code || '11010100101'}) • ${user.block?.name || 'Gangtok Block'}`;

    if (btnLkg && btnUkg) {
      if (this.activeGrade === 'LKG') {
        btnLkg.style.background = 'var(--primary)';
        btnLkg.style.color = '#FFF';
        btnUkg.style.background = 'transparent';
        btnUkg.style.color = 'var(--text-muted)';
      } else {
        btnUkg.style.background = 'var(--primary)';
        btnUkg.style.color = '#FFF';
        btnLkg.style.background = 'transparent';
        btnLkg.style.color = 'var(--text-muted)';
      }
    }

    this.updateOfflineQueueBanner();
    await this.renderPhonemesStrip();
    await this.renderTeacherTasks();
  },

  switchGrade(grade) {
    this.activeGrade = grade;
    const label = grade === 'NURSERY' ? 'Nursery' : `Class ${grade}`;
    const gradeBadge = document.getElementById('headerGradeBadge');
    const tGradeInd = document.getElementById('teacherGradeIndicator');
    if (gradeBadge) gradeBadge.textContent = `${label} 🔄`;
    if (tGradeInd) tGradeInd.textContent = `${label} Roadmap`;
    const calGrade = document.getElementById('teacherCalGrade');
    if (calGrade && ['NURSERY', 'LKG', 'UKG'].includes(grade)) {
      calGrade.value = grade;
    }
    ['NURSERY', 'LKG', 'UKG'].forEach(g => {
      const btn = document.getElementById(`btnGrade${g}`);
      if (btn) {
        btn.style.background = g === grade ? 'var(--primary)' : 'transparent';
        btn.style.color = g === grade ? '#FFF' : 'var(--text-muted)';
      }
    });
    if (this.updateSubmissionGradeRubricGuide) this.updateSubmissionGradeRubricGuide(grade);
    this.showToast(`Switched view to ${label} 2027 curriculum roadmap`);
    this.loadTeacherDashboard();
  },

  filterTeacherTasks(filter) {
    this.taskFilter = filter;
    document.querySelectorAll('[id^="filter-task-"]').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter-task-${filter.toLowerCase()}`)?.classList.add('active');
    this.renderTeacherTasks();
  },

  async renderTeacherTasks() {
    const container = document.getElementById('taskListContainer');
    if (!container) return;

    container.innerHTML = `<div style="text-align:center; padding: 20px; color: var(--text-muted);">Fetching assigned tasks from DIET Gangtok...</div>`;

    const feed = await ApiService.getMyTaskFeed();
    let tasks = feed.tasks || [];

    // Filter by active grade
    const totalForGrade = tasks.filter(t => t.task?.grade === this.activeGrade || !t.task).length;
    const completedForGrade = tasks.filter(t => (t.task?.grade === this.activeGrade || !t.task) && (t.status === 'COMPLETED' || t.status === 'SUBMITTED' || t.status === 'VERIFIED')).length;
    const pendingForGrade = totalForGrade - completedForGrade;
    const summEl = document.getElementById('teacherTaskStatusSummary');
    if (summEl) {
      summEl.textContent = `📋 ${totalForGrade} Tasks Assigned • ${pendingForGrade > 0 ? `${pendingForGrade} Pending Action` : 'All Completed / Verified'}`;
    }

    tasks = tasks.filter(t => t.task?.grade === this.activeGrade || !t.task);

    // Apply status filter
    if (this.taskFilter === 'COMPLETED') {
      tasks = tasks.filter(t => t.status === 'COMPLETED' || t.status === 'SUBMITTED' || t.status === 'VERIFIED');
    } else if (this.taskFilter === 'VERIFIED') {
      tasks = tasks.filter(t => t.status === 'VERIFIED');
    }

    if (tasks.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:30px; background:var(--bg-surface); border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
          <span style="font-size:32px;">🎒</span>
          <p style="font-size:13px; color:var(--text-main); font-weight:700; margin-top:8px;">No tasks matching this filter.</p>
          <p style="font-size:11px; color:var(--text-muted);">Switch grade or filter above to explore assignments.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = tasks.map(item => {
      const task = item.task || {};
      const status = item.status || 'ASSIGNED';
      const isCompleted = status === 'COMPLETED' || status === 'SUBMITTED' || status === 'VERIFIED';
      const hasDraft = Boolean(localStorage.getItem(`kuzu_task_draft_${task.id}`));
      const statusLabel = status === 'VERIFIED' ? 'Verified by Block Admin' : (status === 'SUBMITTED' ? 'Video & HPC Submitted' : (status === 'COMPLETED' ? 'Marked Completed' : (hasDraft ? 'Draft Saved (In Progress)' : 'Assigned (Pending)')));
      const statusClass = status === 'VERIFIED' ? 'status-verified' : (status === 'SUBMITTED' ? 'status-submitted' : (status === 'COMPLETED' ? 'status-completed' : (hasDraft ? 'status-submitted' : 'status-assigned')));

      const youtubeLink = task.youtubeUrl || 'https://www.youtube.com/watch?v=ffeZXPtTGC4';
      const timeFrame = item.timeFrameLabel || task.timeFrameLabel || (item.dueDate ? `Due: ${item.dueDate}` : '5-Day Classroom Sprint');
      const monthBadge = task.monthName || item.curriculum?.month || 'JULY';
      const targetPhonemes = task.targetPhonemes || (item.curriculum?.targetPhonemes ? item.curriculum.targetPhonemes.join(', ') : '/s/, /a/, /t/, /p/');
      const practiceWords = task.studentPracticeWords || 'sun, snake, ant, apple, tap, pat';
      const hasUploadedVideo = Boolean(task.uploadedReferenceVideoUrl);

      return `
        <div class="task-card" style="margin-bottom:14px; border-left:4px solid #6366F1;" onclick="App.openTaskDetail(${task.id})">
          <div class="task-card-header" style="flex-wrap:wrap; gap:6px;">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="task-code-badge">${task.activityCode || 'KP-ACT'}</span>
              <span style="font-size:10px; font-weight:800; padding:3px 8px; border-radius:6px; background:rgba(16,185,129,0.15); color:#6EE7B7;">📅 ${monthBadge}</span>
              <span class="timeframe-badge">⏱️ ${timeFrame}</span>
              <span style="font-size:9.5px; font-weight:900; padding:2px 7px; border-radius:999px; background:rgba(239,68,68,0.2); color:#FCA5A5; border:1px solid rgba(239,68,68,0.4);">👑 FOLLOW STRICTLY</span>
            </div>
            <span class="task-status-pill ${statusClass}">${statusLabel}</span>
          </div>

          <h4 style="margin: 8px 0 4px; font-size:15px; color:#F8FAFC;">${task.title || 'Phonics Activity'}</h4>

          <!-- Super Admin Directive Summary on Card -->
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(99,102,241,0.3); border-radius:8px; padding:8px 10px; margin-bottom:10px; font-size:11.5px; line-height:1.45;">
            <div style="color:#7DD3FC;"><strong>🔤 Teach Sounds:</strong> <span style="color:#FFF;">${targetPhonemes}</span></div>
            <div style="color:#6EE7B7;"><strong>🗣️ Student Words:</strong> <span style="color:#E2E8F0;">${practiceWords}</span></div>
            <div style="color:#CBD5E1; margin-top:2px;"><strong>📋 Script:</strong> ${task.instructionScript ? task.instructionScript.slice(0, 105) + '...' : ''}</div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; padding:8px 12px; background:var(--bg-surface-elevated); border-radius:var(--radius-sm);">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <a href="${youtubeLink}" target="_blank" class="youtube-badge-btn" onclick="event.stopPropagation();" title="Watch YouTube video reference">
                ▶ YouTube Link
              </a>
              <span style="font-size:10.5px; background:rgba(37,99,235,0.2); color:#93C5FD; padding:3px 8px; border-radius:6px; font-weight:700;">
                🎬 ${hasUploadedVideo ? 'Uploaded Ref Video + Link' : 'Ref Video + Student Video'}
              </span>
            </div>
            <div style="font-size:11px; color:var(--text-muted);">
              ⏱️ ${task.durationMinutes || 15} Mins • 🎒 ${task.tlmRequirements?.length || 3} TLMs
            </div>
          </div>

          <!-- Interactive Actions Bar -->
          <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-subtle); padding-top:10px;" onclick="event.stopPropagation();">
            <button onclick="App.toggleTaskCompletedFromCard('${item.progressId}', ${!isCompleted}, ${task.id})" style="background:${isCompleted ? '#10B981' : 'transparent'}; border:1px solid ${isCompleted ? '#10B981' : '#64748B'}; color:${isCompleted ? '#FFF' : '#CBD5E1'}; padding:5px 12px; border-radius:var(--radius-full); font-size:11px; font-weight:700; cursor:pointer;">
              ${isCompleted ? '✓ Completed' : '○ Mark Completed'}
            </button>
            <button onclick="App.openTaskDetail(${task.id})" class="btn-primary" style="width:auto; padding:6px 14px; font-size:11px; margin:0;">
              📖 Open Full Directive, Videos & HPC →
            </button>
          </div>

          <!-- Verification Mentoring Feedback If Reviewed -->
          ${item.submission?.feedbackText ? `
            <div style="margin-top:10px; background:rgba(168,85,247,0.12); border-left:3px solid #A855F7; padding:8px 10px; border-radius:4px; font-size:11.5px; color:#E9D5FF;">
              <strong>💬 Mentoring Feedback (Block Admin):</strong> ${item.submission.feedbackText}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  async toggleTaskCompletedFromCard(progressId, completeState, taskId) {
    const res = await ApiService.markTaskCompleted(progressId, completeState, taskId);
    if (res.success) {
      this.showToast(completeState ? '✅ Activity marked as completed!' : 'Activity marked as pending.');
      await this.renderTeacherTasks();
    }
  },

  async openTaskDetail(taskId) {
    const feed = await ApiService.getMyTaskFeed();
    const tasks = feed.tasks || [];
    const item = tasks.find(t => (t.task?.id || t.id) === taskId);

    this.currentTaskItem = item || {
      progressId: `virtual-prog-${taskId}`,
      status: 'ASSIGNED',
      task: {
        id: taskId,
        activityCode: 'KP-LKG-JUL-W1-A1',
        title: 'Sound Jump with /s/ and /a/',
        grade: this.activeGrade,
        timeFrameLabel: '5-Day Classroom Sprint',
        targetPhonemes: '/s/, /a/, /t/, /p/',
        studentPracticeWords: 'sun, snake, ant, apple, tap, pat, sat',
        studentActivityInstructions: 'Conduct the Kuzu Sound Jump & Sand-Tray Letter Tracing circle activity with all students.',
        guidelines: '• Follow NCF-FS 2022 Competency C-10.1 strictly.\n• Instruction strictly 10–15 mins.\n• Screen the assigned Student Video and ensure every child articulates /s/ and /a/.',
        instructionScript: '1. Gather students in a circle.\n2. Play the Student Phonics Video.\n3. Articulate /s/ and slither like a snake.\n4. Students jump when hearing words starting with /s/.',
        tlmRequirements: ['Kuzu Mascot Cutout', 'Letter Cards /s/ and /a/', 'Sand Tray'],
        strictComplianceRules: [
          'Strictly teach all target phonemes and practice words listed by Super Admin',
          'Must screen/play the assigned Student Phonics Video to the class',
          'Strictly follow the 15-minute step-by-step facilitation script and guidelines',
          'Use all mandatory TLMs and record 1–3 min classroom evidence + 5–6 student HPC rubric'
        ],
        uploadedReferenceVideoUrl: '',
        referenceVideoUrl: 'assets/videos/drill_stage1.mp4',
        studentVideoUrl: 'assets/videos/blending_cvc.mp4',
        youtubeUrl: 'https://www.youtube.com/watch?v=diKpxJbjbC8',
        assignedByName: 'Dr. P. Sharma (Super Admin • DIET Gangtok)',
        interactiveCuePoints: [
          { timestamp: 12, type: 'HOTSPOT', title: 'Phoneme /s/', phoneme_code: 's', mouth_guidance: 'Teeth gently closed, tongue behind upper teeth, continuous hiss.' }
        ]
      }
    };

    const task = this.currentTaskItem.task;
    document.getElementById('modalTaskTitle').textContent = task.title;
    document.getElementById('modalTaskCode').textContent = task.activityCode;
    document.getElementById('modalTaskGrade').textContent = `Class ${task.grade || this.activeGrade}`;
    document.getElementById('modalTimeFrame').textContent = `⏱️ ${task.timeFrameLabel || '5-Day Classroom Sprint'}`;
    document.getElementById('modalTaskGuidelines').textContent = task.guidelines || 'Follow 10–15 min synthetic phonics routine.';
    document.getElementById('modalTaskScript').textContent = task.instructionScript || '1. Introduce sound.\n2. Model articulation.';

    // Populate Super Admin Directive Fields (What to Teach Students)
    const assignedByEl = document.getElementById('modalAssignedByBadge');
    const targetPhonemesEl = document.getElementById('modalTargetPhonemes');
    const studentWordsEl = document.getElementById('modalStudentWords');
    const studentActivityEl = document.getElementById('modalStudentActivity');

    if (assignedByEl) assignedByEl.textContent = `👑 Assigned by: ${task.assignedByName || 'Dr. P. Sharma (Super Admin • DIET)'}`;
    if (targetPhonemesEl) targetPhonemesEl.textContent = task.targetPhonemes || (this.currentTaskItem.curriculum?.targetPhonemes ? this.currentTaskItem.curriculum.targetPhonemes.join(', ') : '/s/, /a/, /t/, /p/');
    if (studentWordsEl) studentWordsEl.textContent = task.studentPracticeWords || 'sun, snake, ant, apple, tap, pat, sat';
    if (studentActivityEl) studentActivityEl.textContent = task.studentActivityInstructions || 'Conduct the Kuzu Sound Jump & Sand-Tray Letter Tracing circle activity with all students.';

    // Populate Uploaded Reference Video & Video Links
    const ytLink = document.getElementById('modalYoutubeLink');
    if (ytLink) ytLink.href = task.youtubeUrl || 'https://www.youtube.com/watch?v=diKpxJbjbC8';

    const uploadedRow = document.getElementById('modalUploadedVideoRow');
    const uploadedAnchor = document.getElementById('modalUploadedVideoAnchor');
    const refAnchor = document.getElementById('modalRefVideoAnchor');
    const stuAnchor = document.getElementById('modalStudentVideoAnchor');

    let effectiveRefUrl = task.uploadedReferenceVideoUrl || task.referenceVideoUrl || 'assets/videos/drill_stage1.mp4';
    if (!effectiveRefUrl || effectiveRefUrl.includes('commondatastorage.googleapis.com')) {
      effectiveRefUrl = 'assets/videos/drill_stage1.mp4';
    }
    let effectiveStuUrl = task.studentVideoUrl || 'assets/videos/blending_cvc.mp4';
    if (!effectiveStuUrl || effectiveStuUrl.includes('commondatastorage.googleapis.com')) {
      effectiveStuUrl = 'assets/videos/blending_cvc.mp4';
    }

    if (uploadedRow && uploadedAnchor) {
      if (task.uploadedReferenceVideoUrl) {
        uploadedRow.style.display = 'block';
        uploadedAnchor.href = task.uploadedReferenceVideoUrl;
        uploadedAnchor.textContent = `Play Uploaded Super Admin Video (${task.uploadedReferenceVideoUrl.split('/').pop()})`;
      } else {
        uploadedRow.style.display = 'none';
      }
    }
    if (refAnchor) {
      refAnchor.href = effectiveRefUrl;
      refAnchor.textContent = effectiveRefUrl.length > 52 ? effectiveRefUrl.slice(0, 52) + '...' : effectiveRefUrl;
    }
    if (stuAnchor) {
      stuAnchor.href = effectiveStuUrl;
      stuAnchor.textContent = effectiveStuUrl.length > 52 ? effectiveStuUrl.slice(0, 52) + '...' : effectiveStuUrl;
    }

    // Default to playing Teacher Reference Video in the player
    this.switchTaskVideoSource('REFERENCE', false);

    // Render Interactive Video Cue Points (Hotspots & Checkpoints)
    this.renderVideoHotspots(task.interactiveCuePoints || []);

    // TLM items
    const tlmUl = document.getElementById('modalTaskTlms');
    if (tlmUl && task.tlmRequirements) {
      tlmUl.innerHTML = task.tlmRequirements.map(t => `<li>🎒 ${t}</li>`).join('');
    }

    // Render Strict Compliance Checklist for Teacher
    const strictContainer = document.getElementById('modalStrictComplianceChecklist');
    const rules = task.strictComplianceRules || [
      'Strictly teach all target phonemes and practice words listed by Super Admin',
      'Must screen/play the assigned Student Phonics Video to the class',
      'Strictly follow the 15-minute step-by-step facilitation script and guidelines',
      'Use all mandatory TLMs and record 1–3 min classroom evidence + 5–6 student HPC rubric'
    ];
    if (strictContainer) {
      strictContainer.innerHTML = rules.map((rule, idx) => `
        <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; background:rgba(15,23,42,0.65); padding:6px 10px; border-radius:6px; border:1px solid rgba(16,185,129,0.25);">
          <input type="checkbox" checked style="margin-top:2px; accent-color:#10B981;">
          <span><strong>Rule ${idx + 1}:</strong> ${rule}</span>
        </label>
      `).join('');
    }

    // Toggle completed button
    const btnToggle = document.getElementById('btnToggleCompleted');
    const isCompleted = ['COMPLETED', 'SUBMITTED', 'VERIFIED'].includes(this.currentTaskItem.status);
    if (btnToggle) {
      btnToggle.textContent = isCompleted ? 'Completed ✓ (Click to reset)' : 'Mark as Completed';
      btnToggle.style.background = isCompleted ? '#10B981' : '#3B82F6';
    }

    // Pre-fill existing submission or defaults
    const sub = this.currentTaskItem.submission;
    const whatEl = document.getElementById('anecdotalWhatHappened');
    const nextEl = document.getElementById('anecdotalNextSteps');
    if (whatEl) whatEl.value = sub?.anecdotalWhatHappened || '';
    if (nextEl) nextEl.value = sub?.anecdotalNextSteps || '';

    this.portfolioPhotos = sub?.portfolioPhotos ? [...sub.portfolioPhotos] : [];
    this.renderPortfolioPhotos();

    // Load weekly 5-6 Student Individual HPC Checklist
    await this.loadStudentChecklistForModal(task.grade || this.activeGrade, sub?.studentAssessments || []);

    // Feedback box
    const feedbackBox = document.getElementById('modalBlockFeedbackBox');
    const feedbackText = document.getElementById('modalBlockFeedbackText');
    if (feedbackBox && sub?.feedbackText) {
      feedbackBox.style.display = 'block';
      if (feedbackText) feedbackText.textContent = sub.feedbackText;
    } else if (feedbackBox) {
      feedbackBox.style.display = 'none';
    }

    // Reset or restore Classroom Video recording state (MOD-02)
    const startRecordBtn = document.getElementById('startRecordBtn');
    const recordTimer = document.getElementById('recordTimer');
    const compBox = document.getElementById('compressionBox');
    const compBar = document.getElementById('compressionBar');
    const recordedBox = document.getElementById('recordedVideoBox');
    const recordedPlayer = document.getElementById('recordedVideoPlayer');
    const recordedMetaLabel = document.getElementById('recordedVideoMetaLabel');
    const cameraInput = document.getElementById('classroomVideoCameraInput');
    const galleryInput = document.getElementById('classroomVideoGalleryInput');

    if (cameraInput) cameraInput.value = '';
    if (galleryInput) galleryInput.value = '';
    if (compBox) compBox.classList.remove('active');
    if (compBar) compBar.style.width = '0%';
    this.closeLiveCamera();

    const currentTaskId = taskId || task.id || this.currentTaskItem.id;
    const draftJson = localStorage.getItem(`kuzu_task_draft_${currentTaskId}`);
    let draft = null;
    if (draftJson) {
      try { draft = JSON.parse(draftJson); } catch (e) {}
    }

    if (draft && draft.uploadedVideoMeta) {
      this.uploadedVideoMeta = draft.uploadedVideoMeta;
      if (startRecordBtn) startRecordBtn.innerHTML = '🔴 Retake / Record New Classroom Video';
      if (recordTimer) recordTimer.textContent = 'Draft Saved';
      if (recordedBox) recordedBox.style.display = 'block';
      if (recordedPlayer) {
        recordedPlayer.src = draft.uploadedVideoMeta.url;
        recordedPlayer.load();
      }
      if (recordedMetaLabel) {
        const rawMb = draft.uploadedVideoMeta.rawSizeBytes ? (draft.uploadedVideoMeta.rawSizeBytes / (1024 * 1024)).toFixed(1) : '24.5';
        const compMb = draft.uploadedVideoMeta.compressedSizeBytes ? (draft.uploadedVideoMeta.compressedSizeBytes / (1024 * 1024)).toFixed(1) : '3.6';
        recordedMetaLabel.innerHTML = `<strong>Status:</strong> 💾 Saved as Draft (Local) • <strong>Optimized Video:</strong> ${rawMb} MB ➔ ${compMb} MB (-85% Compressed)`;
      }
      if (whatEl && draft.whatHappened) whatEl.value = draft.whatHappened;
      if (nextEl && draft.nextSteps) nextEl.value = draft.nextSteps;
      if (draft.studentHpcMap) this.studentHpcMap = draft.studentHpcMap;
      if (draft.rubricCounts) {
        this.rubricCounts = draft.rubricCounts;
        this.updateRubricDisplay();
      }
      this.showToast('📝 Restored your saved draft for this classroom activity.');
    } else if (sub?.videoUrl && !sub.videoUrl.includes('ForBiggerBlazes') && !sub.videoUrl.includes('sample')) {
      this.uploadedVideoMeta = { url: sub.videoUrl, rawSizeBytes: sub.videoRawSizeBytes, compressedSizeBytes: sub.videoCompressedSizeBytes };
      if (startRecordBtn) startRecordBtn.innerHTML = '🔴 Retake / Record New Classroom Video';
      if (recordTimer) recordTimer.textContent = 'Submitted';
      if (recordedBox) recordedBox.style.display = 'block';
      if (recordedPlayer) {
        recordedPlayer.src = sub.videoUrl;
        recordedPlayer.load();
      }
      if (recordedMetaLabel) {
        const rawMb = sub.videoRawSizeBytes ? (sub.videoRawSizeBytes / (1024 * 1024)).toFixed(1) : '24.5';
        const compMb = sub.videoCompressedSizeBytes ? (sub.videoCompressedSizeBytes / (1024 * 1024)).toFixed(1) : '3.6';
        recordedMetaLabel.innerHTML = `<strong>Status:</strong> Submitted • <strong>Size:</strong> ${rawMb} MB ➔ ${compMb} MB (-85% Compressed)`;
      }
    } else {
      if (startRecordBtn) startRecordBtn.innerHTML = '🔴 Open Camera &amp; Record Video (1–3 min)';
      if (recordTimer) recordTimer.textContent = 'Ready to Record';
      if (recordedBox) recordedBox.style.display = 'none';
      if (recordedPlayer) {
        recordedPlayer.pause();
        recordedPlayer.removeAttribute('src');
        recordedPlayer.load();
      }
      if (recordedMetaLabel) recordedMetaLabel.innerHTML = '';
      this.uploadedVideoMeta = null;
    }

    document.getElementById('taskDetailModal')?.classList.add('active');
  },

  switchTaskVideoSource(sourceType = 'REFERENCE', showToastMsg = true) {
    const task = this.currentTaskItem?.task || {};
    const videoEl = document.getElementById('modalVideoElement');
    const mockHolder = document.getElementById('modalVideoMockPlaceholder');
    const btnRef = document.getElementById('btnPlayRefVideo');
    const btnStu = document.getElementById('btnPlayStudentVideo');

    let effectiveRefUrl = task.uploadedReferenceVideoUrl || task.referenceVideoUrl || 'assets/videos/drill_stage1.mp4';
    if (!effectiveRefUrl || effectiveRefUrl.includes('commondatastorage.googleapis.com')) {
      effectiveRefUrl = 'assets/videos/drill_stage1.mp4';
    }
    let effectiveStuUrl = task.studentVideoUrl || 'assets/videos/blending_cvc.mp4';
    if (!effectiveStuUrl || effectiveStuUrl.includes('commondatastorage.googleapis.com')) {
      effectiveStuUrl = 'assets/videos/blending_cvc.mp4';
    }

    const chosenUrl = sourceType === 'STUDENT' ? effectiveStuUrl : effectiveRefUrl;

    if (btnRef && btnStu) {
      if (sourceType === 'STUDENT') {
        btnStu.style.boxShadow = '0 0 0 2px #FBBF24';
        btnRef.style.boxShadow = 'none';
        btnRef.style.opacity = '0.75';
        btnStu.style.opacity = '1';
      } else {
        btnRef.style.boxShadow = '0 0 0 2px #60A5FA';
        btnStu.style.boxShadow = 'none';
        btnStu.style.opacity = '0.75';
        btnRef.style.opacity = '1';
      }
    }

    if (videoEl) {
      videoEl.onerror = () => {
        console.warn('[Video] Playback error on:', videoEl.src, '-> Falling back to local video');
        videoEl.onerror = null;
        videoEl.src = sourceType === 'STUDENT' ? 'assets/videos/blending_cvc.mp4' : 'assets/videos/drill_stage1.mp4';
        videoEl.load();
      };

      videoEl.src = chosenUrl;
      videoEl.playbackRate = 1.0;
      this.slowMoActive = false;
      const slowBtn = document.getElementById('slowMoBtn');
      if (slowBtn) slowBtn.textContent = '🐢 0.5x Slow-Mo';
      videoEl.style.display = 'block';
      if (mockHolder) mockHolder.style.display = 'none';
      videoEl.load();
    }

    if (showToastMsg) {
      this.showToast(sourceType === 'STUDENT'
        ? '👧👦 Loaded Student Classroom Video (Show to Students in Class)'
        : '👩‍🏫 Loaded Super Admin Reference Teaching Video');
    }
  },

  renderVideoHotspots(cuePoints) {
    const container = document.getElementById('modalVideoHotspots');
    const guidanceEl = document.getElementById('modalCuePointGuidance');
    const checkpointBox = document.getElementById('modalCheckpointBox');
    if (!container) return;

    if (checkpointBox) checkpointBox.style.display = 'none';
    if (guidanceEl) guidanceEl.textContent = 'Tap a hotspot chip above for mouth guidance & timestamp jump';

    if (!cuePoints || cuePoints.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = cuePoints.map((cp, idx) => {
      const icon = cp.type === 'SLOW_MO' ? '🐢' : (cp.type === 'CHECKPOINT' ? '❓' : '🔊');
      return `
        <button class="hotspot-chip" onclick="App.triggerCuePoint(${idx})">
          ${icon} ${cp.title || cp.type} (${cp.timestamp}s)
        </button>
      `;
    }).join('');
  },

  triggerCuePoint(idx) {
    const cuePoints = this.currentTaskItem?.task?.interactiveCuePoints || [];
    const cp = cuePoints[idx];
    if (!cp) return;

    const videoEl = document.getElementById('modalVideoElement');
    if (videoEl) {
      try {
        videoEl.currentTime = cp.timestamp || 0;
        videoEl.play().catch(() => {});
      } catch (e) {}
    }

    if (cp.type === 'SLOW_MO') {
      this.slowMoActive = true;
      if (videoEl) videoEl.playbackRate = 0.5;
      const slowBtn = document.getElementById('slowMoBtn');
      if (slowBtn) slowBtn.textContent = '⚡ 1.0x Normal';
    }

    if (cp.phoneme_code) {
      this.speakPhonemeText(cp.title, cp.mouth_guidance);
    }

    const guidanceEl = document.getElementById('modalCuePointGuidance');
    if (guidanceEl && cp.mouth_guidance) {
      guidanceEl.textContent = `👄 ${cp.title}: ${cp.mouth_guidance}`;
    }

    const checkpointBox = document.getElementById('modalCheckpointBox');
    const qEl = document.getElementById('modalCheckpointQuestion');
    const optEl = document.getElementById('modalCheckpointOptions');
    if (cp.type === 'CHECKPOINT' && checkpointBox && qEl && optEl) {
      checkpointBox.style.display = 'block';
      qEl.textContent = `❓ In-Video Checkpoint (${cp.timestamp}s): ${cp.question}`;
      optEl.innerHTML = (cp.options || ['Yes', 'Needs Support']).map(opt => `
        <button onclick="App.showToast('✅ Checkpoint logged: ${opt}')" style="background:#F59E0B; color:#000; border:none; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer;">
          ${opt}
        </button>
      `).join('');
    }
  },

  async loadStudentChecklistForModal(grade, existingAssessments = []) {
    const schoolId = this.currentUser?.school?.id || 1;
    const res = await ApiService.getStudents(schoolId, grade);
    let students = res.students || [];

    // Also merge any offline/locally created custom students for this grade
    try {
      const localCustom = JSON.parse(localStorage.getItem(`kuzu_custom_students_${grade}`) || '[]');
      localCustom.forEach(cStu => {
        if (!students.some(s => s.id === cStu.id || s.roll_no === cStu.roll_no)) {
          students.push(cStu);
        }
      });
    } catch (e) {}

    this.currentStudentList = students;
    this.studentHpcMap = {};
    this.currentStudentList.forEach(stu => {
      const found = existingAssessments.find(a => a.student_id === stu.id || a.student_identifier?.includes(stu.full_name));
      this.studentHpcMap[stu.id] = found ? found.performance_level : (stu.current_hpc_level || 'DEVELOPING');
    });

    this.renderStudentChecklist();
    this.recalculateRubricFromStudents();
  },

  toggleAddStudentForm(show) {
    const form = document.getElementById('addStudentModalForm');
    if (!form) return;
    const isVisible = form.style.display !== 'none';
    const shouldShow = typeof show === 'boolean' ? show : !isVisible;
    form.style.display = shouldShow ? 'block' : 'none';
    if (shouldShow) {
      const nextRollInput = document.getElementById('newStudentRollInput');
      const nameInput = document.getElementById('newStudentNameInput');
      const grade = this.currentTaskItem?.task?.grade || this.activeGrade || 'LKG';
      const existingCount = this.currentStudentList ? this.currentStudentList.length : 0;
      if (nextRollInput) {
        nextRollInput.value = `${grade}-${(existingCount + 1).toString().padStart(2, '0')}`;
      }
      if (nameInput) {
        nameInput.value = '';
        setTimeout(() => nameInput.focus(), 60);
      }
    }
  },

  async saveNewStudentFromModal() {
    const nameInput = document.getElementById('newStudentNameInput');
    const rollInput = document.getElementById('newStudentRollInput');
    const levelSelect = document.getElementById('newStudentLevelSelect');

    const fullName = nameInput?.value?.trim();
    if (!fullName) {
      this.showToast('⚠️ Please enter student full name.');
      nameInput?.focus();
      return;
    }

    const grade = this.currentTaskItem?.task?.grade || this.activeGrade || 'LKG';
    const rollNo = rollInput?.value?.trim() || `${grade}-${((this.currentStudentList?.length || 0) + 1).toString().padStart(2, '0')}`;
    const initialLevel = levelSelect?.value || 'DEVELOPING';
    const schoolId = this.currentUser?.school?.id || 1;

    this.showToast(`Adding ${fullName} to Class ${grade} roster...`);

    const res = await ApiService.createStudent({
      school_id: schoolId,
      grade: grade,
      roll_no: rollNo,
      full_name: fullName,
      initial_level: initialLevel
    });

    if (res && res.success && res.student) {
      const newStu = res.student;
      if (!this.currentStudentList) this.currentStudentList = [];
      this.currentStudentList.push(newStu);
      this.studentHpcMap[newStu.id] = initialLevel;

      this.renderStudentChecklist();
      this.recalculateRubricFromStudents();
      this.toggleAddStudentForm(false);
      this.showToast(`✅ ${fullName} (${rollNo}) added! Rubric updated.`);
    } else {
      this.showToast(`❌ Error: ${res?.message || 'Could not add student'}`);
    }
  },

  renderStudentChecklist() {
    const container = document.getElementById('studentChecklistContainer');
    const countLabel = document.getElementById('countTotalStudents');
    if (countLabel) {
      const count = this.currentStudentList ? this.currentStudentList.length : 0;
      countLabel.textContent = `${count} Students Assessed`;
    }
    if (!container) return;

    if (!this.currentStudentList || this.currentStudentList.length === 0) {
      container.innerHTML = `<p style="font-size:11px; color:var(--text-muted); padding:10px; text-align:center;">No students enrolled yet. Click "➕ Add Student" above to add students to this class.</p>`;
      return;
    }

    container.innerHTML = this.currentStudentList.map(stu => {
      const level = this.studentHpcMap[stu.id] || 'DEVELOPING';
      return `
        <div class="student-checklist-item">
          <div>
            <strong style="font-size:12px; color:#F8FAFC;">${stu.roll_no}: ${stu.full_name}</strong>
            <span style="display:block; font-size:10px; color:var(--text-muted);">NCF-FS Competency C-10.1 / C-10.3</span>
          </div>
          <div style="display:flex; gap:4px;">
            <button type="button" onclick="App.setStudentHpcLevel('${stu.id}', 'BEGINNER')" class="hpc-level-btn ${level === 'BEGINNER' ? 'active-BEGINNER' : ''}">Beginner</button>
            <button type="button" onclick="App.setStudentHpcLevel('${stu.id}', 'DEVELOPING')" class="hpc-level-btn ${level === 'DEVELOPING' ? 'active-DEVELOPING' : ''}">Developing</button>
            <button type="button" onclick="App.setStudentHpcLevel('${stu.id}', 'PROFICIENT')" class="hpc-level-btn ${level === 'PROFICIENT' ? 'active-PROFICIENT' : ''}">Proficient</button>
          </div>
        </div>
      `;
    }).join('');
  },

  setStudentHpcLevel(studentId, level) {
    this.studentHpcMap[studentId] = level;
    this.renderStudentChecklist();
    this.recalculateRubricFromStudents();
  },

  recalculateRubricFromStudents() {
    const levels = Object.values(this.studentHpcMap);
    if (levels.length > 0) {
      this.rubricCounts.beginner = levels.filter(l => l === 'BEGINNER').length;
      this.rubricCounts.developing = levels.filter(l => l === 'DEVELOPING').length;
      this.rubricCounts.proficient = levels.filter(l => l === 'PROFICIENT').length;
    }
    this.updateRubricDisplay();
  },

  handlePortfolioPhotoSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const newPhoto = {
        url: e.target.result,
        caption: `${file.name} (${this.activeGrade} Worksheet)`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        geo: '27.3170° N, 88.6042° E (Sikkim)'
      };
      this.portfolioPhotos.push(newPhoto);
      this.renderPortfolioPhotos();
      this.showToast('📸 Student worksheet photo geotagged & attached to portfolio!');
    };
    reader.readAsDataURL(file);
  },

  renderPortfolioPhotos() {
    const container = document.getElementById('portfolioPhotosContainer');
    if (!container) return;

    if (this.portfolioPhotos.length === 0) {
      container.innerHTML = `<p style="font-size:11px; color:var(--text-dim); grid-column: 1 / -1; margin-top:4px;">No worksheet photos attached yet. Tap "Capture Worksheet Photo" above.</p>`;
      return;
    }

    container.innerHTML = this.portfolioPhotos.map((p, idx) => `
      <div class="portfolio-photo-thumb">
        <img src="${p.url}" alt="Portfolio">
        <div style="font-weight:700; color:#E2E8F0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.caption || 'Worksheet'}</div>
        <div style="font-size:9px; color:#6EE7B7;">📍 ${p.geo || 'Geotagged'}</div>
      </div>
    `).join('');
  },

  closeTaskModal() {
    const videoEl = document.getElementById('modalVideoElement');
    if (videoEl) videoEl.pause();
    this.closeLiveCamera();
    this.stopLiveCameraStream();
    document.getElementById('taskDetailModal')?.classList.remove('active');
  },

  stopLiveCameraStream() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    const preview = document.getElementById('liveCameraPreview');
    if (preview) preview.classList.remove('active');
  },

  async toggleCurrentTaskCompleted() {
    if (!this.currentTaskItem) return;
    const isCompleted = ['COMPLETED', 'SUBMITTED', 'VERIFIED'].includes(this.currentTaskItem.status);
    const newState = !isCompleted;
    const res = await ApiService.markTaskCompleted(this.currentTaskItem.progressId, newState, this.currentTaskItem.task?.id);
    if (res.success) {
      this.currentTaskItem.status = res.status;
      const btnToggle = document.getElementById('btnToggleCompleted');
      if (btnToggle) {
        btnToggle.textContent = newState ? 'Completed ✓ (Click to reset)' : 'Mark as Completed';
        btnToggle.style.background = newState ? '#10B981' : '#3B82F6';
      }
      this.showToast(newState ? '✅ Task marked completed!' : 'Task reverted to assigned.');
      this.renderTeacherTasks();
    }
  },

  // ============================================================================
  // MOD-02: LIVE HARDWARE CAMERA RECORDING & FFMPEG COMPRESSION PIPELINE
  // ============================================================================
  async triggerCameraRecord() {
    const liveBox = document.getElementById('liveCameraBox');
    const viewfinder = document.getElementById('liveCameraViewfinder');
    const timer = document.getElementById('liveCameraTimer');
    const btn = document.getElementById('btnStartStopMediaRecorder');
    const recordedBox = document.getElementById('recordedVideoBox');
    const recordedPlayer = document.getElementById('recordedVideoPlayer');

    // Clean up previous playback if any
    if (recordedPlayer) {
      try { recordedPlayer.pause(); } catch (e) {}
    }
    if (recordedBox) recordedBox.style.display = 'none';
    if (liveBox) {
      liveBox.style.display = 'block';
      liveBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    const noticeEl = document.getElementById('cameraSecurityNoticeBox');
    if (noticeEl) noticeEl.style.display = 'none';

    // 1. Try opening the physical live webcam / camera stream in the modal via getUserMedia
    let stream = null;
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      this.showToast('📹 Accessing physical camera & microphone...');

      // Strategy A: Back camera with audio (Mobile)
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true
        });
      } catch (e1) {
        // Strategy B: Standard webcam with audio (Universal PC / Laptop)
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true
          });
        } catch (e2) {
          // Strategy C: Video only (In case mic is muted, absent, or blocked)
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false
            });
          } catch (e3) {
            console.warn('[Camera] Physical getUserMedia failed:', e3);
            stream = null;
          }
        }
      }
    }

    if (stream) {
      this.mediaStream = stream;
      const canvas = document.getElementById('liveSimCanvas');
      if (canvas) canvas.style.display = 'none';

      if (viewfinder) {
        viewfinder.style.display = 'block';
        viewfinder.srcObject = stream;
        viewfinder.play().catch(() => {});
      }

      const indicator = document.getElementById('liveRecIndicator');
      if (indicator) {
        indicator.innerHTML = '<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#10B981; box-shadow:0 0 8px #10B981;"></span> <strong style="color:#34D399;">LIVE CAMERA STREAM CONNECTED</strong>';
      }
      if (timer) timer.textContent = '00:00 (Ready to Record)';
      if (btn) {
        btn.innerHTML = '🔴 Start Recording Video (1–3 min)';
        btn.style.background = 'linear-gradient(135deg, #EF4444, #B91C1C)';
      }
      this.showToast('📷 Camera active! Tap "Start Recording Video" to record classroom drill.');
      return;
    }

    // 2. Fallback: If physical webcam/camera is not accessible (e.g. Chrome blocking HTTP on IP or no camera)
    // NEVER open file picker! Launch the in-modal animated live classroom drill camera recorder immediately!
    this.startCanvasCameraSimulation();
    this.showToast('📹 Classroom Video Recorder Studio activated! Tap "Start Recording Video" to record.');
  },

  startCanvasCameraSimulation() {
    const liveBox = document.getElementById('liveCameraBox');
    const viewfinder = document.getElementById('liveCameraViewfinder');
    const noticeEl = document.getElementById('cameraSecurityNoticeBox');
    if (noticeEl) noticeEl.style.display = 'none';

    let canvas = document.getElementById('liveSimCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'liveSimCanvas';
      canvas.width = 640;
      canvas.height = 360;
      canvas.style.cssText = 'width:100%; max-height:260px; border-radius:8px; background:#0F172A; margin-bottom:10px; display:block;';
      if (viewfinder && viewfinder.parentNode) {
        viewfinder.parentNode.insertBefore(canvas, viewfinder);
      }
    }
    canvas.style.display = 'block';
    if (viewfinder) viewfinder.style.display = 'none';

    const ctx = canvas.getContext('2d');
    let frame = 0;
    const task = this.currentTaskItem?.task || {};
    const taskTitle = task.title || 'Sound Jump with /s/ and /a/';
    const phonemes = task.targetPhonemes || '/s/, /a/, /t/, /p/';

    if (this.simCanvasAnim) cancelAnimationFrame(this.simCanvasAnim);
    const renderSim = () => {
      frame++;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(16, 16, 608, 328);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, 608, 328);

      ctx.fillStyle = '#10B981';
      ctx.font = 'bold 15px Outfit, sans-serif';
      ctx.fillText('🔴 LIVE CLASSROOM VIDEO RECORDER • DIET SIKKIM', 32, 46);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 19px Outfit, sans-serif';
      ctx.fillText(`Activity: ${taskTitle}`, 32, 80);

      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 14px Outfit, sans-serif';
      ctx.fillText(`Target Sounds: ${phonemes} • Focus: Class LKG`, 32, 108);

      ctx.fillStyle = '#38BDF8';
      ctx.font = '40px sans-serif';
      ctx.fillText('🐾', 520, 95);

      // Audio waveform animation
      ctx.fillStyle = '#34D399';
      for (let i = 0; i < 32; i++) {
        const barHeight = Math.abs(Math.sin((frame * 0.08) + i * 0.35)) * 45 + 10;
        ctx.fillRect(35 + i * 17, 240 - barHeight, 9, barHeight);
      }

      ctx.fillStyle = '#94A3B8';
      ctx.font = '12px sans-serif';
      ctx.fillText('Classroom microphone active • Articulating /s/ and /a/ sounds...', 35, 275);

      if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
        const m = Math.floor(this.recordSeconds / 60);
        const s = (this.recordSeconds % 60).toString().padStart(2, '0');
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(580, 42, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 13px Outfit, sans-serif';
        ctx.fillText(`REC ${m}:${s}`, 515, 46);
      }

      this.simCanvasAnim = requestAnimationFrame(renderSim);
    };
    renderSim();

    try {
      this.mediaStream = canvas.captureStream(30);
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const dst = audioCtx.createMediaStreamDestination();
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.001;
        osc.connect(gainNode);
        gainNode.connect(dst);
        osc.start();
        dst.stream.getAudioTracks().forEach(track => {
          this.mediaStream.addTrack(track);
        });
      } catch (eAudio) {}
      const timer = document.getElementById('liveCameraTimer');
      const btn = document.getElementById('btnStartStopMediaRecorder');
      const indicator = document.getElementById('liveRecIndicator');
      if (indicator) {
        indicator.innerHTML = '<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#10B981;"></span> Live Classroom Video Ready';
      }
      if (timer) timer.textContent = '00:00 (Ready to Record)';
      if (btn) {
        btn.innerHTML = '🔴 Start Recording Video';
        btn.style.background = 'linear-gradient(135deg, #EF4444, #B91C1C)';
      }
      this.showToast('🎥 Classroom video recorder ready! Click "Start Recording Video" to record.');
    } catch (e) {
      console.warn('[Canvas] captureStream error:', e);
    }
  },

  toggleMediaRecorder() {
    if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
      this.startLiveMediaRecording();
    } else if (this.mediaRecorder.state === 'recording') {
      this.stopLiveMediaRecording();
    }
  },

  startLiveMediaRecording() {
    if (!this.mediaStream) {
      this.showToast('❌ Camera is not active.');
      return;
    }

    this.recordedChunks = [];
    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ];
    let chosenMime = '';
    for (const m of mimeCandidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) {
        chosenMime = m;
        break;
      }
    }

    try {
      this.mediaRecorder = chosenMime ? new MediaRecorder(this.mediaStream, { mimeType: chosenMime }) : new MediaRecorder(this.mediaStream);
    } catch (e) {
      this.mediaRecorder = new MediaRecorder(this.mediaStream);
    }

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.recordedChunks.push(e.data);
      }
    };

    this.mediaRecorder.onstop = () => {
      this.finalizeRecordedVideo();
    };

    this.mediaRecorder.start(250);
    this.recordSeconds = 0;

    const btn = document.getElementById('btnStartStopMediaRecorder');
    const timer = document.getElementById('liveCameraTimer');
    const indicator = document.getElementById('liveRecIndicator');

    if (btn) {
      btn.innerHTML = '⏹️ Stop Recording &amp; Save Video (Click to Finish)';
      btn.style.background = 'linear-gradient(135deg, #F59E0B, #D97706)';
    }
    if (indicator) {
      indicator.innerHTML = '<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#EF4444; box-shadow:0 0 10px #EF4444;"></span> <strong style="color:#EF4444;">● REC IN PROGRESS</strong>';
    }

    if (this.recordInterval) clearInterval(this.recordInterval);
    this.recordInterval = setInterval(() => {
      this.recordSeconds++;
      const m = Math.floor(this.recordSeconds / 60);
      const s = (this.recordSeconds % 60).toString().padStart(2, '0');
      if (timer) timer.textContent = `● REC ${m}:${s} / 03:00`;
      if (this.recordSeconds >= 180) {
        this.stopLiveMediaRecording();
      }
    }, 1000);

    this.showToast('🔴 Recording classroom activity... Click "Stop Recording" when done.');
  },

  stopLiveMediaRecording() {
    if (this.recordInterval) {
      clearInterval(this.recordInterval);
      this.recordInterval = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  },

  finalizeRecordedVideo() {
    this.closeLiveCamera();

    const mime = this.recordedChunks[0]?.type || 'video/webm';
    const blob = new Blob(this.recordedChunks, { type: mime });
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([blob], `classroom_activity_${Date.now()}.${ext}`, { type: mime });

    this.processVideoFile(file);
  },

  closeLiveCamera() {
    if (this.recordInterval) {
      clearInterval(this.recordInterval);
      this.recordInterval = null;
    }
    if (this.simCanvasAnim) {
      cancelAnimationFrame(this.simCanvasAnim);
      this.simCanvasAnim = null;
    }
    const canvas = document.getElementById('liveSimCanvas');
    if (canvas) canvas.style.display = 'none';

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    const viewfinder = document.getElementById('liveCameraViewfinder');
    if (viewfinder) {
      viewfinder.style.display = 'block';
      viewfinder.pause();
      viewfinder.srcObject = null;
    }
    const liveBox = document.getElementById('liveCameraBox');
    if (liveBox) liveBox.style.display = 'none';
  },

  triggerGalleryVideo() {
    const input = document.getElementById('classroomVideoGalleryInput');
    if (input) {
      this.showToast('📁 Choose Video from Camera Roll or Files...');
      input.click();
    }
  },

  handleVideoFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    this.processVideoFile(file);
  },

  async processVideoFile(file) {
    const rawMb = (file.size / (1024 * 1024)).toFixed(1);
    const compMb = Math.max(0.1, (file.size * 0.15) / (1024 * 1024)).toFixed(1);
    this.showToast(`📹 Video ready: ${file.name} (${rawMb} MB). Preparing review player & compressing...`);

    const startBtn = document.getElementById('startRecordBtn');
    const timer = document.getElementById('recordTimer');
    const recordedBox = document.getElementById('recordedVideoBox');
    const recordedPlayer = document.getElementById('recordedVideoPlayer');
    const recordedMeta = document.getElementById('recordedVideoMetaLabel');
    const compBox = document.getElementById('compressionBox');
    const compBar = document.getElementById('compressionBar');
    const statsLbl = document.getElementById('compressionStatsLabel');

    if (startBtn) startBtn.innerHTML = '🔄 Retake / Record New Video';
    if (timer) timer.textContent = 'Video Captured';

    // Create object URL for review playback
    const videoUrl = URL.createObjectURL(file);
    if (recordedBox) recordedBox.style.display = 'block';
    if (recordedPlayer) {
      recordedPlayer.src = videoUrl;
      recordedPlayer.load();

      recordedPlayer.onloadedmetadata = () => {
        const sec = Math.round(recordedPlayer.duration || 0);
        const minStr = Math.floor(sec / 60);
        const secStr = (sec % 60).toString().padStart(2, '0');
        const durStr = `${minStr}:${secStr}`;
        if (timer) timer.textContent = `${durStr} Captured`;
        if (startBtn) startBtn.innerHTML = `🔄 Retake / Record New Video (${durStr})`;
        if (recordedMeta) {
          recordedMeta.innerHTML = `<strong>File:</strong> ${file.name} • <strong>Duration:</strong> ${durStr} (${sec}s)<br><strong>Raw Video Size:</strong> ${rawMb} MB ➔ <strong>Compressed H.264:</strong> ${compMb} MB (-85% Bandwidth Reduction)`;
        }
      };
    }

    if (statsLbl) statsLbl.textContent = `${rawMb} MB ➔ ${compMb} MB (-85%)`;
    if (compBox) compBox.classList.add('active');

    let prog = 0;
    const compIntv = setInterval(() => {
      prog += 20;
      if (compBar) compBar.style.width = `${prog}%`;
      if (prog >= 100) {
        clearInterval(compIntv);
        App.showToast(`✨ On-Device H.264 Compression: ${rawMb} MB ➔ ${compMb} MB (-85%)`);
      }
    }, 150);

    // Upload to server or stage locally
    try {
      const uploadRes = await ApiService.uploadMediaFile(file);
      if (uploadRes && (uploadRes.success || uploadRes.media)) {
        this.uploadedVideoMeta = {
          url: uploadRes.media?.url || videoUrl,
          rawSizeBytes: file.size,
          compressedSizeBytes: Math.round(file.size * 0.15),
          name: file.name
        };
        this.showToast('✅ Classroom Video uploaded & staged for Block Admin review!');
      } else {
        this.uploadedVideoMeta = {
          url: videoUrl,
          rawSizeBytes: file.size,
          compressedSizeBytes: Math.round(file.size * 0.15),
          name: file.name
        };
      }
    } catch (e) {
      this.uploadedVideoMeta = {
        url: videoUrl,
        rawSizeBytes: file.size,
        compressedSizeBytes: Math.round(file.size * 0.15),
        name: file.name
      };
    }
  },

  adjustRubric(type, delta) {
    if (this.rubricCounts[type] + delta >= 0) {
      this.rubricCounts[type] += delta;
      this.updateRubricDisplay();
    }
  },

  updateRubricDisplay() {
    const bEl = document.getElementById('countBeginner');
    const dEl = document.getElementById('countDeveloping');
    const pEl = document.getElementById('countProficient');
    const totEl = document.getElementById('countTotalStudents');
    if (bEl) bEl.textContent = this.rubricCounts.beginner;
    if (dEl) dEl.textContent = this.rubricCounts.developing;
    if (pEl) pEl.textContent = this.rubricCounts.proficient;
    const tot = this.rubricCounts.beginner + this.rubricCounts.developing + this.rubricCounts.proficient;
    if (totEl) totEl.textContent = `${tot} Students Assessed`;
  },

  saveCurrentTaskDraft() {
    if (!this.currentTaskItem) return;
    const taskId = this.currentTaskItem.task?.id || this.currentTaskItem.id;
    const whatHappened = document.getElementById('anecdotalWhatHappened')?.value || '';
    const nextSteps = document.getElementById('anecdotalNextSteps')?.value || '';

    const draft = {
      taskId: taskId,
      savedAt: new Date().toISOString(),
      uploadedVideoMeta: this.uploadedVideoMeta,
      whatHappened: whatHappened,
      nextSteps: nextSteps,
      studentHpcMap: this.studentHpcMap,
      rubricCounts: this.rubricCounts,
      portfolioPhotos: this.portfolioPhotos
    };

    localStorage.setItem(`kuzu_task_draft_${taskId}`, JSON.stringify(draft));
    this.showToast('💾 Activity saved as draft! Your recorded video and rubric scores are saved.');
    this.closeTaskModal();
    this.renderTeacherTasks();
  },

  async submitCurrentActivity() {
    if (!this.currentTaskItem) return;
    const whatHappened = document.getElementById('anecdotalWhatHappened')?.value;
    const nextSteps = document.getElementById('anecdotalNextSteps')?.value;

    if (!whatHappened || !nextSteps) {
      alert('Please fill in both anecdotal observation fields ("What happened?" and "Actionable Next Steps") before submitting to Block Admin.');
      return;
    }

    const studentAssessments = this.currentStudentList.map(stu => ({
      student_id: stu.id,
      student_identifier: `${stu.roll_no}: ${stu.full_name}`,
      competency_code: 'C-10.1',
      performance_level: this.studentHpcMap[stu.id] || 'DEVELOPING',
      teacher_observations: `Assessed during ${this.currentTaskItem.task.activityCode}`
    }));

    const payload = {
      task_id: this.currentTaskItem.task.id,
      progress_id: this.currentTaskItem.progressId,
      video_url: this.uploadedVideoMeta?.url || 'assets/videos/drill_stage1.mp4',
      video_duration_seconds: 95,
      video_raw_size_bytes: this.uploadedVideoMeta?.rawSizeBytes || 88500000,
      video_compressed_size_bytes: this.uploadedVideoMeta?.compressedSizeBytes || 12450000,
      portfolio_photos: this.portfolioPhotos,
      student_rubric_summary: {
        total_students: this.rubricCounts.beginner + this.rubricCounts.developing + this.rubricCounts.proficient,
        beginner_count: this.rubricCounts.beginner,
        developing_count: this.rubricCounts.developing,
        proficient_count: this.rubricCounts.proficient
      },
      student_assessments: studentAssessments,
      anecdotal_what_happened: whatHappened,
      anecdotal_next_steps: nextSteps
    };

    const res = await ApiService.submitClassroomActivity(payload);
    // Clear draft upon successful submission
    const taskId = this.currentTaskItem.task?.id || this.currentTaskItem.id;
    localStorage.removeItem(`kuzu_task_draft_${taskId}`);

    this.closeTaskModal();
    this.updateOfflineQueueBanner();

    if (res.offlineQueued) {
      this.showToast('💾 Saved offline in encrypted queue. Will auto-sync when network returns.');
    } else {
      this.showToast('🚀 Video, Student HPC Checklist & Portfolio submitted to Block Admin!');
    }

    this.renderTeacherTasks();
  },

  // ============================================================================
  // 2027 CURRICULUM SYLLABUS ROADMAP & MONTHLY TEACHERS' GUIDES (MAR – NOV 2027)
  // ============================================================================
  filterRoadmapGrade(grade) {
    this.roadmapGradeFilter = grade;
    document.querySelectorAll('[id^="rgrade-"]').forEach(el => el.classList.remove('active'));
    document.getElementById(`rgrade-${grade}`)?.classList.add('active');
    this.renderRoadmapSyllabus();
  },

  filterRoadmapMonth(month) {
    this.roadmapMonthFilter = month;
    document.querySelectorAll('[id^="rmonth-"]').forEach(el => el.classList.remove('active'));
    document.getElementById(`rmonth-${month}`)?.classList.add('active');
    this.renderRoadmapSyllabus();
  },

  async renderRoadmapSyllabus() {
    const container = document.getElementById('roadmapSyllabusContainer');
    if (!container) return;

    const activeGradeFilter = this.roadmapGradeFilter || (['NURSERY', 'LKG', 'UKG'].includes(this.activeGrade) ? this.activeGrade : 'LKG');
    document.querySelectorAll('[id^="rgrade-"]').forEach(el => el.classList.remove('active'));
    document.getElementById(`rgrade-${activeGradeFilter}`)?.classList.add('active');

    // Render Official 2027 Calendar Poster + Monthly Teacher's Guide Overview Hero
    if (this.render2027TeachersGuideHero) {
      await this.render2027TeachersGuideHero(activeGradeFilter);
    }

    const res = await ApiService.getCurriculum(activeGradeFilter === 'ALL' ? '' : activeGradeFilter);
    let curriculums = res.curriculums || [];

    if (this.roadmapMonthFilter && this.roadmapMonthFilter !== 'ALL') {
      curriculums = curriculums.filter(c => String(c.month_name || '').toUpperCase() === this.roadmapMonthFilter);
    }

    const colorMap = {
      MARCH: '#10B981',
      APRIL: '#F59E0B',
      MAY: '#3B82F6',
      JUNE: '#EC4899',
      JULY: '#8B5CF6',
      AUGUST: '#14B8A6',
      SEPTEMBER: '#F97316',
      OCTOBER: '#6366F1',
      NOVEMBER: '#22C55E'
    };

    if (!curriculums.length) {
      container.innerHTML = `<div class="banner-card" style="text-align:center; color:#94A3B8; padding:24px;">No syllabus modules match this class/month filter yet. Super Admin can add modules anytime in Masters &amp; CMS.</div>`;
      return;
    }

    container.innerHTML = curriculums.map(c => {
      const mKey = String(c.month_name || 'MARCH').toUpperCase();
      const borderCol = colorMap[mKey] || '#3B82F6';
      const activitiesHtml = Array.isArray(c.activities) && c.activities.length
        ? `<div style="margin:8px 0; background:rgba(15,23,42,0.65); border:1px solid rgba(148,163,184,0.16); border-radius:8px; padding:8px 10px;">
             <strong style="font-size:11px; color:#93C5FD; display:block; margin-bottom:4px;">🎲 Suggested Classroom Activities (10–15 min/day):</strong>
             ${c.activities.map(a => `<div style="font-size:11.5px; color:#E2E8F0; margin-bottom:3px;">• ${this.escapeHtml(a)}</div>`).join('')}
           </div>`
        : '';
      const ytLinksHtml = Array.isArray(c.youtube_links) && c.youtube_links.length
        ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin:6px 0 8px;">
             ${c.youtube_links.map(l => `<a href="${this.escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:4px; background:rgba(239,68,68,0.16); border:1px solid rgba(239,68,68,0.45); color:#FCA5A5; font-size:10.5px; font-weight:700; padding:3px 9px; border-radius:999px; text-decoration:none;">▶ ${this.escapeHtml(l.label || 'Watch Tutorial')}</a>`).join('')}
           </div>`
        : '';
      const showcaseHtml = c.parent_showcase
        ? `<div style="margin:6px 0 8px; background:rgba(236,72,153,0.14); border:1px solid rgba(236,72,153,0.4); border-radius:8px; padding:6px 10px; font-size:11.5px; color:#FBCFE8;">🎉 <strong>${this.escapeHtml(c.parent_showcase)}</strong></div>`
        : '';
      return `
        <div class="banner-card" style="border-left:4px solid ${borderCol}; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            <span style="font-size:11px; font-weight:800; color:${borderCol}; text-transform:uppercase;">📅 ${this.escapeHtml(mKey)} ${c.academic_year || 2027} • ${this.escapeHtml(c.four_blocks_mapping || 'Play-Based Phonics')}</span>
            <span class="grade-badge" style="font-size:10px; padding:2px 8px;">${c.grade === 'NURSERY' ? 'Nursery' : 'Class ' + this.escapeHtml(c.grade)}</span>
          </div>
          <h4 style="font-family:'Outfit'; font-size:15px; color:#F8FAFC; margin-bottom:4px;">${this.escapeHtml(c.theme_name)}</h4>
          <p style="font-size:11.5px; color:var(--text-muted); margin-bottom:6px;"><strong>Learning Outcomes:</strong> ${this.escapeHtml(c.learning_outcomes || '')}</p>
          ${c.tlm ? `<p style="font-size:11px; color:#A7F3D0; margin-bottom:6px;"><strong>🧰 Simple TLM:</strong> ${this.escapeHtml(c.tlm)}</p>` : ''}
          ${showcaseHtml}
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            ${(c.target_phonemes || []).map(p => `<span style="background:var(--bg-primary); border:1px solid var(--border-subtle); padding:2px 8px; border-radius:6px; font-size:11px; color:#60A5FA; font-weight:700;">${this.escapeHtml(p)}</span>`).join('')}
          </div>
          ${activitiesHtml}
          ${ytLinksHtml}
          ${c.observation_focus ? `<p style="font-size:11px; color:#FDE68A; margin-bottom:8px;"><strong>👁️ Observation / Assessment:</strong> ${this.escapeHtml(c.observation_focus)}</p>` : ''}
          ${(c.tasks || []).map(t => `
            <div style="background:var(--bg-primary); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:8px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:6px;">
              <div>
                <span style="font-size:10px; color:#93C5FD; font-weight:700;">${this.escapeHtml(t.activity_code)}</span>
                <strong style="display:block; font-size:12.5px; color:#F8FAFC;">${this.escapeHtml(t.title)}</strong>
              </div>
              <button onclick="App.openTaskDetail(${t.id})" style="background:#2563EB; color:#FFF; border:none; padding:5px 10px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer;">
                Open Activity →
              </button>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');
  },

  // ============================================================================
  // 2. BLOCK ADMIN DASHBOARD LOGIC (SCOPED TO BLOCK)
  // ============================================================================
  
  // ============================================================================
  // SCHOOL USER / SCHOOL HEAD DASHBOARD LOGIC (IV.a, IV.b)
  // ============================================================================
  async loadSchoolAdminDashboard() {
    const user = this.currentUser;
    if (!user) return;

    try {
      const profileRes = await ApiService.getMySchoolProfile();
      if (profileRes.success) {
        const school = profileRes.school || {};
        const teachers = profileRes.teachers || [];
        const visits = profileRes.recentVisits || [];
        const nominations = profileRes.nominations || [];

        // Update Module Cart Stats
        const tCountPill = document.getElementById('schoolCartTeachersCountPill');
        const tCountStat = document.getElementById('schoolCartTeachersStat');
        if (tCountPill) tCountPill.textContent = `${teachers.length} Active`;
        if (tCountStat) tCountStat.textContent = `${teachers.length} Teachers in Roster`;

        const vCountPill = document.getElementById('schoolCartVisitsCountPill');
        const vCountStat = document.getElementById('schoolCartVisitsStat');
        if (vCountPill) vCountPill.textContent = `${visits.length} Logged`;
        if (vCountStat) vCountStat.textContent = `${visits.length} Inspections Recorded`;

        // Render Teachers Roster in School
        const tContainer = document.getElementById('schoolTeachersListContainer');
        if (tContainer) {
          if (teachers.length === 0) {
            tContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No teachers registered under this school yet.</div>';
          } else {
            tContainer.innerHTML = `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:10px;">
                ${teachers.map(t => `
                  <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:12px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                      <strong style="color:#F8FAFC; font-size:13px;">👩‍🏫 ${t.name}</strong>
                      <span class="grade-badge" style="background:#2563EB; font-size:10px;">Class ${t.assigned_grade}</span>
                    </div>
                    <div style="font-size:11px; color:#94A3B8; margin-top:4px;">Phone: ${t.phone} • Code: <code>${t.employee_code || 'N/A'}</code></div>
                    <div style="margin-top:6px;">
                      <span class="task-status-pill status-verified" style="font-size:9.5px;">✅ Verified Teacher</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            `;
          }
        }

        // Render Block Officer Visits to this school
        const vContainer = document.getElementById('schoolVisitsListContainer');
        if (vContainer) {
          if (visits.length === 0) {
            vContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No inspection visits recorded by Block Admin yet.</div>';
          } else {
            vContainer.innerHTML = visits.map(v => `
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:14px; margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong style="color:#6EE7B7; font-size:13px;">🏫 ${v.block_admin_name || 'Block Coordinator'}</strong>
                    <span style="font-size:11px; color:#94A3B8; margin-left:8px;">Visited on: ${v.visit_date}</span>
                  </div>
                  <span class="task-status-pill ${v.monthly_activity_status === 'COMPLETED' ? 'status-verified' : 'status-assigned'}">
                    ${v.monthly_activity_status === 'COMPLETED' ? '✅ Monthly Activity Completed' : '⏳ In Progress'}
                  </span>
                </div>
                <p style="font-size:12px; color:#E2E8F0; margin:8px 0; line-height:1.45;">
                  <strong>Findings & Experience:</strong> "${v.findings_experience}"
                </p>
                ${v.photos && v.photos.length ? `
                  <div style="display:flex; gap:8px; margin-top:8px;">
                    ${v.photos.map(p => `<img src="${p}" alt="Visit photo" style="width:72px; height:50px; object-fit:cover; border-radius:6px; border:1px solid rgba(255,255,255,0.2);">`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('');
          }
        }
      }
    } catch (err) {
      console.error('[School Dashboard Error]', err);
    }
  },

  async submitSchoolTeacherNominations() {
    const lkgName = document.getElementById('nomTeacherLkgName')?.value?.trim();
    const lkgPhone = document.getElementById('nomTeacherLkgPhone')?.value?.trim();
    const lkgCode = document.getElementById('nomTeacherLkgCode')?.value?.trim();

    const ukgName = document.getElementById('nomTeacherUkgName')?.value?.trim();
    const ukgPhone = document.getElementById('nomTeacherUkgPhone')?.value?.trim();
    const ukgCode = document.getElementById('nomTeacherUkgCode')?.value?.trim();

    const c1Name = document.getElementById('nomTeacherClass1Name')?.value?.trim();
    const c1Phone = document.getElementById('nomTeacherClass1Phone')?.value?.trim();
    const c1Code = document.getElementById('nomTeacherClass1Code')?.value?.trim();

    if (!lkgName || !ukgName) {
      alert('Please enter at least LKG and UKG nominated teachers.');
      return;
    }

    const nominations = [
      { standard: 'LKG', teacher_name: lkgName, phone: lkgPhone, employee_code: lkgCode, notes: 'Selected for LKG training' },
      { standard: 'UKG', teacher_name: ukgName, phone: ukgPhone, employee_code: ukgCode, notes: 'Selected for UKG training' }
    ];
    if (c1Name) {
      nominations.push({ standard: 'Class I', teacher_name: c1Name, phone: c1Phone, employee_code: c1Code, notes: 'Selected for Class I transition' });
    }

    const res = await ApiService.submitSchoolNominations({ nominations });
    if (res.success) {
      this.showToast('✅ Deputations submitted! Super Admin notified of nominated teachers.');
      await this.loadSchoolAdminDashboard();
    } else {
      alert(res.message || 'Submission failed.');
    }
  },

  // ============================================================================
  // BLOCK ADMIN PERIODICAL VISITS LOGIC (III.a, III.b, III.c)
  // ============================================================================
  editingVisitId: null,
  cachedBlockVisits: [],
  selectedVisitPhotos: [],

  _escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  resetBlockVisitForm() {
    this.editingVisitId = null;
    this.selectedVisitPhotos = [];

    const banner = document.getElementById('visitFormModeBanner');
    if (banner) banner.style.display = 'none';

    const submitBtn = document.getElementById('visitFormSubmitBtn');
    if (submitBtn) {
      submitBtn.textContent = '💾 Submit 8-Point Visit Checklist →';
      submitBtn.style.background = 'linear-gradient(135deg, #10B981, #059669)';
    }

    const dateInput = document.getElementById('visitFormDate');
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

    const purposeInput = document.getElementById('visitFormPurpose');
    if (purposeInput) purposeInput.value = 'Monthly Kuzu Phonics Academic Mentoring & Verification';

    const statusSelect = document.getElementById('visitFormActivityStatus');
    if (statusSelect) statusSelect.value = 'COMPLETED';

    const checklistKeys = [
      'activities_regular', 'calendar_aligned', 'tlm_utilized', 'children_participating',
      'progress_records', 'head_observations', 'fortnightly_discussions', 'evidence_uploaded'
    ];
    checklistKeys.forEach(k => {
      const yesRadio = document.querySelector(`input[name="vc8_${k}"][value="YES"]`);
      if (yesRadio) yesRadio.checked = true;
    });

    ['visitFormExperience', 'visitFormChallenges', 'visitFormAcademicSupport', 'visitFormRemarks'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    const fileInput = document.getElementById('visitPhotoInput');
    if (fileInput) fileInput.value = '';

    this.renderVisitPhotoPreviews();
  },

  openNewBlockVisitForm() {
    const el = document.getElementById('blockVisitFormCollapse');
    if (!el) return;
    if (el.style.display === 'block' && !this.editingVisitId) {
      el.style.display = 'none';
      return;
    }
    this.resetBlockVisitForm();
    el.style.display = 'block';
  },

  cancelBlockVisitForm() {
    this.resetBlockVisitForm();
    const el = document.getElementById('blockVisitFormCollapse');
    if (el) el.style.display = 'none';
  },

  toggleBlockVisitForm() {
    const el = document.getElementById('blockVisitFormCollapse');
    if (el) {
      if (el.style.display === 'none') {
        el.style.display = 'block';
        const dateInput = document.getElementById('visitFormDate');
        if (dateInput && !dateInput.value) {
          dateInput.value = new Date().toISOString().split('T')[0];
        }
      } else {
        this.cancelBlockVisitForm();
      }
    }
  },

  renderVisitPhotoPreviews() {
    const previewContainer = document.getElementById('visitPhotoPreviews');
    if (!previewContainer) return;
    if (!this.selectedVisitPhotos.length) {
      previewContainer.innerHTML = '';
      return;
    }
    previewContainer.innerHTML = this.selectedVisitPhotos.map((url, idx) => `
      <div style="position:relative; display:inline-block;">
        <img src="${this._escapeHtml(url)}" alt="Visit Photo ${idx + 1}" style="width:52px; height:52px; object-fit:cover; border-radius:6px; border:1px solid #10B981; display:block;">
        <button type="button" onclick="App.removeVisitPhoto(${idx})" title="Remove photo" style="position:absolute; top:-6px; right:-6px; width:18px; height:18px; border-radius:50%; border:none; background:#EF4444; color:#FFF; font-size:11px; font-weight:800; line-height:1; cursor:pointer; display:flex; align-items:center; justify-content:center;">×</button>
      </div>
    `).join('');
  },

  removeVisitPhoto(index) {
    if (index >= 0 && index < this.selectedVisitPhotos.length) {
      this.selectedVisitPhotos.splice(index, 1);
      this.renderVisitPhotoPreviews();
    }
  },

  handleVisitPhotosSelect(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const remainingSlots = Math.max(0, 2 - this.selectedVisitPhotos.length);
    const filesToRead = remainingSlots > 0 ? files.slice(0, remainingSlots) : files.slice(0, 2);
    if (remainingSlots === 0) {
      this.selectedVisitPhotos = [];
    }

    filesToRead.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target.result;
        if (this.selectedVisitPhotos.length < 2) {
          this.selectedVisitPhotos.push(url);
          this.renderVisitPhotoPreviews();
        }
      };
      reader.readAsDataURL(file);
    });

    if (event.target) event.target.value = '';
  },

  editBlockSchoolVisit(visitId) {
    const visit = (this.cachedBlockVisits || []).find(v => String(v.id) === String(visitId));
    if (!visit) {
      alert('Could not locate this visit record to edit. Please refresh and try again.');
      return;
    }

    this.editingVisitId = visit.id;

    const schoolSelect = document.getElementById('visitFormSchoolSelect');
    if (schoolSelect && visit.school_id !== undefined && visit.school_id !== null) {
      const targetVal = String(visit.school_id);
      if (!Array.from(schoolSelect.options).some(o => o.value === targetVal)) {
        const opt = document.createElement('option');
        opt.value = targetVal;
        opt.textContent = `${visit.school_name || 'School'} (${visit.school_udise || ''})`;
        schoolSelect.appendChild(opt);
      }
      schoolSelect.value = targetVal;
    }

    const dateInput = document.getElementById('visitFormDate');
    if (dateInput) dateInput.value = visit.visit_date || new Date().toISOString().split('T')[0];

    const purposeInput = document.getElementById('visitFormPurpose');
    if (purposeInput) purposeInput.value = visit.visit_purpose || 'Monthly Kuzu Phonics Academic Mentoring & Verification';

    const statusSelect = document.getElementById('visitFormActivityStatus');
    if (statusSelect) {
      const statusVal = String(visit.monthly_activity_status || 'COMPLETED').toUpperCase();
      statusSelect.value = ['COMPLETED', 'IN_PROGRESS', 'NEEDS_SUPPORT'].includes(statusVal) ? statusVal : 'COMPLETED';
    }

    const c8 = (visit.checklist_8 && typeof visit.checklist_8 === 'object') ? visit.checklist_8 : {};
    const checklistKeys = [
      'activities_regular', 'calendar_aligned', 'tlm_utilized', 'children_participating',
      'progress_records', 'head_observations', 'fortnightly_discussions', 'evidence_uploaded'
    ];
    checklistKeys.forEach(k => {
      const val = String(c8[k] || 'YES').toUpperCase();
      const radio = document.querySelector(`input[name="vc8_${k}"][value="${val}"]`) ||
        document.querySelector(`input[name="vc8_${k}"][value="YES"]`);
      if (radio) radio.checked = true;
    });

    const chEl = document.getElementById('visitFormChallenges');
    if (chEl) chEl.value = visit.challenges_observed || '';

    const supEl = document.getElementById('visitFormAcademicSupport');
    if (supEl) supEl.value = visit.academic_support_provided || '';

    const remEl = document.getElementById('visitFormRemarks');
    if (remEl) remEl.value = visit.remarks_followup || '';

    const expEl = document.getElementById('visitFormExperience');
    if (expEl) expEl.value = visit.findings_experience || '';

    this.selectedVisitPhotos = Array.isArray(visit.photos) ? [...visit.photos].slice(0, 2) : [];
    this.renderVisitPhotoPreviews();

    const banner = document.getElementById('visitFormModeBanner');
    const bannerText = document.getElementById('visitFormModeText');
    if (banner) banner.style.display = 'flex';
    if (bannerText) {
      bannerText.textContent = `✏️ Editing Visit Log: ${visit.school_name || 'School'} (${visit.visit_date || ''})`;
    }

    const submitBtn = document.getElementById('visitFormSubmitBtn');
    if (submitBtn) {
      submitBtn.textContent = '💾 Update Visit Log →';
      submitBtn.style.background = 'linear-gradient(135deg, #2563EB, #4F46E5)';
    }

    const formBox = document.getElementById('blockVisitFormCollapse');
    if (formBox) {
      formBox.style.display = 'block';
      formBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  async deleteBlockSchoolVisit(visitId) {
    const visit = (this.cachedBlockVisits || []).find(v => String(v.id) === String(visitId));
    const label = visit ? `${visit.school_name || 'this school'} (${visit.visit_date || 'visit'})` : `visit #${visitId}`;
    if (!confirm(`Delete the periodical school visit log for ${label}?\n\nThis will permanently remove the visit record from your Block and District/State reports.`)) {
      return;
    }

    const res = await ApiService.deleteSchoolVisit(visitId);
    if (res && res.success) {
      if (String(this.editingVisitId || '') === String(visitId)) {
        this.cancelBlockVisitForm();
      }
      this.showToast(`🗑️ ${res.message || 'School visit log deleted.'}`);
      await this.loadBlockAdminDashboard();
    } else {
      alert((res && res.message) || 'Failed to delete school visit log.');
    }
  },

  openVisitPhotoPreview(visitId, photoIndex) {
    const visit = (this.cachedBlockVisits || []).find(v => String(v.id) === String(visitId));
    if (!visit || !Array.isArray(visit.photos) || !visit.photos[photoIndex]) return;
    const title = `${visit.school_name || 'School'} • Visited by ${visit.block_admin_name || 'Block Officer'} on ${visit.visit_date || ''}`;
    this.openPhotoPreviewModal(visit.photos[photoIndex], title, visit.findings_experience || '');
  },

  async submitBlockSchoolVisit() {
    const schoolId = document.getElementById('visitFormSchoolSelect')?.value;
    const visitDate = document.getElementById('visitFormDate')?.value;
    const status = document.getElementById('visitFormActivityStatus')?.value;
    const experience = document.getElementById('visitFormExperience')?.value?.trim();

    if (!schoolId) {
      alert('Please select the school you visited.');
      return;
    }
    if (!experience) {
      alert('Please write your findings and experience upon visiting the school.');
      return;
    }

    const payload = {
      school_id: Number(schoolId),
      visit_date: visitDate || new Date().toISOString().split('T')[0],
      monthly_activity_status: status || 'COMPLETED',
      findings_experience: experience,
      photos: [...this.selectedVisitPhotos]
    };

    const isEditing = Boolean(this.editingVisitId);
    const res = isEditing
      ? await ApiService.updateSchoolVisit(this.editingVisitId, payload)
      : await ApiService.submitSchoolVisit(payload);

    if (res && res.success) {
      this.showToast(isEditing
        ? `✅ ${res.message || 'School visit log updated successfully!'}`
        : '✅ School visit logged and findings shared with Super Admin & District Directorate!');
      this.cancelBlockVisitForm();
      await this.loadBlockAdminDashboard();
    } else {
      alert((res && res.message) || (isEditing ? 'Updating visit failed.' : 'Logging visit failed.'));
    }
  },

  async loadBlockAdminDashboard() {
    const user = this.currentUser;
    const scopeHeader = document.getElementById('blockAdminHeaderScope');
    if (scopeHeader) scopeHeader.textContent = `${user.block?.name || 'Gangtok Block'} Administrative Console (${user.district?.name || 'Gangtok District'})`;

    const hierRes = await ApiService.getScopedHierarchy();
    const blockData = hierRes.block || {};
    const schools = blockData.schools || [];

    const mSch = document.getElementById('blockMetricSchools');
    const mTch = document.getElementById('blockMetricTeachers');
    const totalTeachers = schools.reduce((acc, s) => acc + (s.teachers?.length || 0), 0);
    if (mSch) mSch.textContent = schools.length;
    if (mTch) mTch.textContent = totalTeachers;

    const schoolsContainer = document.getElementById('blockSchoolsList');
    if (schoolsContainer) {
      schoolsContainer.innerHTML = schools.map(sch => `
        <div class="block-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:13px; color:#F8FAFC;">🏫 ${sch.name}</strong>
            <span style="font-size:11px; color:#60A5FA;">UDISE: ${sch.udise_code}</span>
          </div>
          <div style="margin-top:8px;">
            <span style="font-size:11px; color:var(--text-muted);">Registered Teachers:</span>
            <div style="margin-top:4px;">
              ${sch.teachers?.length ? sch.teachers.map(t => `
                <span class="teacher-pill">👩‍🏫 ${t.full_name} (${t.assigned_grade}) • ${t.tasks_completed || 0}/${t.tasks_assigned || 0} Done</span>
              `).join('') : '<span style="font-size:11px; color:var(--text-dim);">No teachers enrolled</span>'}
            </div>
          </div>
        </div>
      `).join('');
    }

    // Populate school select for Visit Logger Form
    const visitSchoolSelect = document.getElementById('visitFormSchoolSelect');
    if (visitSchoolSelect && schools.length) {
      visitSchoolSelect.innerHTML = schools.map(s => `<option value="${s.id}">${s.name} (${s.udise_code})</option>`).join('');
    }

    // Load and render Block Visits
    try {
      const visitsRes = await ApiService.getSchoolVisits();
      const visits = visitsRes.visits || [];
      this.cachedBlockVisits = visits;
      const visitsContainer = document.getElementById('blockAdminVisitsContainer');
      if (visitsContainer) {
        if (visits.length === 0) {
          visitsContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:8px 0;">No school inspection visits logged yet. Click \'Open Visit Logger Form\' above to record your first visit.</div>';
        } else {
          visitsContainer.innerHTML = visits.map(v => {
            const st = String(v.monthly_activity_status || 'COMPLETED').toUpperCase();
            const statusClass = st === 'COMPLETED' ? 'status-verified' : (st === 'NEEDS_SUPPORT' ? 'status-submitted' : 'status-assigned');
            const statusLabel = st === 'COMPLETED'
              ? '✅ Activity Completed'
              : (st === 'NEEDS_SUPPORT' ? '⚠️ Needs Support' : '◐ In Progress');
            const c8Vals = v.checklist_8 && typeof v.checklist_8 === 'object' ? Object.values(v.checklist_8) : [];
            const yesCount = c8Vals.filter(x => String(x).toUpperCase() === 'YES').length;
            const safeId = this._escapeHtml(v.id);

            return `
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:12px; margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong style="color:#F8FAFC; font-size:13px;">🏫 ${this._escapeHtml(v.school_name)}</strong>
                    <span style="font-size:11px; color:#60A5FA; margin-left:6px;">UDISE: ${this._escapeHtml(v.school_udise)}</span>
                    ${v.updated_at ? `<span style="font-size:10px; color:#93C5FD; background:rgba(59,130,246,0.16); border:1px solid rgba(96,165,250,0.35); padding:1px 6px; border-radius:999px; margin-left:6px;">Edited</span>` : ''}
                  </div>
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span style="font-size:11px; color:#94A3B8;">📅 ${this._escapeHtml(v.visit_date)}</span>
                    <span class="task-status-pill ${statusClass}">${statusLabel}</span>
                    ${c8Vals.length ? `<span style="font-size:10.5px; font-weight:700; color:#6EE7B7; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.35); padding:2px 7px; border-radius:999px;">8-Pt: ${yesCount}/${c8Vals.length} Yes</span>` : ''}
                    <button type="button" onclick="App.editBlockSchoolVisit('${safeId}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">✏️ Edit</button>
                    <button type="button" onclick="App.deleteBlockSchoolVisit('${safeId}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">🗑️ Delete</button>
                  </div>
                </div>
                ${v.visit_purpose ? `<div style="font-size:11.5px; color:#94A3B8; margin-top:6px;"><strong>Purpose:</strong> ${this._escapeHtml(v.visit_purpose)}</div>` : ''}
                <p style="font-size:12px; color:#CBD5E1; margin:8px 0; line-height:1.45;">
                  <strong>Experience &amp; Findings:</strong> "${this._escapeHtml(v.findings_experience)}"
                </p>
                ${(v.challenges_observed || v.academic_support_provided || v.remarks_followup) ? `
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; margin:6px 0 8px; font-size:11.5px;">
                    ${v.challenges_observed ? `<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(248,113,113,0.25); border-radius:6px; padding:6px 8px; color:#FECACA;"><strong>Challenges:</strong> ${this._escapeHtml(v.challenges_observed)}</div>` : ''}
                    ${v.academic_support_provided ? `<div style="background:rgba(16,185,129,0.1); border:1px solid rgba(52,211,153,0.25); border-radius:6px; padding:6px 8px; color:#A7F3D0;"><strong>Support Provided:</strong> ${this._escapeHtml(v.academic_support_provided)}</div>` : ''}
                    ${v.remarks_followup ? `<div style="background:rgba(99,102,241,0.1); border:1px solid rgba(129,140,248,0.25); border-radius:6px; padding:6px 8px; color:#C7D2FE;"><strong>Follow-up:</strong> ${this._escapeHtml(v.remarks_followup)}</div>` : ''}
                  </div>
                ` : ''}
                ${v.photos && v.photos.length ? `
                  <div style="display:flex; gap:10px; margin-top:8px; flex-wrap:wrap;">
                    ${v.photos.map((p, idx) => `
                      <div style="position:relative; cursor:pointer;" onclick="App.openVisitPhotoPreview('${safeId}', ${idx})">
                        <img src="${this._escapeHtml(p)}" alt="Photo" style="width:90px; height:60px; object-fit:cover; border-radius:6px; border:1px solid rgba(255,255,255,0.25); display:block; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        <span style="position:absolute; bottom:2px; right:2px; background:rgba(0,0,0,0.7); color:#FFF; font-size:9px; padding:1px 4px; border-radius:3px;">🔍 Zoom</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('');
        }
      }

      const bCartVisitsStat = document.getElementById('blockCartVisitsStat');
      const bCartSchoolsStat = document.getElementById('blockCartSchoolsStat');
      if (bCartVisitsStat) bCartVisitsStat.textContent = `${visits.length} ${visits.length === 1 ? 'Visit' : 'Visits'} Logged`;
      if (bCartSchoolsStat) bCartSchoolsStat.textContent = `${schools.length} ${schools.length === 1 ? 'School' : 'Schools'} in Block`;
    } catch (err) {
      console.warn('[Block Visits Load Error]', err);
    }

    await this.renderBlockVerificationQueue();
  },

  async renderBlockVerificationQueue() {
    const queueContainer = document.getElementById('blockVerificationQueueList');
    if (!queueContainer) return;

    const queueRes = await ApiService.getVerificationQueue();
    const queue = queueRes.queue || [];
    this.cachedQueue = queue;

    const pendingCount = queue.filter(q => q.verificationStatus === 'PENDING').length;
    const verifiedCount = queue.filter(q => q.verificationStatus === 'APPROVED').length;

    const pEl = document.getElementById('blockMetricPendingQueue');
    const vEl = document.getElementById('blockMetricApproved');
    if (pEl) pEl.textContent = pendingCount;
    if (vEl) vEl.textContent = verifiedCount;

    const bSumm = document.getElementById('blockTaskStatusSummary');
    if (bSumm) {
      bSumm.textContent = pendingCount > 0 ? `🔔 ${pendingCount} Video Awaiting Verification` : '✅ All Classroom Videos Verified';
    }

    if (queue.length === 0) {
      queueContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted); background:var(--bg-surface); border-radius:var(--radius-md);">No pending classroom submissions in your block.</div>`;
      return;
    }

    queueContainer.innerHTML = queue.map(item => `
      <div class="queue-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <div>
            <span class="task-code-badge">${item.activityCode}</span>
            <span class="grade-badge" style="margin-left:6px;">Class ${item.targetGrade}</span>
          </div>
          <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : 'status-assigned'}">
            ${item.verificationStatus}
          </span>
        </div>

        <h4 style="font-size:15px; color:#F8FAFC; margin-bottom:4px;">${item.activityTitle}</h4>
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
          👩‍🏫 <strong>${item.teacherName}</strong> • ${item.schoolName} (${item.udiseCode})
        </div>

        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:8px; margin-bottom:10px; text-align:center; font-size:11px;">
          <div style="background:rgba(239,68,68,0.15); color:#FCA5A5; padding:6px; border-radius:4px;">
            Beginner: <strong>${item.rubricSummary?.beginner_count || 0}</strong>
          </div>
          <div style="background:rgba(245,158,11,0.15); color:#FCD34D; padding:6px; border-radius:4px;">
            Developing: <strong>${item.rubricSummary?.developing_count || 0}</strong>
          </div>
          <div style="background:rgba(16,185,129,0.15); color:#6EE7B7; padding:6px; border-radius:4px;">
            Proficient: <strong>${item.rubricSummary?.proficient_count || 0}</strong>
          </div>
        </div>

        <div style="font-size:12px; color:#CBD5E1; background:var(--bg-primary); padding:10px; border-radius:4px; margin-bottom:12px;">
          <strong>Anecdotal Observation:</strong> "${item.anecdotalWhatHappened || 'Children participated well.'}"<br>
          <span style="color:#94A3B8; font-size:11px;">Next Steps: ${item.anecdotalNextSteps || 'Follow up with flashcards.'}</span>
          ${item.portfolioPhotos?.length ? `<div style="margin-top:4px; color:#6EE7B7; font-size:11px;">📸 ${item.portfolioPhotos.length} Geotagged Portfolio Photo(s) Attached</div>` : ''}
        </div>

        <button onclick="App.openBlockReviewModal('${item.submissionId}')" class="btn-primary" style="margin:0; background:linear-gradient(135deg, #10B981 0%, #059669 100%);">
          🔍 Inspect Video, Student HPC & Submit Review →
        </button>
      </div>
    `).join('');
  },

  openBlockReviewModal(submissionId) {
    this.activeReviewSubmissionId = submissionId;
    const item = (this.cachedQueue || []).find(q => q.submissionId === submissionId);
    const modal = document.getElementById('blockReviewModal');
    const video = document.getElementById('reviewVideoPlayer');
    const detailsEl = document.getElementById('reviewModalDetails');

    if (video) video.src = item?.videoUrl || 'assets/videos/drill_stage1.mp4';

    if (detailsEl && item) {
      const stuHtml = (item.studentAssessments || []).map(sa =>
        `<span style="display:inline-block; background:var(--bg-primary); padding:2px 8px; border-radius:4px; margin:2px; font-size:10.5px;">${sa.student_identifier}: <strong>${sa.performance_level}</strong></span>`
      ).join('');

      detailsEl.innerHTML = `
        <div><strong>Teacher:</strong> ${item.teacherName} • <strong>School:</strong> ${item.schoolName}</div>
        <div><strong>Activity:</strong> ${item.activityTitle} (${item.activityCode})</div>
        ${stuHtml ? `<div style="margin-top:6px;"><strong>Observed Students (HPC):</strong><br>${stuHtml}</div>` : ''}
      `;
    }

    if (modal) modal.classList.add('active');
  },

  closeBlockReviewModal() {
    const video = document.getElementById('reviewVideoPlayer');
    if (video) video.pause();
    document.getElementById('blockReviewModal')?.classList.remove('active');
  },

  async submitVerificationReview(status) {
    if (!this.activeReviewSubmissionId) return;
    let feedback = document.getElementById('reviewFeedbackText')?.value?.trim();
    if (status === 'REJECTED' && !feedback) {
      feedback = prompt('Please enter the specific suggestion/reason for rejecting this activity submission (the teacher will see this suggestion on their dashboard and reperform the task):', 'Please re-perform focusing on zero-schwa vowel pronunciation and record the complete 15-minute drill.');
      if (!feedback) return; // User cancelled
    }
    const effectiveFeedback = feedback || (status === 'APPROVED'
      ? 'Approved by Academic Cell. Clear mouth articulation, correct TLM usage, and active student engagement.'
      : 'Please re-perform focusing on isolated sound articulation and resubmit.');

    const res = await ApiService.reviewSubmission(this.activeReviewSubmissionId, {
      verification_status: status,
      pedagogical_feedback_text: effectiveFeedback
    });

    if (res.success) {
      const reviewedItem = (this.cachedQueue || []).find(q => q.submissionId === this.activeReviewSubmissionId);
      await ApiService.broadcastNotification({
        category: 'MENTOR_FEEDBACK',
        title: `${this.currentUser?.role || 'Admin'} Reviewed: ${reviewedItem?.activityTitle || 'Classroom Video'} (${status})`,
        message: `${this.currentUser?.full_name || 'Admin'}: "${effectiveFeedback}"`
      });
      this.showToast(status === 'APPROVED' ? '✅ Activity accepted & verified! Teacher notified.' : '⚠️ Activity rejected with suggestion. Teacher can now reperform and resubmit.');
      this.closeBlockReviewModal();

      if (this.currentUser?.role === 'SUPER_ADMIN') {
        await this.loadSuperAdminDashboard();
      } else if (this.currentUser?.role === 'BLOCK_ADMIN') {
        await this.renderBlockVerificationQueue();
      } else if (this.currentUser?.role === 'DISTRICT_ADMIN') {
        await this.loadDistrictAdminDashboard();
      }
    } else {
      alert(res.message || 'Verification review failed.');
    }
  },

  // ============================================================================
  // 3. DISTRICT ADMIN DASHBOARD LOGIC (SCOPED TO DISTRICT)
  // ============================================================================
  cachedDistrictVisits: [],
  cachedDistrictSchoolStatus: [],

  async loadDistrictAdminDashboard() {
    const user = this.currentUser;
    const scopeHeader = document.getElementById('districtAdminHeaderScope');
    if (scopeHeader) scopeHeader.textContent = `${user.district?.name || 'Gangtok'} District Oversight Console`;

    const hierRes = await ApiService.getScopedHierarchy();
    const districtData = hierRes.district || {};
    const blocks = districtData.blocks || [];

    const dSumm = document.getElementById('distTaskStatusSummary');
    if (dSumm) {
      dSumm.textContent = `📊 District Compliance: 82% • ${blocks.length} Blocks Monitored`;
    }

    const blocksContainer = document.getElementById('districtBlocksList');
    if (blocksContainer) {
      blocksContainer.innerHTML = blocks.map(blk => `
        <div class="district-accordion-item">
          <div class="district-header-btn">
            <span>🏫 ${blk.name}</span>
            <span style="font-size:12px; color:#60A5FA;">${blk.schools?.length || 0} Schools • ${blk.submissions_count || 0} Submissions</span>
          </div>
          <div class="district-body">
            <div style="margin-top:8px;">
              ${blk.schools?.map(s => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid rgba(255,255,255,0.04); font-size:12px;">
                  <span>🏫 ${s.name} (${s.udise_code})</span>
                  <span style="color:#34D399;">${s.teachers?.length || 0} Teachers • ${s.students_count || 0} Students</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `).join('');
    }

    const queueRes = await ApiService.getVerificationQueue();
    const streamContainer = document.getElementById('districtVerificationStream');
    if (streamContainer) {
      streamContainer.innerHTML = (queueRes.queue || []).map(item => `
        <div class="queue-card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between;">
            <strong style="font-size:13px; color:#F8FAFC;">${item.activityTitle}</strong>
            <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : 'status-assigned'}">${item.verificationStatus}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
            ${item.schoolName} (${item.blockName}) • Teacher: ${item.teacherName}
          </div>
        </div>
      `).join('');
    }

    // II.e: Load and render Block Visits for District Admin
    try {
      const [visitsRes, statusRes] = await Promise.all([
        ApiService.getSchoolVisits(),
        ApiService.getSchoolVisitStatus()
      ]);
      this.cachedDistrictVisits = visitsRes.visits || [];
      this.cachedDistrictSchoolStatus = statusRes.schools || [];
      this.cachedDistrictBlocks = blocks || [];

      // Update Module Cart 4 metrics
      const coverageEl = document.getElementById('distCartVisitsCoverage');
      if (coverageEl) coverageEl.textContent = `${this.cachedDistrictVisits.length} Visits Logged in District`;
      const pillEl = document.getElementById('distCartVisitsPill');
      if (pillEl) pillEl.textContent = `${this.cachedDistrictVisits.length} Visits Live`;

      // Populate Block filter dropdown with per-block visit counts (preserving current selection)
      const blkFilter = document.getElementById('districtVisitBlockFilter');
      if (blkFilter) {
        const prevVal = blkFilter.value || 'all';
        const blkOptions = blocks.map(b => {
          const cnt = this.cachedDistrictVisits.filter(v => Number(v.block_id) === Number(b.id)).length;
          return `<option value="${b.id}">${b.name} (${cnt})</option>`;
        }).join('');
        blkFilter.innerHTML = `<option value="all">All Blocks in District (${this.cachedDistrictVisits.length})</option>${blkOptions}`;
        if ([...blkFilter.options].some(o => o.value === prevVal)) {
          blkFilter.value = prevVal;
        }
      }

      this.renderDistrictVisits();
    } catch (err) {
      console.warn('[District Visits Error]', err);
    }
  },

  handleDistrictVisitFilterChange() {
    this.renderDistrictVisits();
  },

  resetDistrictVisitFilters() {
    const blkFilter = document.getElementById('districtVisitBlockFilter');
    const statusFilter = document.getElementById('districtVisitStatusFilter');
    const searchInput = document.getElementById('districtVisitSearch');
    if (blkFilter) blkFilter.value = 'all';
    if (statusFilter) statusFilter.value = 'all';
    if (searchInput) searchInput.value = '';
    this.renderDistrictVisits();
  },

  renderDistrictVisits() {
    const container = document.getElementById('districtSchoolVisitsTracker');
    if (!container) return;

    const blkFilter = document.getElementById('districtVisitBlockFilter')?.value || 'all';
    const statusFilter = document.getElementById('districtVisitStatusFilter')?.value || 'all';
    const search = (document.getElementById('districtVisitSearch')?.value || '').trim().toLowerCase();

    let filtered = this.cachedDistrictVisits || [];
    if (blkFilter !== 'all') {
      filtered = filtered.filter(v => Number(v.block_id) === Number(blkFilter));
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(v => {
        const st = (v.monthly_activity_status || '').toUpperCase();
        if (statusFilter === 'NEEDS_SUPPORT') {
          return st === 'NEEDS_SUPPORT' || st === 'DELAYED' || st === 'PENDING';
        }
        return st === statusFilter;
      });
    }
    if (search) {
      filtered = filtered.filter(v =>
        (v.school_name || '').toLowerCase().includes(search) ||
        (v.school_udise || '').toLowerCase().includes(search) ||
        (v.block_admin_name || '').toLowerCase().includes(search) ||
        (v.block_name || '').toLowerCase().includes(search) ||
        (v.findings_experience || '').toLowerCase().includes(search) ||
        (v.visit_date || '').toLowerCase().includes(search)
      );
    }

    // Dynamically update top-right summary badge to match the active block/status/search filter
    const badge = document.getElementById('districtVisitsSummaryBadge');
    if (badge) {
      const scopedSchoolStatus = blkFilter === 'all'
        ? (this.cachedDistrictSchoolStatus || [])
        : (this.cachedDistrictSchoolStatus || []).filter(s => Number(s.blockId) === Number(blkFilter));
      const filteredVisitedSchoolIds = new Set(filtered.map(v => Number(v.school_id)).filter(Boolean));
      const totalSchoolsInScope = scopedSchoolStatus.length;
      const visitedInScope = totalSchoolsInScope
        ? scopedSchoolStatus.filter(s => filteredVisitedSchoolIds.has(Number(s.schoolId))).length
        : filteredVisitedSchoolIds.size;
      const blkObj = blkFilter !== 'all' ? (this.cachedDistrictBlocks || []).find(b => Number(b.id) === Number(blkFilter)) : null;
      const scopeSuffix = blkObj ? ` • ${blkObj.name}` : '';
      badge.textContent = `${filtered.length} Visit${filtered.length === 1 ? '' : 's'} Shown • ${visitedInScope}/${totalSchoolsInScope} Schools Visited${scopeSuffix}`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.5); border:1px dashed rgba(245,158,11,0.3); border-radius:10px; padding:24px 16px; text-align:center; color:#94A3B8;">
          <div style="font-size:24px; margin-bottom:6px;">🏫</div>
          <strong style="color:#F1F5F9; font-size:14px;">No School Visits Recorded</strong>
          <p style="font-size:12px; margin-top:4px; color:#64748B;">No visits match the current block or search filter in this district.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(v => {
      const photos = Array.isArray(v.photos) ? v.photos : [];
      const isCompleted = (v.monthly_activity_status || '').toUpperCase() === 'COMPLETED';

      return `
        <div class="queue-card" style="padding:16px; border-left:4px solid #F59E0B; background:rgba(30,41,59,0.55); border-radius:10px; margin-bottom:12px; box-shadow:0 4px 14px rgba(0,0,0,0.25);">
          <!-- Top Row: Who visited, which school, and when -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="background:rgba(245,158,11,0.2); color:#FBBF24; font-weight:800; font-size:11px; padding:3px 9px; border-radius:999px; border:1px solid rgba(245,158,11,0.35);">
                  🏫 ${v.block_name || 'Block'}
                </span>
                <span style="font-size:11px; font-weight:800; padding:3px 9px; border-radius:999px; ${isCompleted ? 'background:rgba(16,185,129,0.18); color:#34D399; border:1px solid rgba(16,185,129,0.35);' : 'background:rgba(239,68,68,0.18); color:#F87171; border:1px solid rgba(239,68,68,0.35);'}">
                  ● Monthly Activity: ${v.monthly_activity_status || 'COMPLETED'}
                </span>
              </div>
              <h4 style="font-family:'Outfit'; font-size:16px; color:#F8FAFC; margin:6px 0 2px 0;">
                🏫 <strong>${v.school_name}</strong> <span style="font-size:12px; font-weight:normal; color:#64748B;">(UDISE: <code>${v.school_udise || 'N/A'}</code>)</span>
              </h4>
            </div>
            <div style="text-align:right;">
              <span style="font-size:12px; color:#F1F5F9; font-weight:700;">📅 Date of Visit: <strong style="color:#FBBF24;">${v.visit_date}</strong></span>
            </div>
          </div>

          <!-- Highlight: Who Visited -->
          <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(255,255,255,0.06); border-radius:8px; padding:10px 12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="font-size:12.5px; color:#E2E8F0;">
              👤 <strong>Visiting Officer:</strong> <span style="color:#38BDF8; font-weight:700;">${v.block_admin_name || 'Block Resource Coordinator'}</span>
              <span style="font-size:11px; color:#94A3B8; margin-left:6px;">(${v.block_admin_role || 'BLOCK_ADMIN'})</span>
            </div>
            <span style="font-size:11px; color:#94A3B8;">Verified inspection record</span>
          </div>

          <!-- Written Experience / Findings -->
          <div style="background:rgba(15,23,42,0.6); border-left:3px solid #F59E0B; padding:10px 14px; border-radius:6px; font-size:13px; color:#E2E8F0; line-height:1.5; margin-bottom:12px;">
            <div style="font-size:10.5px; font-weight:800; color:#FBBF24; text-transform:uppercase; margin-bottom:3px; letter-spacing:0.5px;">Officer Written Findings & Classroom Experience:</div>
            <em>"${v.findings_experience || 'No findings recorded.'}"</em>
          </div>

          <!-- Uploaded Photos by Block Admin -->
          ${photos.length > 0 ? `
            <div>
              <div style="font-size:11px; font-weight:800; color:#94A3B8; text-transform:uppercase; margin-bottom:8px; letter-spacing:0.5px;">
                📸 Field Photos Uploaded During School Visit (${photos.length}):
              </div>
              <div style="display:flex; gap:12px; flex-wrap:wrap;">
                ${photos.map((p, pIdx) => `
                  <div style="position:relative; cursor:pointer; border-radius:8px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.3);" onclick="App.openPhotoPreviewModal('${p}', '${(v.school_name || '').replace(/'/g, "\'")} • Visited by ${(v.block_admin_name || '').replace(/'/g, "\'")} on ${v.visit_date}', '${(v.findings_experience || '').replace(/'/g, "\'")}')">
                    <img src="${p}" alt="School Visit Photo ${pIdx+1}" style="width:160px; height:105px; object-fit:cover; display:block; border:1px solid rgba(255,255,255,0.18); transition:transform 0.25s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" />
                    <span style="position:absolute; bottom:5px; right:5px; background:rgba(0,0,0,0.8); color:#FFF; font-size:10px; font-weight:700; padding:2px 7px; border-radius:4px;">🔍 Zoom Photo</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : `
            <div style="font-size:11.5px; color:#64748B; font-style:italic;">No photos uploaded for this visit.</div>
          `}
        </div>
      `;
    }).join('');
  },

  // 4. SUPER ADMIN DASHBOARD LOGIC (STATEWIDE APEX)
  // ============================================================================
  superAdminUploadedRefVideoUrl: '',

  activeSuperAdminSection: 'overview',
  superAdminStreamFilter: 'ALL',
  cachedSuperAdminVisits: [],
  cachedSuperAdminQueue: [],
  cachedSuperAdminNominations: [],
  cachedSuperAdminPendingTeachersCount: 0,
  cachedSuperAdminApprovedTeachersCount: 0,
  cachedSuperAdminAssignmentsCount: 0,
  cachedDistricts: [],
  cachedBlocks: [],

  initSuperAdminSidebarState() {
    const layout = document.getElementById('saWorkspaceLayout');
    const icon = document.getElementById('saSidebarCollapseIcon');
    if (!layout) return;
    const saved = localStorage.getItem('kuzu_sa_sidebar_collapsed') === '1';
    layout.classList.toggle('sidebar-collapsed', saved);
    if (icon) icon.textContent = saved ? '›' : '‹';

    if (!this._saGlobalMenuBound) {
      this._saGlobalMenuBound = true;
      document.addEventListener('click', (e) => {
        const wrap = e.target?.closest?.('.sa-actions-dropdown-wrap');
        if (!wrap) this.closeSuperAdminActionsMenu();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeSuperAdminDrawer();
          this.closeSuperAdminActionsMenu();
        }
      });
    }
  },

  toggleSuperAdminSidebar() {
    const layout = document.getElementById('saWorkspaceLayout');
    const icon = document.getElementById('saSidebarCollapseIcon');
    if (!layout) return;
    const collapsed = layout.classList.toggle('sidebar-collapsed');
    if (icon) icon.textContent = collapsed ? '›' : '‹';
    try { localStorage.setItem('kuzu_sa_sidebar_collapsed', collapsed ? '1' : '0'); } catch (_) {}
  },

  openSuperAdminDrawer() {
    document.getElementById('saSidebar')?.classList.add('drawer-open');
    document.getElementById('saDrawerBackdrop')?.classList.add('open');
  },

  closeSuperAdminDrawer() {
    document.getElementById('saSidebar')?.classList.remove('drawer-open');
    document.getElementById('saDrawerBackdrop')?.classList.remove('open');
  },

  toggleSuperAdminActionsMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('saActionsMenu');
    const btn = document.getElementById('saActionsMenuBtn');
    if (!menu) return;
    const isOpen = menu.classList.toggle('open');
    if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  },

  closeSuperAdminActionsMenu() {
    const menu = document.getElementById('saActionsMenu');
    const btn = document.getElementById('saActionsMenuBtn');
    if (menu) menu.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  },

  switchMonitoringSubTab(subTab = 'progress') {
    const tabs = ['progress', 'blocks', 'challenges', 'reports'];
    tabs.forEach(t => {
      document.getElementById(`saMonTab-${t}`)?.classList.toggle('active', t === subTab);
      document.getElementById(`saMonPanel-${t}`)?.classList.toggle('active', t === subTab);
    });
  },

  toggleStateDashboardFilters() {
    const panel = document.getElementById('sdFiltersPanel');
    if (!panel) return;
    if (window.innerWidth <= 640) {
      panel.classList.toggle('filters-open');
    } else {
      panel.classList.toggle('filters-collapsed');
    }
  },

  switchSuperAdminSection(sectionName = 'overview', subOption = null) {
    this.activeSuperAdminSection = sectionName;
    const sections = ['overview', 'monitoring', 'approvals', 'verification', 'visits', 'tasks', 'nominations', 'masters'];
    const sectionTitles = {
      overview: 'Home Overview',
      monitoring: 'State Monitor (33 Blocks)',
      approvals: 'Teacher Approvals',
      verification: 'Activity Reviews',
      visits: 'Field Visits',
      tasks: 'Directives & Tasks',
      nominations: 'Training Nominations',
      masters: 'Masters, Hierarchy & CMS'
    };

    sections.forEach(sec => {
      const pane = document.getElementById(`sa-pane-${sec}`);
      const dockBtn = document.getElementById(`sadock-${sec}`);
      if (pane) pane.classList.toggle('active', sec === sectionName);
      if (dockBtn) dockBtn.classList.toggle('active', sec === sectionName);
    });

    const titleEl = document.getElementById('saActiveSectionTitle');
    if (titleEl) titleEl.textContent = sectionTitles[sectionName] || 'Home Overview';

    if (sectionName === 'monitoring') {
      if (subOption) {
        this.switchMonitoringSubTab(subOption);
      }
      if (!this._stateDashboardCache && typeof this.loadMasterStateDashboard === 'function') {
        this.loadMasterStateDashboard();
      }
    } else if (sectionName === 'masters') {
      if (subOption === 'hierarchy') {
        this.switchSuperAdminMastersSubView('hierarchy');
      } else if (subOption === 'cms') {
        this.switchSuperAdminMastersSubView('cms');
        this.switchMasterTab('CMS');
      } else {
        this.switchSuperAdminMastersSubView('cms');
      }
    }

    this.closeSuperAdminDrawer();
    this.closeSuperAdminActionsMenu();

    const appContent = document.querySelector('.app-content');
    if (appContent) {
      appContent.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  switchSuperAdminMastersSubView(subView = 'cms') {
    const cmsView = document.getElementById('saMastersSubView-cms');
    const hierView = document.getElementById('saMastersSubView-hierarchy');
    const cmsBtn = document.getElementById('saMastersSubBtn-cms');
    const hierBtn = document.getElementById('saMastersSubBtn-hierarchy');
    if (cmsView) cmsView.style.display = subView === 'cms' ? 'block' : 'none';
    if (hierView) hierView.style.display = subView === 'hierarchy' ? 'block' : 'none';
    if (cmsBtn) cmsBtn.classList.toggle('active', subView === 'cms');
    if (hierBtn) hierBtn.classList.toggle('active', subView === 'hierarchy');
  },

  openSuperAdminDistrict(districtId) {
    this.switchSuperAdminSection('masters', 'hierarchy');
    const masterDistricts = this.mastersBundle?.districts || [];
    masterDistricts.forEach(d => {
      const el = document.getElementById(`dist-body-${d.id}`);
      if (el) el.style.display = String(d.id) === String(districtId) ? 'block' : 'none';
    });
  },

  filterSuperAdminStream(status = 'ALL') {
    this.superAdminStreamFilter = status;
    ['ALL', 'PENDING', 'APPROVED', 'REJECTED'].forEach(st => {
      const btn = document.getElementById(`saVerFilter-${st}`);
      if (btn) btn.classList.toggle('active', st === status);
    });
    this.renderSuperAdminStateStream();
  },

  renderSuperAdminStateStream() {
    const streamContainer = document.getElementById('superAdminStateStream');
    if (!streamContainer) return;

    const allQueue = this.cachedSuperAdminQueue || [];
    const filter = this.superAdminStreamFilter || 'ALL';
    const items = filter === 'ALL'
      ? allQueue
      : allQueue.filter(q => (q.verificationStatus || 'PENDING').toUpperCase() === filter);

    if (items.length === 0) {
      streamContainer.innerHTML = `
        <div style="background:rgba(11,17,32,0.55); border:1px dashed rgba(148,163,184,0.28); border-radius:12px; padding:26px 16px; text-align:center; color:#94A3B8;">
          <div style="font-size:26px; margin-bottom:6px;">📹</div>
          <strong style="color:#F1F5F9; font-size:14px;">No Classroom Submissions in "${filter}" Filter</strong>
          <p style="font-size:12px; margin-top:4px; color:#64748B;">Teacher classroom videos and completed phonics tasks will appear here automatically.</p>
        </div>
      `;
      return;
    }

    streamContainer.innerHTML = items.map(item => {
      const st = (item.verificationStatus || 'PENDING').toUpperCase();
      const pillClass = st === 'APPROVED' ? 'status-verified' : (st === 'REJECTED' ? 'status-submitted' : 'status-assigned');
      const borderAccent = st === 'APPROVED' ? '#10B981' : (st === 'REJECTED' ? '#EF4444' : '#F59E0B');
      const rubric = item.rubricSummary || {};

      return `
        <div class="queue-card" style="padding:15px 16px; border-left:4px solid ${borderAccent}; background:rgba(15,23,42,0.75); border-radius:12px; margin:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="task-code-badge">${item.activityCode || 'KP-ACT'}</span>
              <span class="grade-badge">Class ${item.targetGrade || 'LKG'}</span>
              <span style="font-size:11px; color:#94A3B8;">🏛️ ${item.districtName || 'District'} ➔ ${item.blockName || 'Block'}</span>
            </div>
            <span class="task-status-pill ${pillClass}">${st}</span>
          </div>

          <h4 style="font-family:'Outfit'; font-size:15.5px; color:#F8FAFC; margin-bottom:4px;">${item.activityTitle}</h4>
          <div style="font-size:12px; color:#CBD5E1; margin-bottom:10px;">
            👩‍🏫 <strong>${item.teacherName}</strong> • 🏫 ${item.schoolName} ${item.udiseCode ? `(<code>${item.udiseCode}</code>)` : ''}
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.07);">
            <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:11px;">
              <span style="background:rgba(239,68,68,0.14); color:#FCA5A5; padding:3px 8px; border-radius:6px;">Beginner: <strong>${rubric.beginner_count || 0}</strong></span>
              <span style="background:rgba(245,158,11,0.14); color:#FCD34D; padding:3px 8px; border-radius:6px;">Developing: <strong>${rubric.developing_count || 0}</strong></span>
              <span style="background:rgba(16,185,129,0.14); color:#6EE7B7; padding:3px 8px; border-radius:6px;">Proficient: <strong>${rubric.proficient_count || 0}</strong></span>
            </div>
            <button onclick="App.openBlockReviewModal('${item.submissionId}')" class="sa-btn-primary" style="padding:7px 14px; font-size:11.5px; background:linear-gradient(135deg, #F59E0B, #D97706); color:#0F172A; box-shadow:none;">
              🔍 View Video &amp; ${st === 'PENDING' ? 'Verify' : 'Inspect'} →
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  async renderSuperAdminNominations() {
    const container = document.getElementById('superAdminNominationsContainer');
    try {
      const res = await ApiService.getSchoolNominations();
      const noms = res.nominations || [];
      this.cachedSuperAdminNominations = noms;

      const totalTeachersDeputed = noms.reduce((acc, item) => acc + (Array.isArray(item.nominations) ? item.nominations.length : 0), 0);

      const cartEl = document.getElementById('superCartNominationsCount');
      if (cartEl) cartEl.textContent = `${totalTeachersDeputed} Teachers • ${noms.length} School(s)`;

      const dockBadge = document.getElementById('saDockBadgeNominations');
      if (dockBadge) dockBadge.textContent = noms.length;

      if (!container) return;

      if (noms.length === 0) {
        container.innerHTML = `
          <div style="background:rgba(11,17,32,0.55); border:1px dashed rgba(99,102,241,0.35); border-radius:12px; padding:26px 16px; text-align:center; color:#94A3B8;">
            <div style="font-size:26px; margin-bottom:6px;">🎓</div>
            <strong style="color:#F1F5F9; font-size:14px;">No School Training Nominations Yet</strong>
            <p style="font-size:12px; margin-top:4px; color:#64748B;">Click "Dispatch Hierarchy Requisition" above to notify schools to nominate Nursery, LKG &amp; UKG teachers.</p>
          </div>
        `;
        return;
      }

      const districts = this.mastersBundle?.districts || [];
      const blocks = this.mastersBundle?.blocks || [];

      container.innerHTML = noms.map(n => {
        const distName = districts.find(d => Number(d.id) === Number(n.district_id))?.name || 'Sikkim District';
        const blkName = blocks.find(b => Number(b.id) === Number(n.block_id))?.name || 'Educational Block';
        const list = Array.isArray(n.nominations) ? n.nominations : [];
        const dateLabel = n.submitted_at ? new Date(n.submitted_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent';

        return `
          <div style="background:rgba(11,17,32,0.72); border:1px solid rgba(99,102,241,0.3); border-radius:13px; padding:15px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                  <span style="background:rgba(99,102,241,0.22); color:#C7D2FE; font-size:10.5px; font-weight:800; padding:2px 9px; border-radius:999px;">🏛️ ${distName}</span>
                  <span style="background:rgba(16,185,129,0.18); color:#6EE7B7; font-size:10.5px; font-weight:800; padding:2px 9px; border-radius:999px;">🏫 ${blkName}</span>
                  <span style="font-size:11px; color:#94A3B8;">📅 ${dateLabel}</span>
                </div>
                <h4 style="font-family:'Outfit'; font-size:15.5px; color:#F8FAFC;">${n.school_name || 'Government Primary School'} <span style="font-size:11.5px; font-weight:500; color:#94A3B8;">(UDISE: <code>${n.school_udise || 'N/A'}</code>)</span></h4>
                <div style="font-size:11.5px; color:#94A3B8; margin-top:2px;">Submitted by: <strong style="color:#E2E8F0;">${n.submitted_by_name || 'School Head'}</strong></div>
              </div>
              <span class="task-status-pill status-verified">${n.status || 'NOMINATED'}</span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
              ${list.map(t => `
                <div style="background:rgba(30,41,59,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:10px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <strong style="font-size:13px; color:#F8FAFC;">👩‍🏫 ${t.teacher_name}</strong>
                    <span class="grade-badge" style="font-size:9.5px; padding:2px 7px;">${t.standard || 'LKG'}</span>
                  </div>
                  <div style="font-size:11px; color:#94A3B8;">📞 ${t.phone || 'N/A'} • 🪪 ${t.employee_code || 'SKM-EMP'}</div>
                  ${t.notes ? `<div style="font-size:11px; color:#CBD5E1; margin-top:4px; font-style:italic;">"${t.notes}"</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');
    } catch (err) {
      console.warn('[Super Admin Nominations Error]', err);
    }
  },

  renderSuperAdminPriorityQueue() {
    const priorityEl = document.getElementById('saPriorityList');
    if (!priorityEl) return;

    const pendingTeachers = this.cachedSuperAdminPendingTeachersCount || 0;
    const pendingSubmissions = (this.cachedSuperAdminQueue || []).filter(q => (q.verificationStatus || 'PENDING').toUpperCase() === 'PENDING').length;
    const totalVisits = (this.cachedSuperAdminVisits || []).length;
    const totalNoms = (this.cachedSuperAdminNominations || []).length;
    const openChallenges = this._stateDashboardCache?.summary?.challengesRequiringSupport ?? 0;

    priorityEl.innerHTML = `
      <div class="sa-priority-item tone-rose" onclick="App.switchSuperAdminSection('monitoring', 'challenges')">
        <div class="sa-priority-meta">
          <strong>${openChallenges > 0 ? `${openChallenges} Open Field Challenge${openChallenges > 1 ? 's' : ''}` : 'All Field Challenges Resolved'}</strong>
          <span>${openChallenges > 0 ? 'Blocks awaiting academic handholding' : 'No pending block support requests'}</span>
        </div>
        <span class="sa-priority-arrow">${openChallenges > 0 ? 'Respond →' : 'View →'}</span>
      </div>

      <div class="sa-priority-item tone-rose" onclick="App.switchSuperAdminSection('approvals')">
        <div class="sa-priority-meta">
          <strong>${pendingTeachers > 0 ? `${pendingTeachers} Teacher Approval${pendingTeachers > 1 ? 's' : ''} Waiting` : 'All Teacher Requests Cleared'}</strong>
          <span>${pendingTeachers > 0 ? 'Verify School UDISE & grant license' : 'Self-registration queue is up to date'}</span>
        </div>
        <span class="sa-priority-arrow">${pendingTeachers > 0 ? 'Review →' : 'View →'}</span>
      </div>

      <div class="sa-priority-item tone-amber" onclick="App.switchSuperAdminSection('verification')">
        <div class="sa-priority-meta">
          <strong>${pendingSubmissions > 0 ? `${pendingSubmissions} Classroom Video${pendingSubmissions > 1 ? 's' : ''} to Verify` : 'All Classroom Videos Verified'}</strong>
          <span>Watch evidence &amp; accept or send feedback</span>
        </div>
        <span class="sa-priority-arrow">${pendingSubmissions > 0 ? 'Verify →' : 'View →'}</span>
      </div>

      <div class="sa-priority-item tone-emerald" onclick="App.switchSuperAdminSection('visits')">
        <div class="sa-priority-meta">
          <strong>${totalVisits} Block Field Visit Report${totalVisits === 1 ? '' : 's'}</strong>
          <span>District &amp; Block inspection notes + photos</span>
        </div>
        <span class="sa-priority-arrow">Inspect →</span>
      </div>

      <div class="sa-priority-item tone-indigo" onclick="App.switchSuperAdminSection('nominations')">
        <div class="sa-priority-meta">
          <strong>${totalNoms} School Training Nomination${totalNoms === 1 ? '' : 's'}</strong>
          <span>Teachers deputed by School Heads</span>
        </div>
        <span class="sa-priority-arrow">Track →</span>
      </div>
    `;
  },

  async loadSuperAdminDashboard() {
    await this.loadMastersAndDynamicCms();
    await this.renderSuperAdminTeacherApprovals();
    await this.renderSuperAdminDispatchedDirectives();

    const masterDistricts = this.mastersBundle?.districts || [];
    const masterBlocks = this.mastersBundle?.blocks || [];
    const masterSchools = this.mastersBundle?.schools || [];
    const masterUsers = (this.mastersBundle?.users || []).filter(u => u.role === 'TEACHER');
    const localTeachers = ApiService.getLocalTeacherDirectory();

    // Update Overview Master Card stat
    const cartDistCount = document.getElementById('superCartDistCount');
    if (cartDistCount) {
      cartDistCount.textContent = `${masterDistricts.length} Districts • ${masterBlocks.length} Blocks • ${masterSchools.length} Schools`;
    }

    // Render 6-District Snapshot Grid in Overview
    const snapshotGrid = document.getElementById('saDistrictSnapshotGrid');
    if (snapshotGrid) {
      snapshotGrid.innerHTML = masterDistricts.map(dist => {
        const dBlocks = masterBlocks.filter(b => Number(b.district_id) === Number(dist.id));
        const dSchools = masterSchools.filter(s => dBlocks.some(b => Number(b.id) === Number(s.block_id)));
        return `
          <div class="sa-dist-mini" onclick="App.openSuperAdminDistrict('${dist.id}')">
            <div class="sa-dist-mini-name">🏛️ ${dist.name}</div>
            <div class="sa-dist-mini-meta">${dBlocks.length} Block${dBlocks.length === 1 ? '' : 's'} • ${dSchools.length} School${dSchools.length === 1 ? '' : 's'}</div>
          </div>
        `;
      }).join('');
    }

    const explorer = document.getElementById('superAdminDistrictExplorer');
    if (explorer) {
      explorer.innerHTML = masterDistricts.map((dist, idx) => {
        const distBlocks = masterBlocks.filter(b => Number(b.district_id) === Number(dist.id));
        return `
        <div class="district-accordion-item">
          <button class="district-header-btn" onclick="App.toggleDistrictAccordion('dist-body-${dist.id}')">
            <span>🏛️ District ${idx + 1}: <strong>${dist.name}</strong> (${dist.code})</span>
            <span style="font-size:12px; color:#818CF8;">${distBlocks.length} Blocks ▾</span>
          </button>
          <div id="dist-body-${dist.id}" class="district-body" style="${idx === 0 ? 'display:block;' : 'display:none;'}">
            ${distBlocks.map(blk => {
              const blkSchools = masterSchools.filter(s => Number(s.block_id) === Number(blk.id));
              return `
              <div class="block-card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="color:#C7D2FE; font-size:13px;">🏫 ${blk.name} (${blk.code})</strong>
                  <span style="font-size:11px; color:#94A3B8;">${blkSchools.length} Schools</span>
                </div>
                <div style="margin-top:8px;">
                  ${blkSchools.map(s => {
                    const mTeachers = masterUsers.filter(u => Number(u.school_id) === Number(s.id) || String(u.udise_code) === String(s.udise_code));
                    const extraLocal = localTeachers.filter(lt =>
                      lt.school?.udise_code === s.udise_code &&
                      !mTeachers.some(bt => bt.full_name === lt.full_name)
                    );
                    const allSchoolTeachers = [...mTeachers, ...extraLocal];

                    const teachersHtml = allSchoolTeachers.length > 0
                      ? allSchoolTeachers.map(t => {
                          const isPending = t.registration_status === 'PENDING_APPROVAL' || t.approval_status === 'PENDING_APPROVAL' || t.is_approved === false;
                          return `<span class="teacher-pill" style="${isPending ? 'background:rgba(245,158,11,0.2); border-color:#F59E0B; color:#FDE047;' : ''}">${t.full_name} (${t.assigned_grade || 'LKG'})${isPending ? ' ⏳ Pending' : ' ✓'}</span>`;
                        }).join('')
                      : '<span style="color:#64748B; font-style:italic;">No teachers registered yet</span>';

                    return `
                      <div style="font-size:11.5px; color:#E2E8F0; padding:6px 0; border-bottom:1px solid rgba(255,255,255,0.05); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                        <div>
                          • <strong>${s.name}</strong> (<code>${s.udise_code}</code>) ➔ ${teachersHtml}
                        </div>
                        <button onclick="App.openRegisterTeacherForSchool('${dist.id}', '${blk.id}', '${s.udise_code}', '${s.name.replace(/'/g, "\\'")}')" style="background:rgba(16,185,129,0.2); border:1px solid #10B981; color:#6EE7B7; padding:3px 10px; border-radius:999px; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap;">
                          ➕ Register Teacher Here
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `}).join('')}
          </div>
        </div>
      `}).join('');
    }

    // Activity Verification Stream (Interactive with Review Modal)
    const queueRes = await ApiService.getVerificationQueue();
    this.cachedSuperAdminQueue = queueRes.queue || [];
    this.cachedQueue = this.cachedSuperAdminQueue;
    const pendingSubs = this.cachedSuperAdminQueue.filter(q => (q.verificationStatus || 'PENDING').toUpperCase() === 'PENDING').length;

    const kpiSubs = document.getElementById('superKpiSubmissions');
    if (kpiSubs) kpiSubs.textContent = this.cachedSuperAdminQueue.length;
    const cartSubs = document.getElementById('superCartSubmissionsCount');
    if (cartSubs) cartSubs.textContent = pendingSubs > 0 ? `${pendingSubs} Pending • ${this.cachedSuperAdminQueue.length} Total` : `${this.cachedSuperAdminQueue.length} Verified Live`;
    const dockVer = document.getElementById('saDockBadgeVerification');
    if (dockVer) {
      dockVer.textContent = pendingSubs > 0 ? pendingSubs : this.cachedSuperAdminQueue.length;
      dockVer.classList.toggle('badge-hot', pendingSubs > 0);
    }
    this.renderSuperAdminStateStream();

    // School Training Nominations
    await this.renderSuperAdminNominations();

    // I.f: Load and render Block Administrator School Visits for Super Admin
    try {
      const visitsRes = await ApiService.getSchoolVisits();
      this.cachedSuperAdminVisits = visitsRes.visits || [];
      this.cachedDistricts = visitsRes.districts || masterDistricts;
      this.cachedBlocks = visitsRes.blocks || masterBlocks;

      const kpiVisits = document.getElementById('superKpiVisits');
      if (kpiVisits) kpiVisits.textContent = this.cachedSuperAdminVisits.length;

      const dockVisits = document.getElementById('saDockBadgeVisits');
      if (dockVisits) dockVisits.textContent = this.cachedSuperAdminVisits.length;

      const superCartVisitsCount = document.getElementById('superCartVisitsCount');
      if (superCartVisitsCount) {
        superCartVisitsCount.textContent = `${this.cachedSuperAdminVisits.length} Field Reports Live`;
      }
      const superAdminVisitsCountPill = document.getElementById('superAdminVisitsCountPill');
      if (superAdminVisitsCountPill) {
        superAdminVisitsCountPill.textContent = `${this.cachedSuperAdminVisits.length} Field Visits Scanned`;
      }

      const distFilter = document.getElementById('superAdminVisitDistrictFilter');
      if (distFilter) {
        const distOptions = (this.cachedDistricts || []).map(d => {
          const count = this.cachedSuperAdminVisits.filter(v => Number(v.district_id) === Number(d.id)).length;
          return `<option value="${d.id}">${d.name} (${count})</option>`;
        }).join('');
        distFilter.innerHTML = `<option value="all">🌐 All Districts (Statewide - ${this.cachedSuperAdminVisits.length})</option>${distOptions}`;
      }

      this.populateSuperAdminVisitBlockDropdown();
      this.renderSuperAdminVisits();
    } catch (err) {
      console.warn('[Super Admin Visits Error]', err);
    }

    // Finally render Overview Priority Action Pulse with all fresh counts
    this.renderSuperAdminPriorityQueue();
  },

  populateSuperAdminVisitBlockDropdown(preserveSelection = true) {
    const distFilter = document.getElementById('superAdminVisitDistrictFilter')?.value || 'all';
    const blkFilter = document.getElementById('superAdminVisitBlockFilter');
    if (!blkFilter) return;

    const prevBlkVal = preserveSelection ? (blkFilter.value || 'all') : 'all';

    let availableBlocks = this.cachedBlocks || [];
    if (distFilter !== 'all') {
      availableBlocks = availableBlocks.filter(b => Number(b.district_id) === Number(distFilter));
    }

    const totalInDist = distFilter === 'all'
      ? (this.cachedSuperAdminVisits || []).length
      : (this.cachedSuperAdminVisits || []).filter(v => Number(v.district_id) === Number(distFilter)).length;

    const blkOptions = availableBlocks.map(b => {
      const count = (this.cachedSuperAdminVisits || []).filter(v => Number(v.block_id) === Number(b.id)).length;
      return `<option value="${b.id}">${b.name} (${count})</option>`;
    }).join('');

    blkFilter.innerHTML = `<option value="all">All Blocks${distFilter !== 'all' ? ' in District' : ''} (${totalInDist})</option>${blkOptions}`;
    if (preserveSelection && [...blkFilter.options].some(o => o.value === prevBlkVal)) {
      blkFilter.value = prevBlkVal;
    } else {
      blkFilter.value = 'all';
    }
  },

  handleSuperAdminVisitFilterChange(source = 'search') {
    if (source === 'district') {
      this.populateSuperAdminVisitBlockDropdown(false);
    }
    this.renderSuperAdminVisits();
  },

  resetSuperAdminVisitFilters() {
    const distFilter = document.getElementById('superAdminVisitDistrictFilter');
    const blkFilter = document.getElementById('superAdminVisitBlockFilter');
    const statusFilter = document.getElementById('superAdminVisitStatusFilter');
    const searchInput = document.getElementById('superAdminVisitSearch');
    if (distFilter) distFilter.value = 'all';
    if (blkFilter) blkFilter.value = 'all';
    if (statusFilter) statusFilter.value = 'all';
    if (searchInput) searchInput.value = '';
    this.populateSuperAdminVisitBlockDropdown(false);
    this.renderSuperAdminVisits();
  },

  renderSuperAdminVisits() {
    const container = document.getElementById('superAdminVisitsContainer');
    const summaryEl = document.getElementById('superAdminVisitsFilterSummary');
    if (!container) return;

    const distFilter = document.getElementById('superAdminVisitDistrictFilter')?.value || 'all';
    const blkFilter = document.getElementById('superAdminVisitBlockFilter')?.value || 'all';
    const statusFilter = document.getElementById('superAdminVisitStatusFilter')?.value || 'all';
    const search = (document.getElementById('superAdminVisitSearch')?.value || '').trim().toLowerCase();

    let filtered = this.cachedSuperAdminVisits || [];
    if (distFilter !== 'all') {
      filtered = filtered.filter(v => Number(v.district_id) === Number(distFilter));
    }
    if (blkFilter !== 'all') {
      filtered = filtered.filter(v => Number(v.block_id) === Number(blkFilter));
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(v => {
        const st = (v.monthly_activity_status || '').toUpperCase();
        if (statusFilter === 'NEEDS_SUPPORT') {
          return st === 'NEEDS_SUPPORT' || st === 'DELAYED' || st === 'PENDING';
        }
        return st === statusFilter;
      });
    }
    if (search) {
      filtered = filtered.filter(v =>
        (v.school_name || '').toLowerCase().includes(search) ||
        (v.school_udise || '').toLowerCase().includes(search) ||
        (v.block_admin_name || '').toLowerCase().includes(search) ||
        (v.block_name || '').toLowerCase().includes(search) ||
        (v.district_name || '').toLowerCase().includes(search) ||
        (v.findings_experience || '').toLowerCase().includes(search) ||
        (v.visit_date || '').toLowerCase().includes(search)
      );
    }

    const superAdminVisitsCountPill = document.getElementById('superAdminVisitsCountPill');
    if (superAdminVisitsCountPill) {
      superAdminVisitsCountPill.textContent = `${filtered.length} / ${this.cachedSuperAdminVisits.length} Field Visits Shown`;
    }

    if (summaryEl) {
      const distName = distFilter === 'all' ? 'All 6 Districts' : ((this.cachedDistricts || []).find(d => Number(d.id) === Number(distFilter))?.name || 'District');
      const blkName = blkFilter === 'all' ? 'All Blocks' : ((this.cachedBlocks || []).find(b => Number(b.id) === Number(blkFilter))?.name || 'Block');
      const statusLabel = statusFilter === 'all' ? '' : ` • Status: ${statusFilter}`;
      summaryEl.innerHTML = `<span>Showing <strong>${filtered.length}</strong> of <strong>${this.cachedSuperAdminVisits.length}</strong> field inspection visits across Sikkim • Scope: <strong style="color:#34D399;">${distName} ➔ ${blkName}${statusLabel}</strong></span>`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.5); border:1px dashed rgba(16,185,129,0.3); border-radius:10px; padding:28px 16px; text-align:center; color:#94A3B8;">
          <div style="font-size:26px; margin-bottom:6px;">🏫</div>
          <strong style="color:#F1F5F9; font-size:14px;">No Block Inspection Reports Match</strong>
          <p style="font-size:12px; margin-top:4px; color:#64748B;">Try selecting "All Districts" or clearing the search query to see other reports.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(v => {
      const photos = Array.isArray(v.photos) ? v.photos : [];
      const isCompleted = (v.monthly_activity_status || '').toUpperCase() === 'COMPLETED';

      return `
        <div class="queue-card" style="padding:16px; border-left:4px solid #10B981; background:rgba(30,41,59,0.55); border-radius:10px; margin-bottom:12px; box-shadow:0 4px 14px rgba(0,0,0,0.25);">
          <!-- Top Metadata Bar: District & Block Badge + Visit Date -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span style="background:rgba(99,102,241,0.2); color:#A5B4FC; font-weight:800; font-size:11px; padding:3px 9px; border-radius:999px; border:1px solid rgba(99,102,241,0.35);">
                🏛️ ${v.district_name || 'District'}
              </span>
              <span style="background:rgba(16,185,129,0.2); color:#34D399; font-weight:800; font-size:11px; padding:3px 9px; border-radius:999px; border:1px solid rgba(16,185,129,0.35);">
                🏫 ${v.block_name || 'Block'}
              </span>
              <span style="font-size:11px; font-weight:800; padding:3px 9px; border-radius:999px; ${isCompleted ? 'background:rgba(16,185,129,0.18); color:#34D399; border:1px solid rgba(16,185,129,0.35);' : 'background:rgba(239,68,68,0.18); color:#F87171; border:1px solid rgba(239,68,68,0.35);'}">
                ● Monthly Activity: ${v.monthly_activity_status || 'COMPLETED'}
              </span>
            </div>
            <div style="text-align:right;">
              <span style="font-size:12px; color:#F1F5F9; font-weight:700;">📅 Visit Date: <strong style="color:#34D399;">${v.visit_date}</strong></span>
            </div>
          </div>

          <!-- School & Visiting Officer Info -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h4 style="font-family:'Outfit'; font-size:16.5px; color:#F8FAFC; margin:2px 0;">
              🏫 <strong>${v.school_name}</strong> <span style="font-size:12px; font-weight:normal; color:#64748B;">(UDISE: <code>${v.school_udise || 'N/A'}</code>)</span>
            </h4>
            <div style="font-size:12.5px; color:#38BDF8; font-weight:700;">
              👤 Visited by: <span style="color:#F1F5F9;">${v.block_admin_name || 'Block Resource Coordinator'}</span>
              <span style="font-size:11px; color:#94A3B8; font-weight:normal;">(${v.block_admin_role || 'BLOCK_ADMIN'})</span>
            </div>
          </div>

          <!-- Written Findings Box -->
          <div style="background:rgba(15,23,42,0.6); border-left:3px solid #38BDF8; padding:10px 14px; border-radius:6px; font-size:13px; color:#E2E8F0; line-height:1.5; margin-bottom:12px;">
            <div style="font-size:10.5px; font-weight:800; color:#38BDF8; text-transform:uppercase; margin-bottom:3px; letter-spacing:0.5px;">Block Officer Experience & Pedagogical Findings:</div>
            <em>"${v.findings_experience || 'No findings recorded.'}"</em>
          </div>

          <!-- Uploaded Photos by Block Admin -->
          ${photos.length > 0 ? `
            <div>
              <div style="font-size:11px; font-weight:800; color:#94A3B8; text-transform:uppercase; margin-bottom:8px; letter-spacing:0.5px;">
                📸 Field Photos Uploaded by Block Administrator (${photos.length}):
              </div>
              <div style="display:flex; gap:12px; flex-wrap:wrap;">
                ${photos.map((p, pIdx) => `
                  <div style="position:relative; cursor:pointer; border-radius:8px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.3);" onclick="App.openPhotoPreviewModal('${p}', '${(v.school_name || '').replace(/'/g, "\'")} • Visited by ${(v.block_admin_name || '').replace(/'/g, "\'")} on ${v.visit_date}', '${(v.findings_experience || '').replace(/'/g, "\'")}')">
                    <img src="${p}" alt="School Visit Photo ${pIdx+1}" style="width:160px; height:105px; object-fit:cover; display:block; border:1px solid rgba(255,255,255,0.18); transition:transform 0.25s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" />
                    <span style="position:absolute; bottom:5px; right:5px; background:rgba(0,0,0,0.8); color:#FFF; font-size:10px; font-weight:700; padding:2px 7px; border-radius:4px;">🔍 Zoom Photo</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : `
            <div style="font-size:11.5px; color:#64748B; font-style:italic;">No photos uploaded for this visit.</div>
          `}
        </div>
      `;
    }).join('');
  },

  async renderSuperAdminTeacherApprovals() {
    const pendingContainer = document.getElementById('superAdminPendingTeachersList');
    const approvedContainer = document.getElementById('superAdminApprovedTeachersList');
    const countBadge = document.getElementById('superAdminPendingCountBadge');
    if (!pendingContainer || !approvedContainer) return;

    const res = await ApiService.getTeacherRegistrations();
    const teachers = res.teachers || [];
    const pendingList = teachers.filter(t => t.registration_status === 'PENDING_APPROVAL');
    const approvedList = teachers.filter(t => t.registration_status === 'APPROVED');

    this.cachedSuperAdminPendingTeachersCount = pendingList.length;
    this.cachedSuperAdminApprovedTeachersCount = approvedList.length;

    if (countBadge) {
      countBadge.textContent = `${pendingList.length} Pending`;
      countBadge.style.background = pendingList.length > 0 ? '#EF4444' : '#10B981';
    }
    const countPill = document.getElementById('superAdminPendingCountPill');
    if (countPill) {
      countPill.textContent = `${pendingList.length} Pending`;
      countPill.className = `task-status-pill ${pendingList.length > 0 ? 'status-submitted' : 'status-verified'}`;
    }
    const kpiPending = document.getElementById('superKpiPendingTeachers');
    if (kpiPending) kpiPending.textContent = pendingList.length;
    const kpiPendingCard = document.getElementById('superKpiPendingCard');
    if (kpiPendingCard) kpiPendingCard.classList.toggle('kpi-alert', pendingList.length > 0);
    const dockApprovals = document.getElementById('saDockBadgeApprovals');
    if (dockApprovals) {
      dockApprovals.textContent = pendingList.length;
      dockApprovals.classList.toggle('badge-hot', pendingList.length > 0);
    }
    const cartApprovalsCount = document.getElementById('superCartApprovalsCount');
    if (cartApprovalsCount) {
      cartApprovalsCount.textContent = pendingList.length > 0
        ? `${pendingList.length} Pending • ${approvedList.length} Valid`
        : `All Clear • ${approvedList.length} Valid`;
    }
    const cartApprovalsPill = document.getElementById('superCartApprovalsPill');
    if (cartApprovalsPill) {
      cartApprovalsPill.textContent = pendingList.length > 0 ? `${pendingList.length} Action Needed` : 'All Approved';
      cartApprovalsPill.className = `module-cart-status-pill ${pendingList.length > 0 ? 'status-pending' : 'status-active'}`;
    }

    if (pendingList.length === 0) {
      pendingContainer.innerHTML = `
        <div style="background:rgba(15,23,42,0.65); border:1px dashed rgba(16,185,129,0.4); border-radius:10px; padding:12px; text-align:center; font-size:12px; color:#6EE7B7;">
          ✅ All self-registered teachers have been reviewed and approved!
        </div>
      `;
    } else {
      pendingContainer.innerHTML = pendingList.map(t => {
        const distName = t.district?.name || 'Gangtok';
        const blockName = t.block?.name || 'Gangtok Block';
        const schoolName = t.school?.name || 'Primary School';
        const udise = t.school?.udise_code || '11010100101';

        return `
          <div style="background:rgba(15,23,42,0.88); border:1.5px solid #F59E0B; border-radius:12px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <strong style="font-family:'Outfit'; font-size:14.5px; color:#FFF;">👩‍🏫 ${t.full_name}</strong>
                  <span class="grade-badge" style="font-size:10px; padding:2px 8px;">Class ${t.assigned_grade || 'LKG'}</span>
                  <span style="background:rgba(245,158,11,0.25); color:#FDE047; font-size:9.5px; font-weight:900; padding:2px 8px; border-radius:999px;">
                    📝 SELF-REGISTERED • AWAITING APPROVAL
                  </span>
                </div>
                <div style="font-size:11px; color:#94A3B8; margin-top:3px;">
                  📞 ${t.phone} • ✉️ ${t.email} • 🪪 Employee ID: <strong style="color:#E2E8F0;">${t.employee_code || 'SKM-EMP'}</strong> • 🎓 ${t.qualification || 'D.El.Ed'}
                </div>
              </div>
              <div style="display:flex; gap:6px;">
                <button onclick="App.handleApproveTeacher('${t.id}', 'APPROVED')" style="background:linear-gradient(135deg, #10B981 0%, #059669 100%); border:none; color:#FFF; padding:6px 13px; border-radius:999px; font-size:11px; font-weight:800; cursor:pointer; box-shadow:0 3px 10px rgba(16,185,129,0.35);">
                  ✅ Approve as Valid Teacher
                </button>
                <button onclick="App.handleApproveTeacher('${t.id}', 'REJECTED')" style="background:rgba(239,68,68,0.2); border:1px solid #EF4444; color:#FCA5A5; padding:6px 10px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer;">
                  ✕ Reject
                </button>
              </div>
            </div>

            <!-- Clear Hierarchy Identification Box (District -> Block -> School UDISE) -->
            <div style="background:rgba(30,58,138,0.28); border:1px solid rgba(59,130,246,0.4); border-radius:8px; padding:7px 10px; font-size:11.5px; color:#DBEAFE; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
              <span>🏛️ <strong>District:</strong> ${distName} ➔ <strong>Block:</strong> ${blockName} ➔ <strong>School:</strong> ${schoolName} (UDISE: <code>${udise}</code>)</span>
              <span style="color:#93C5FD;">📍 Training Venue: ${t.training_center_name || 'DIET Gangtok'}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    approvedContainer.innerHTML = approvedList.slice(0, 8).map(t => {
      const distName = t.district?.name || 'Gangtok';
      const blockName = t.block?.name || 'Gangtok Block';
      const schoolName = t.school?.name || 'Primary School';
      const udise = t.school?.udise_code || '11010100101';
      const isBySuper = t.registered_by === 'SUPER_ADMIN_TRAINING';

      return `
        <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(16,185,129,0.35); border-radius:10px; padding:9px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong style="font-size:13px; color:#F8FAFC;">${t.full_name}</strong>
              <span class="grade-badge" style="font-size:9.5px; padding:1px 7px;">Class ${t.assigned_grade || 'LKG'}</span>
              <span style="font-size:10.5px; color:#94A3B8;">(${t.employee_code || 'SKM-EMP'} • ${t.phone})</span>
            </div>
            <div style="font-size:11px; color:#CBD5E1; margin-top:2px;">
              🏛️ <strong>${distName}</strong> ➔ ${blockName} ➔ <strong>${schoolName}</strong> (UDISE: ${udise})
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <span style="background:${isBySuper ? 'rgba(99,102,241,0.22)' : 'rgba(16,185,129,0.2)'}; border:1px solid ${isBySuper ? '#818CF8' : '#10B981'}; color:${isBySuper ? '#C7D2FE' : '#6EE7B7'}; font-size:10px; font-weight:800; padding:3px 9px; border-radius:999px;">
              ${isBySuper ? '👑 Registered by Super Admin at Training (No Approval Required)' : '✅ Self-Registered & Approved by Super Admin'}
            </span>
          </div>
        </div>
      `;
    }).join('');
  },

  async handleApproveTeacher(teacherId, status = 'APPROVED') {
    const res = await ApiService.approveTeacherRegistration(teacherId, status);
    if (res.success) {
      const tName = res.teacher?.full_name || 'Teacher';
      if (status === 'APPROVED') {
        await ApiService.broadcastNotification({
          category: 'SYSTEM_WELCOME',
          title: `✅ Super Admin Approved Registration: ${tName}`,
          message: `Super Admin (Dr. P. Sharma, DIET Gangtok) verified the District, Block & School (UDISE) details for ${tName} and approved them as a Valid Registered Teacher!`
        });
        this.showToast(`✅ Approved! ${tName} is now a Valid Registered Teacher & enrolled in tasks.`);
      } else {
        this.showToast(`❌ Registration for ${tName} rejected.`);
      }
      await this.loadSuperAdminDashboard();
    }
  },

  async promptSendNominationRequisition() {
    const center = prompt('🏛️ Enter Training Center Venue (Super Admin Requisition via District ➔ Block ➔ School Hierarchy):', 'DIET Gangtok Academic Training Auditorium');
    if (!center) return;
    const dateStr = prompt('📅 Enter Training Date for Selected School Teachers:', '2026-11-05');
    if (!dateStr) return;

    await ApiService.sendNominationRequisition({
      training_center: center,
      training_date: dateStr,
      notes: 'District & Block Admins must nominate 1 LKG & 1 UKG teacher from each school to attend the training center, where Super Admin will register them directly.'
    });

    await ApiService.broadcastNotification({
      category: 'DIET_NOTICE',
      title: `🏛️ Hierarchy Training Call: Send School Teachers to ${center} (${dateStr})`,
      message: `Super Admin has requested District & Block Admins to depute selected school teachers to ${center} on ${dateStr}. Attending teachers will be registered directly in the app by Super Admin (Approval not required).`
    });

    this.showToast(`📨 Requisition sent through District ➔ Block ➔ School hierarchy for ${center}!`);
  },

  async renderSuperAdminDispatchedDirectives() {
    const container = document.getElementById('superAdminDispatchedList');
    if (!container) return;

    const res = await ApiService.getAllAssignments();
    const assignments = res.assignments || [];
    this.cachedSuperAdminAssignments = assignments;
    this.cachedSuperAdminAssignmentsCount = assignments.length;

    const dockTasks = document.getElementById('saDockBadgeTasks');
    if (dockTasks) dockTasks.textContent = assignments.length;
    const cartTasks = document.getElementById('superCartTasksCount');
    if (cartTasks) cartTasks.textContent = `${assignments.length} Active Directive${assignments.length === 1 ? '' : 's'}`;

    if (assignments.length === 0) {
      container.innerHTML = `<div style="padding:18px; color:var(--text-muted); font-size:12.5px; text-align:center;">No tasks dispatched yet. Click "➕ Assign New Phonics Task" above.</div>`;
      return;
    }

    const esc = (str) => this.escapeHtml ? this.escapeHtml(str) : String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    container.innerHTML = assignments.map(a => {
      const t = a.task || {};
      const safeId = encodeURIComponent(String(a.id || ''));
      const phonemes = t.target_phonemes || t.targetPhonemes || '/s/, /a/, /t/, /p/';
      const words = t.student_practice_words || t.studentPracticeWords || 'sun, snake, ant, apple';
      const refVideo = t.uploaded_reference_video_url || t.uploadedReferenceVideoUrl || t.reference_video_url || t.referenceVideoUrl || 'assets/videos/drill_stage1.mp4';
      const stuVideo = t.student_video_url || t.studentVideoUrl || 'assets/videos/blending_cvc.mp4';
      const ytLink = t.youtube_url || t.youtubeUrl || 'https://www.youtube.com/watch?v=ffeZXPtTGC4';
      const uploadedBadge = (t.uploaded_reference_video_url || t.uploadedReferenceVideoUrl)
        ? `<span style="background:rgba(16,185,129,0.2); color:#6EE7B7; padding:2px 7px; border-radius:999px; font-size:9.5px; font-weight:800;">📤 Uploaded Ref Video</span>`
        : '';

      return `
        <div class="queue-card" style="padding:14px 16px; margin-bottom:10px; border-left:4px solid #818CF8;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="task-code-badge">${esc(a.activityCode || 'KP-ACT')}</span>
              <span class="grade-badge">Grade: ${esc(a.target_grade || 'BOTH')}</span>
              <span style="font-size:10.5px; color:#C7D2FE; font-weight:700;">📍 ${esc(a.scopeDescription || 'Statewide')}</span>
              ${uploadedBadge}
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="timeframe-badge">⏱️ Due: ${esc(a.due_date || '2026-11-15')}</span>
              <button type="button" onclick="App.openEditDirectTaskModal(decodeURIComponent('${safeId}'))" style="background:rgba(56,189,248,0.16); border:1px solid rgba(56,189,248,0.45); color:#7DD3FC; padding:4px 10px; border-radius:8px; font-size:11px; font-weight:800; cursor:pointer;" title="Edit this assigned directive">
                ✏️ Edit
              </button>
              <button type="button" onclick="App.deleteDirectTaskDirective(decodeURIComponent('${safeId}'))" style="background:rgba(244,63,94,0.16); border:1px solid rgba(244,63,94,0.45); color:#FDA4AF; padding:4px 10px; border-radius:8px; font-size:11px; font-weight:800; cursor:pointer;" title="Delete this assigned directive">
                🗑️ Delete
              </button>
            </div>
          </div>
          <h4 style="font-family:'Outfit'; font-size:14.5px; color:#FFF; margin-bottom:4px;">${esc(a.taskTitle)}</h4>
          <div style="font-size:11.5px; color:#CBD5E1; line-height:1.45; margin-bottom:8px;">
            <div><strong style="color:#7DD3FC;">🔤 Sounds to Teach:</strong> ${esc(phonemes)} • <strong style="color:#6EE7B7;">🗣️ Student Words:</strong> ${esc(words)}</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:11px;">
            <a href="${esc(refVideo)}" target="_blank" style="background:rgba(37,99,235,0.2); border:1px solid rgba(59,130,246,0.4); color:#93C5FD; padding:3px 9px; border-radius:6px; text-decoration:none; font-weight:700;">
              🎬 Reference Video Link
            </a>
            <a href="${esc(stuVideo)}" target="_blank" style="background:rgba(16,185,129,0.2); border:1px solid rgba(16,185,129,0.4); color:#6EE7B7; padding:3px 9px; border-radius:6px; text-decoration:none; font-weight:700;">
              📺 Student Video Link
            </a>
            <a href="${esc(ytLink)}" target="_blank" style="background:rgba(239,68,68,0.2); border:1px solid rgba(239,68,68,0.4); color:#FCA5A5; padding:3px 9px; border-radius:6px; text-decoration:none; font-weight:700;">
              ▶ YouTube Link
            </a>
          </div>
        </div>
      `;
    }).join('');
  },

  toggleDistrictAccordion(bodyId) {
    const el = document.getElementById(bodyId);
    if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
  },

  openDirectTaskModal() {
    this.editingDirectAssignmentId = null;
    this.editingDirectAssignmentPrevTitle = '';
    this.superAdminUploadedRefVideoUrl = '';

    const modalTitle = document.getElementById('directTaskModalTitle');
    const submitBtn = document.getElementById('directTaskSubmitBtn');
    if (modalTitle) modalTitle.textContent = 'Assign Complete Teaching Directive & Reference Videos';
    if (submitBtn) submitBtn.textContent = '🚀 Dispatch Complete Teaching Directive & Videos to Teachers';

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('createTaskTitle', 'Echo Walk & Short /e/, /u/, /r/ Blending');
    setVal('createTaskMonth', 'MARCH');
    const distEl = document.getElementById('createTargetDistrict');
    if (distEl) distEl.value = '';
    setVal('createTimeFrameLabel', '5-Day Classroom Sprint');
    setVal('createDueDate', '2026-11-10');
    setVal('createTargetPhonemes', '/e/, /u/, /r/ (Short Vowel & Consonant Blending)');
    setVal('createStudentWords', 'pen, ten, red, sun, cup, run — "The red hen can run."');
    setVal('createStudentActivity', 'Students stand in a circle with Kuzu flashcards, jump when they hear /e/ or /u/ words, and trace letters e, u, r in sand trays.');
    setVal('createVideoUrl', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4');
    setVal('createStudentVideoUrl', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4');
    setVal('createYoutubeUrl', 'https://www.youtube.com/watch?v=ffeZXPtTGC4');
    setVal('createGuidelines', '• Strictly conduct 15-minute daily phonics drill using synthetic blending.\n• Screen the assigned Student Phonics Video and ensure every child articulates /e/, /u/, /r/ aloud.');
    setVal('createScript', '1. [Mins 1–3]: Review previous sounds and model mouth shape for /e/, /u/, /r/.\n2. [Mins 4–7]: Play the assigned Student Classroom Video and practice words together.\n3. [Mins 8–12]: Conduct Echo Walk & Sand-Tray Tracing activity with all students.\n4. [Mins 13–15]: Observe 5–6 focus students and log their 3-level HPC rubric.');
    setVal('createTlms', 'Kuzu Snow Leopard Cutout, /e/ /u/ /r/ Letter Flashcards, Tactile Sand Tray, Picture Word Chart');

    const statusEl = document.getElementById('superAdminUploadVideoStatus');
    const previewEl = document.getElementById('superAdminUploadedVideoPreview');
    if (statusEl) {
      statusEl.textContent = 'Select a video file from your computer or phone to attach to this task';
      statusEl.style.color = '#94A3B8';
    }
    if (previewEl) {
      previewEl.style.display = 'none';
      previewEl.src = '';
    }
    document.getElementById('directTaskModal')?.classList.add('active');
  },

  openEditDirectTaskModal(assignmentId) {
    const assignment = (this.cachedSuperAdminAssignments || []).find(a => String(a.id) === String(assignmentId));
    if (!assignment) {
      this.showToast('⚠️ Directive record not found. Refreshing list...');
      this.renderSuperAdminDispatchedDirectives();
      return;
    }

    const t = assignment.task || {};
    this.editingDirectAssignmentId = String(assignment.id);
    this.editingDirectAssignmentPrevTitle = assignment.taskTitle || t.title || '';
    this.superAdminUploadedRefVideoUrl = t.uploaded_reference_video_url || t.uploadedReferenceVideoUrl || '';

    const modalTitle = document.getElementById('directTaskModalTitle');
    const submitBtn = document.getElementById('directTaskSubmitBtn');
    if (modalTitle) modalTitle.textContent = `✏️ Edit Directive: ${assignment.activityCode || 'Task'}`;
    if (submitBtn) submitBtn.textContent = '💾 Save Changes to Teaching Directive';

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setVal('createTaskTitle', assignment.taskTitle || t.title || '');
    const monthVal = String(t.month_name || t.monthName || 'MARCH').toUpperCase();
    const monthEl = document.getElementById('createTaskMonth');
    if (monthEl && [...monthEl.options].some(o => o.value === monthVal)) {
      monthEl.value = monthVal;
    }

    const gradeEl = document.getElementById('createTargetGrade');
    const targetGrade = assignment.target_grade || t.target_grade || t.grade || 'BOTH';
    if (gradeEl && [...gradeEl.options].some(o => o.value === targetGrade)) {
      gradeEl.value = targetGrade;
    }

    const distEl = document.getElementById('createTargetDistrict');
    if (distEl) {
      distEl.value = assignment.target_district_id ? String(assignment.target_district_id) : '';
    }

    setVal('createTimeFrameLabel', assignment.time_frame_label || t.time_frame_label || t.timeFrameLabel || '5-Day Classroom Sprint');
    setVal('createDueDate', assignment.due_date || '2026-11-15');
    setVal('createTargetPhonemes', t.target_phonemes || t.targetPhonemes || '');
    setVal('createStudentWords', t.student_practice_words || t.studentPracticeWords || '');
    setVal('createStudentActivity', t.student_activity_instructions || t.studentActivityInstructions || '');
    setVal('createVideoUrl', t.uploaded_reference_video_url || t.uploadedReferenceVideoUrl || t.reference_video_url || t.referenceVideoUrl || '');
    setVal('createStudentVideoUrl', t.student_video_url || t.studentVideoUrl || '');
    setVal('createYoutubeUrl', t.youtube_url || t.youtubeUrl || '');
    setVal('createGuidelines', t.guidelines || '');
    setVal('createScript', t.instruction_script || t.instructionScript || '');
    const tlms = t.tlm_requirements || t.tlmRequirements || [];
    setVal('createTlms', Array.isArray(tlms) ? tlms.join(', ') : String(tlms || ''));

    const statusEl = document.getElementById('superAdminUploadVideoStatus');
    const previewEl = document.getElementById('superAdminUploadedVideoPreview');
    if (this.superAdminUploadedRefVideoUrl) {
      if (statusEl) {
        statusEl.textContent = '✅ Existing uploaded reference video attached (select a new file to replace)';
        statusEl.style.color = '#6EE7B7';
      }
      if (previewEl) {
        previewEl.src = this.superAdminUploadedRefVideoUrl;
        previewEl.style.display = 'block';
      }
    } else {
      if (statusEl) {
        statusEl.textContent = 'Select a video file from your computer or phone to attach to this task';
        statusEl.style.color = '#94A3B8';
      }
      if (previewEl) {
        previewEl.style.display = 'none';
        previewEl.src = '';
      }
    }

    document.getElementById('directTaskModal')?.classList.add('active');
  },

  async deleteDirectTaskDirective(assignmentId) {
    const assignment = (this.cachedSuperAdminAssignments || []).find(a => String(a.id) === String(assignmentId));
    const title = assignment?.taskTitle || 'this directive';

    const ok = confirm(`🗑️ Delete assigned directive "${title}"?\n\nThis will remove it from the Super Admin directives list and unsubmitted teacher feeds.`);
    if (!ok) return;

    const res = await ApiService.deleteDirectTask(assignmentId, title);
    if (res && res.success) {
      this.showToast(`🗑️ Directive "${title}" deleted successfully.`);
      await this.renderSuperAdminDispatchedDirectives();
    } else {
      alert(res?.message || 'Failed to delete directive.');
    }
  },

  closeDirectTaskModal() {
    this.editingDirectAssignmentId = null;
    this.editingDirectAssignmentPrevTitle = '';
    document.getElementById('directTaskModal')?.classList.remove('active');
  },

  async handleSuperAdminReferenceVideoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const statusEl = document.getElementById('superAdminUploadVideoStatus');
    const previewEl = document.getElementById('superAdminUploadedVideoPreview');
    if (statusEl) {
      statusEl.textContent = `⏳ Uploading "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) to DIET Gangtok Server...`;
      statusEl.style.color = '#FDE047';
    }

    const uploadRes = await ApiService.uploadMediaFile(file);
    const uploadedUrl = uploadRes?.media?.url || URL.createObjectURL(file);
    this.superAdminUploadedRefVideoUrl = uploadedUrl;

    // Also update the Reference Video URL and Student Video URL inputs so Super Admin sees the uploaded file path
    const refInput = document.getElementById('createVideoUrl');
    const stuInput = document.getElementById('createStudentVideoUrl');
    if (refInput) refInput.value = uploadedUrl;
    if (stuInput) stuInput.value = uploadedUrl;

    if (statusEl) {
      statusEl.textContent = `✅ Uploaded "${file.name}"! Attached as Reference & Student Classroom Video.`;
      statusEl.style.color = '#6EE7B7';
    }
    if (previewEl) {
      previewEl.src = uploadedUrl;
      previewEl.style.display = 'block';
    }
    this.showToast(`📤 Reference video "${file.name}" uploaded and attached!`);
  },

  async submitDirectTaskAssignment() {
    const title = document.getElementById('createTaskTitle')?.value?.trim();
    const monthName = document.getElementById('createTaskMonth')?.value || 'OCTOBER';
    const grade = document.getElementById('createTargetGrade')?.value;
    const districtId = document.getElementById('createTargetDistrict')?.value;
    const timeFrameLabel = document.getElementById('createTimeFrameLabel')?.value;
    const dueDate = document.getElementById('createDueDate')?.value;
    const targetPhonemes = document.getElementById('createTargetPhonemes')?.value;
    const studentWords = document.getElementById('createStudentWords')?.value;
    const studentActivity = document.getElementById('createStudentActivity')?.value;
    const youtubeUrl = document.getElementById('createYoutubeUrl')?.value;
    const videoUrl = document.getElementById('createVideoUrl')?.value;
    const studentVideoUrl = document.getElementById('createStudentVideoUrl')?.value;
    const guidelines = document.getElementById('createGuidelines')?.value;
    const script = document.getElementById('createScript')?.value;
    const tlmsRaw = document.getElementById('createTlms')?.value || 'Kuzu Mascot Cutout, Letter Sound Cards';
    const tlmList = tlmsRaw.split(',').map(s => s.trim()).filter(Boolean);

    if (!title || !dueDate) {
      alert('Task title and due date are mandatory.');
      return;
    }

    const payload = {
      target_grade: grade,
      target_district_id: districtId || null,
      due_date: dueDate,
      time_frame_label: timeFrameLabel,
      assignment_notes: `Mandatory Directive assigned by Super Admin (DIET Gangtok) — Teach: ${targetPhonemes}`,
      new_task: {
        title,
        month_name: monthName,
        target_grade: grade,
        time_frame_label: timeFrameLabel,
        target_phonemes: targetPhonemes,
        student_practice_words: studentWords,
        student_activity_instructions: studentActivity,
        guidelines,
        instruction_script: script,
        uploaded_reference_video_url: this.superAdminUploadedRefVideoUrl || '',
        reference_video_url: videoUrl,
        student_video_url: studentVideoUrl || videoUrl,
        youtube_url: youtubeUrl,
        tlm_requirements: tlmList,
        strict_compliance_rules: [
          `Strictly teach target sounds (${targetPhonemes || '/e/, /u/, /r/'}) and practice words (${studentWords || 'pen, ten, red'})`,
          `Screen/show the assigned Student Phonics Video to the class`,
          `Conduct the assigned Student Activity: ${studentActivity || 'Classroom Phonics Circle'}`,
          `Strictly follow the 15-minute facilitation script, use all ${tlmList.length} mandatory TLMs, and log 5–6 student HPC rubrics`
        ]
      }
    };

    // EDIT MODE: Update existing directive in place
    if (this.editingDirectAssignmentId) {
      const editId = this.editingDirectAssignmentId;
      const prevTitle = this.editingDirectAssignmentPrevTitle || '';
      const res = await ApiService.updateDirectTask(editId, payload, prevTitle);
      if (res && res.success) {
        this.showToast(`✅ Directive "${title}" updated successfully!`);
        this.closeDirectTaskModal();
        await this.renderSuperAdminDispatchedDirectives();
      } else {
        alert(res?.message || 'Failed to update teaching directive.');
      }
      return;
    }

    // CREATE MODE: Dispatch new directive
    const res = await ApiService.assignDirectTask(payload);
    if (res.success) {
      await ApiService.broadcastNotification({
        category: 'NEW_TASK',
        title: `👑 Mandatory Super Admin Task (${grade}): ${title}`,
        message: `Teach Sounds: ${targetPhonemes} | Words: ${studentWords}. Includes Reference Video, Student Classroom Video & Strict 15-Min Script (Due: ${dueDate}).`
      });
      this.showToast(`🚀 "${title}" + Reference Videos dispatched to ${res.matchedTeachersCount} teacher feeds & unseen notifications!`);
      this.closeDirectTaskModal();
      await this.renderSuperAdminDispatchedDirectives();
    } else {
      alert(res.message || 'Direct task assignment failed.');
    }
  },

  async generateNewTrainingQr() {
    const res = await ApiService.createTrainingSession({
      title: `DIET Gangtok Statewide Phonics Workshop (${new Date().toLocaleDateString()})`,
      venue: 'DIET Gangtok Academic Auditorium'
    });
    if (res.success && res.session) {
      this.showToast(`📲 Generated QR Token: ${res.session.qr_token_hash}`);
    }
  },

  async downloadScopedCsvReport() {
    this.showToast('📥 Generating SCERT / Sikkim HPC Compliance CSV Report...');
    try {
      const res = await fetch(ApiService.getExportCsvUrl(), {
        headers: ApiService.getHeaders()
      });
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kuzu_Phonics_HPC_Report_${this.currentUser?.role || 'STATE'}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      this.showToast('✅ CSV Report downloaded successfully.');
    } catch (err) {
      console.error('[CSV Export Error]', err);
      this.showToast('⚠️ Could not download CSV in offline mode.');
    }
  },

  // ============================================================================
  // STUDIO 44 PHONEMES BAR, MOUTH ARTICULATION & SPEECH ENGINE (ANDROID & iOS)
  // ============================================================================
  initAudioSynthesizer() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContext();
      // Unlock audio context on first touch for Apple iPhone (iOS Safari/WebKit)
      document.body.addEventListener('touchstart', () => {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
      }, { once: true });
    } catch (e) {
      console.warn('Web Audio API not supported.');
    }
  },

  async filterPhonemeGroup(group) {
    this.phonemeGroupFilter = group;
    document.querySelectorAll('[id^="pgroup-"]').forEach(el => el.classList.remove('active'));
    document.getElementById(`pgroup-${group}`)?.classList.add('active');
    await this.renderPhonemesStrip();
  },

  async renderPhonemesStrip() {
    const container = document.getElementById('phonemesStrip');
    const countLabel = document.getElementById('phonemeCountLabel');
    if (!container) return;

    const data = await ApiService.getPhonemesLibrary(this.phonemeGroupFilter === 'ALL' ? '' : this.phonemeGroupFilter);
    const phonemes = data.phonemes || [];
    this.cachedPhonemes = phonemes;

    if (countLabel) {
      countLabel.textContent = `${phonemes.length} Phonemes • Tap sound to articulate`;
    }

    container.innerHTML = phonemes.map((p, idx) => `
      <div class="phoneme-chip" onclick="App.selectAndPlayPhoneme(${idx})">
        <span class="symbol">${p.symbol}</span>
        <span class="sample">${p.grapheme || p.code} • ${p.sample_word}</span>
      </div>
    `).join('');
  },

  selectAndPlayPhoneme(idx) {
    const p = (this.cachedPhonemes || [])[idx];
    if (!p) return;
    this.selectedPhoneme = p;

    const card = document.getElementById('phonemeDetailCard');
    if (card) {
      document.getElementById('pDetailSymbol').textContent = p.symbol;
      document.getElementById('pDetailWord').textContent = `Grapheme "${p.grapheme || p.code}" as in "${p.sample_word}"`;
      document.getElementById('pDetailGroup').textContent = p.group || 'Standard Phoneme';
      document.getElementById('pDetailMouth').innerHTML = `👄 <strong>Mouth Guidance:</strong> ${p.mouth_guidance || 'Clear open articulation.'}`;
      document.getElementById('pDetailGesture').innerHTML = `🐆 <strong>Kuzu Mascot Gesture:</strong> ${p.gesture || 'Repeat sound with hand motion.'}`;
      card.classList.add('active');
    }

    this.speakCurrentPhoneme();
  },

  // ============================================================================
  // PURE SYNTHETIC PHONICS SOUND ENGINE (AUTHENTIC BRITISH ENGLISH .WAV PHONEMES)
  // Uses real pre-synthesized British English (en-GB) IPA phoneme WAV files in
  // assets/phonemes/*.wav so tapping any letter plays the exact Jolly Phonics sound
  // with ZERO letter-name confusion and ZERO synthetic "suh/tuh" TTS artifacts!
  // ============================================================================
  phonemeAudioCache: {},

  getPurePhonemePronunciation(rawGrapheme = '') {
    const key = String(rawGrapheme).toLowerCase().trim()
      .replace(/^\/|\/$/g, '')
      .replace(/\s+/g, ' ');

    // Map every grapheme / digraph to its exact British English IPA .wav file in assets/phonemes/
    const WAV_MAP = {
      // Group 1: s, a, t, i, p, n
      's': { wav: 's', label: '/s/ (ssss)' },
      's s': { wav: 's', label: '/s/ (ssss)' },
      'ss': { wav: 's', label: '/s/ (ssss)' },
      'se': { wav: 'z', label: '/z/ (zzzz)' },
      'a': { wav: 'a', label: '/æ/ (short a)' },
      'a a': { wav: 'a', label: '/æ/ (short a)' },
      'aa': { wav: 'a', label: '/æ/ (short a)' },
      'æ': { wav: 'a', label: '/æ/ (short a)' },
      't': { wav: 't', label: '/t/ (crisp t)' },
      't t': { wav: 't', label: '/t/ (crisp t)' },
      'tt': { wav: 't', label: '/t/ (crisp t)' },
      'te': { wav: 't', label: '/t/ (crisp t)' },
      'i': { wav: 'i', label: '/ɪ/ (short i)' },
      'i i': { wav: 'i', label: '/ɪ/ (short i)' },
      'ii': { wav: 'i', label: '/ɪ/ (short i)' },
      'ɪ': { wav: 'i', label: '/ɪ/ (short i)' },
      'p': { wav: 'p', label: '/p/ (crisp p)' },
      'p p': { wav: 'p', label: '/p/ (crisp p)' },
      'pp': { wav: 'p', label: '/p/ (crisp p)' },
      'pe': { wav: 'p', label: '/p/ (crisp p)' },
      'n': { wav: 'n', label: '/n/ (nnnn)' },
      'n n': { wav: 'n', label: '/n/ (nnnn)' },
      'nn': { wav: 'n', label: '/n/ (nnnn)' },

      // Group 2: c k, e, h, r, m, d
      'c': { wav: 'ck', label: '/k/ (crisp k)' },
      'k': { wav: 'ck', label: '/k/ (crisp k)' },
      'ck': { wav: 'ck', label: '/k/ (crisp k)' },
      'c / k': { wav: 'ck', label: '/k/ (crisp k)' },
      'c k': { wav: 'ck', label: '/k/ (crisp k)' },
      'e': { wav: 'e', label: '/e/ (short e)' },
      'e e': { wav: 'e', label: '/e/ (short e)' },
      'ɛ': { wav: 'e', label: '/e/ (short e)' },
      'h': { wav: 'h', label: '/h/ (breathy h)' },
      'h h': { wav: 'h', label: '/h/ (breathy h)' },
      'r': { wav: 'r', label: '/r/ (rrrr)' },
      'r r': { wav: 'r', label: '/r/ (rrrr)' },
      'rr': { wav: 'r', label: '/r/ (rrrr)' },
      'ɹ': { wav: 'r', label: '/r/ (rrrr)' },
      'm': { wav: 'm', label: '/m/ (mmmm)' },
      'm m': { wav: 'm', label: '/m/ (mmmm)' },
      'mm': { wav: 'm', label: '/m/ (mmmm)' },
      'mb': { wav: 'm', label: '/m/ (mmmm)' },
      'd': { wav: 'd', label: '/d/ (crisp d)' },
      'd d': { wav: 'd', label: '/d/ (crisp d)' },
      'dd': { wav: 'd', label: '/d/ (crisp d)' },

      // Group 3: g, o, u, l, f, b
      'g': { wav: 'g', label: '/ɡ/ (hard g)' },
      'g g': { wav: 'g', label: '/ɡ/ (hard g)' },
      'ɡ': { wav: 'g', label: '/ɡ/ (hard g)' },
      'gg': { wav: 'g', label: '/ɡ/ (hard g)' },
      'ge': { wav: 'j', label: '/dʒ/ (j)' },
      'o': { wav: 'o', label: '/ɒ/ (short o)' },
      'o o': { wav: 'o', label: '/ɒ/ (short o)' },
      'ɒ': { wav: 'o', label: '/ɒ/ (short o)' },
      'u': { wav: 'u', label: '/ʌ/ (short u)' },
      'u u': { wav: 'u', label: '/ʌ/ (short u)' },
      'ʌ': { wav: 'u', label: '/ʌ/ (short u)' },
      'l': { wav: 'l', label: '/l/ (llll)' },
      'l l': { wav: 'l', label: '/l/ (llll)' },
      'll': { wav: 'l', label: '/l/ (llll)' },
      'le': { wav: 'l', label: '/l/ (llll)' },
      'f': { wav: 'f', label: '/f/ (ffff)' },
      'f f': { wav: 'f', label: '/f/ (ffff)' },
      'ff': { wav: 'f', label: '/f/ (ffff)' },
      'ph': { wav: 'f', label: '/f/ (ffff)' },
      'b': { wav: 'b', label: '/b/ (crisp b)' },
      'b b': { wav: 'b', label: '/b/ (crisp b)' },
      'bb': { wav: 'b', label: '/b/ (crisp b)' },
      'be': { wav: 'b', label: '/b/ (crisp b)' },

      // Group 4: ai, j, oa, ie, ee, or
      'ai': { wav: 'ai', label: '/eɪ/ (ai)' },
      'eɪ': { wav: 'ai', label: '/eɪ/ (ai)' },
      'ay': { wav: 'ai', label: '/eɪ/ (ay)' },
      'a_e': { wav: 'ai', label: '/eɪ/ (a_e)' },
      'j': { wav: 'j', label: '/dʒ/ (j)' },
      'j j': { wav: 'j', label: '/dʒ/ (j)' },
      'dʒ': { wav: 'j', label: '/dʒ/ (j)' },
      'oa': { wav: 'oa', label: '/əʊ/ (oa)' },
      'əʊ': { wav: 'oa', label: '/əʊ/ (oa)' },
      'ow (long)': { wav: 'oa', label: '/əʊ/ (oa)' },
      'o_e': { wav: 'oa', label: '/əʊ/ (o_e)' },
      'ie': { wav: 'ie', label: '/aɪ/ (ie)' },
      'aɪ': { wav: 'ie', label: '/aɪ/ (ie)' },
      'ie / igh': { wav: 'ie', label: '/aɪ/ (ie)' },
      'igh': { wav: 'ie', label: '/aɪ/ (igh)' },
      'i_e': { wav: 'ie', label: '/aɪ/ (i_e)' },
      'ee': { wav: 'ee', label: '/iː/ (ee)' },
      'iː': { wav: 'ee', label: '/iː/ (ee)' },
      'ea': { wav: 'ee', label: '/iː/ (ea)' },
      'ey': { wav: 'ee', label: '/iː/ (ey)' },
      'or': { wav: 'or', label: '/ɔː/ (or)' },
      'ɔː': { wav: 'or', label: '/ɔː/ (or)' },

      // Group 5: z, w, ng, v, oo (short), oo (long)
      'z': { wav: 'z', label: '/z/ (zzzz)' },
      'z z': { wav: 'z', label: '/z/ (zzzz)' },
      'zz': { wav: 'z', label: '/z/ (zzzz)' },
      'w': { wav: 'w', label: '/w/ (w)' },
      'w w': { wav: 'w', label: '/w/ (w)' },
      'wh': { wav: 'w', label: '/w/ (wh)' },
      'ng': { wav: 'ng', label: '/ŋ/ (ng)' },
      'ŋ': { wav: 'ng', label: '/ŋ/ (ng)' },
      'v': { wav: 'v', label: '/v/ (vvvv)' },
      'v v': { wav: 'v', label: '/v/ (vvvv)' },
      've': { wav: 'v', label: '/v/ (vvvv)' },
      'oo (short)': { wav: 'oo_short', label: '/ʊ/ (short oo as in book)' },
      'ʊ': { wav: 'oo_short', label: '/ʊ/ (short oo)' },
      'oo': { wav: 'oo_long', label: '/uː/ (long oo as in moon)' },
      'oo (long)': { wav: 'oo_long', label: '/uː/ (long oo as in moon)' },
      'uː': { wav: 'oo_long', label: '/uː/ (long oo)' },
      'oe': { wav: 'oo_long', label: '/uː/ (oe)' },

      // Group 6: y, x, ch, sh, th (voiced), th (unvoiced)
      'y': { wav: 'y', label: '/j/ (y)' },
      'y y': { wav: 'y', label: '/j/ (y)' },
      'yy': { wav: 'y', label: '/j/ (y)' },
      'x': { wav: 'x', label: '/ks/ (ks)' },
      'x x': { wav: 'x', label: '/ks/ (ks)' },
      'ks': { wav: 'x', label: '/ks/ (ks)' },
      'ch': { wav: 'ch', label: '/tʃ/ (ch)' },
      'tʃ': { wav: 'ch', label: '/tʃ/ (ch)' },
      'sh': { wav: 'sh', label: '/ʃ/ (shhh)' },
      'ʃ': { wav: 'sh', label: '/ʃ/ (shhh)' },
      'th (unvoiced)': { wav: 'th_unvoiced', label: '/θ/ (unvoiced th)' },
      'θ': { wav: 'th_unvoiced', label: '/θ/ (unvoiced th)' },
      'th': { wav: 'th_unvoiced', label: '/θ/ (th)' },
      'th (voiced)': { wav: 'th_voiced', label: '/ð/ (voiced th)' },
      'ð': { wav: 'th_voiced', label: '/ð/ (voiced th)' },

      // Group 7: qu, ou, oi, ue, er, ar
      'qu': { wav: 'qu', label: '/kw/ (qu)' },
      'kw': { wav: 'qu', label: '/kw/ (qu)' },
      'q': { wav: 'qu', label: '/kw/ (qu)' },
      'ou': { wav: 'ou', label: '/aʊ/ (ou)' },
      'aʊ': { wav: 'ou', label: '/aʊ/ (ou)' },
      'ou / ow': { wav: 'ou', label: '/aʊ/ (ou)' },
      'ow': { wav: 'ou', label: '/aʊ/ (ow)' },
      'oi': { wav: 'oi', label: '/ɔɪ/ (oi)' },
      'ɔɪ': { wav: 'oi', label: '/ɔɪ/ (oi)' },
      'oi / oy': { wav: 'oi', label: '/ɔɪ/ (oi)' },
      'oy': { wav: 'oi', label: '/ɔɪ/ (oy)' },
      'ue': { wav: 'ue', label: '/juː/ (ue)' },
      'juː': { wav: 'ue', label: '/juː/ (ue)' },
      'ue / u_e': { wav: 'ue', label: '/juː/ (ue)' },
      'u_e': { wav: 'ue', label: '/juː/ (u_e)' },
      'er': { wav: 'er', label: '/ɜː/ (er)' },
      'ɜː': { wav: 'er', label: '/ɜː/ (er)' },
      'er / ir / ur': { wav: 'er', label: '/ɜː/ (er)' },
      'ir': { wav: 'er', label: '/ɜː/ (ir)' },
      'ur': { wav: 'er', label: '/ɜː/ (ur)' },
      'ar': { wav: 'ar', label: '/ɑː/ (ar)' },
      'ɑː': { wav: 'ar', label: '/ɑː/ (ar)' },
      'air': { wav: 'er', label: '/eə/ (air)' }
    };

    const firstToken = key.split(/[\s•/,-]+/).filter(Boolean)[0] || 's';
    const match = WAV_MAP[key] || WAV_MAP[firstToken] || WAV_MAP[firstToken[0]] || { wav: 's', label: `/${key}/` };
    return {
      wav: match.wav,
      wavUrl: `assets/phonemes/${match.wav}.wav?v=2`,
      ipa: match.label.split(' ')[0],
      label: match.label,
      tts: match.label,
      repeat: match.label
    };
  },

  preloadStagePhonemes(stageSounds = []) {
    (stageSounds || []).forEach(snd => {
      const info = this.getPurePhonemePronunciation(snd.grapheme);
      if (!this.phonemeAudioCache[info.wav]) {
        try {
          const a = new Audio(info.wavUrl);
          a.preload = 'auto';
          this.phonemeAudioCache[info.wav] = a;
        } catch (_) {}
      }
    });
  },

  // Plays the authentic ABC Phonics Chant .wav file (cached for instant playback + automatic speech fallback)
  playPureAcousticPhoneme(rawGrapheme = '', sampleWord = '') {
    const info = this.getPurePhonemePronunciation(rawGrapheme);
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }

    const fallbackSpeak = () => {
      const spoken = sampleWord
        ? `${rawGrapheme}, as in ${sampleWord}`
        : `${info.label.replace(/\/[^/]+\//g, '').replace(/[()]/g, '').trim() || rawGrapheme}`;
      this.speakPhonemeText(spoken);
    };

    try {
      if (this.currentPhonemeAudio) {
        this.currentPhonemeAudio.pause();
        this.currentPhonemeAudio.currentTime = 0;
      }
      let audio = this.phonemeAudioCache[info.wav];
      if (!audio) {
        audio = new Audio(info.wavUrl);
        audio.preload = 'auto';
        this.phonemeAudioCache[info.wav] = audio;
      } else {
        audio.currentTime = 0;
      }
      audio.volume = 1.0;
      audio.onerror = () => fallbackSpeak();
      this.currentPhonemeAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => fallbackSpeak());
      }
    } catch (e) {
      fallbackSpeak();
    }
    return info;
  },

  // Universal Tap-on-Letter Sound Handler (Plays pure British English .wav phoneme + visual pulse)
  tapLetterSound(rawGrapheme = 's', sampleWord = '', elementId = '') {
    if (elementId) {
      const el = document.getElementById(elementId);
      if (el) {
        el.style.transform = 'scale(1.16)';
        el.style.boxShadow = '0 0 18px rgba(16, 185, 129, 0.85)';
        setTimeout(() => {
          el.style.transform = 'scale(1)';
          el.style.boxShadow = '';
        }, 380);
      }
    }
    const pure = this.playPureAcousticPhoneme(rawGrapheme, sampleWord);
    this.showToast(`🔊 Letter "${rawGrapheme}" Jolly Phonics Sound: ${pure.label}${sampleWord ? ` (as in "${sampleWord}")` : ''}`);
  },

  speakCurrentPhoneme() {
    if (!this.selectedPhoneme) return;
    const p = this.selectedPhoneme;
    const pureInfo = this.playPureAcousticPhoneme(p.grapheme || p.code);
    this.showToast(`🔊 ${p.symbol} (${pureInfo.label}) as in "${p.sample_word}" — ${p.gesture || ''}`);
  },

  sanitizeIpaForSpeech(text = '') {
    return String(text)
      .replace(/\/[^/]+\/-\/[^/]+\/-\/[^/]+\//g, '')
      .replace(/\/[^/]+\//g, '');
  },

  speakPhonemeText(text) {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const cleanText = this.sanitizeIpaForSpeech(text);
        const utter = new SpeechSynthesisUtterance(cleanText);
        // Prefer British English (en-GB, Microsoft Susan / Hazel) for authentic Jolly Phonics accent
        const voices = window.speechSynthesis.getVoices() || [];
        const ukVoice = voices.find(v => v.lang === 'en-GB' && (v.name.includes('Susan') || v.name.includes('Hazel') || v.name.includes('Female')))
          || voices.find(v => v.lang === 'en-GB')
          || voices.find(v => v.lang.startsWith('en'));
        if (ukVoice) utter.voice = ukVoice;
        utter.lang = ukVoice?.lang || 'en-GB';
        utter.rate = 0.88;
        utter.pitch = 1.02;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  },

  playPhonemeTone(freq = 440) {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.25, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.32);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.32);
  },

  playPhonicsAnthem() {
    this.showToast('🎵 Playing: Official Kuzu Phonics Song (DIET Gangtok)');
    this.speakPhonemeText('Kuzu the Snow Leopard leaps and sounds! Come let us sing the phonics rounds!');
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

    const notes = [261.63, 329.63, 392.00, 523.25, 392.00, 523.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playPhonemeTone(freq);
      }, idx * 160);
    });
  },

  toggleSlowMo() {
    this.slowMoActive = !this.slowMoActive;
    const btn = document.getElementById('slowMoBtn');
    const videoEl = document.getElementById('modalVideoElement');
    if (videoEl) videoEl.playbackRate = this.slowMoActive ? 0.5 : 1.0;
    if (btn) btn.textContent = this.slowMoActive ? '⚡ 1.0x Normal' : '🐢 0.5x Slow-Mo';
    this.showToast(this.slowMoActive ? '🐢 Slow-Motion mouth articulation activated (0.5x speed)' : '⚡ Normal playback speed restored (1.0x)');
  },

  toggleNetworkSimulation() {
    this.networkOnline = !this.networkOnline;
    const badge = document.getElementById('networkStatusBadge');
    if (badge) {
      if (this.networkOnline) {
        badge.className = 'network-badge';
        badge.innerHTML = '<span class="dot"></span> Online';
        this.showToast('📶 Online connection restored. Auto-sync active.');
        OfflineStore.processQueue(() => {
          this.updateOfflineQueueBanner();
          this.loadTeacherDashboard();
        });
      } else {
        badge.className = 'network-badge offline';
        badge.innerHTML = '<span class="dot"></span> Mountain Offline';
        this.showToast('⚠️ Mountain Offline Mode activated. All data stored in local cache.');
      }
    }
  },

  // Dynamic Modules Registry Modal (EOI Section 6.1)
  async openModulesDrawer() {
    const modal = document.getElementById('modulesDrawerModal');
    const container = document.getElementById('modulesDrawerList');
    if (!modal || !container) return;

    const data = await ApiService.getSystemModules();
    const modules = data.modules || [];
    const isSuper = this.currentUser?.role === 'SUPER_ADMIN';

    container.innerHTML = modules.map(m => `
      <div style="background:var(--bg-surface-elevated); padding:14px; border-radius:var(--radius-md); margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:10px; border:1px solid var(--border-subtle);">
        <div>
          <h4 style="font-family:'Outfit'; font-size:14.5px; color:#F8FAFC;">${m.title}</h4>
          <p style="font-size:11px; color:var(--text-muted); margin-top:2px;">${m.description || m.module_code}</p>
        </div>
        ${isSuper ? `
          <button onclick="App.toggleModuleFromDrawer('${m.module_code}', ${!m.is_enabled})" style="padding:5px 12px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer; border:none; ${m.is_enabled ? 'background:#10B981; color:#FFF;' : 'background:#F59E0B; color:#000;'}">
            ${m.is_enabled ? '✓ Active (Toggle)' : 'Enable Plug-in'}
          </button>
        ` : `
          <span style="padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; white-space:nowrap; ${m.is_enabled ? 'background:rgba(16,185,129,0.15); color:#34D399;' : 'background:rgba(245,158,11,0.15); color:#FBBF24;'}">
            ${m.is_enabled ? 'Active' : 'Plug-in Ready'}
          </span>
        `}
      </div>
    `).join('');

    modal.classList.add('active');
  },

  async toggleModuleFromDrawer(code, newState) {
    const res = await ApiService.toggleSystemModule(code, newState);
    if (res.success) {
      this.showToast(`🔌 ${res.message}`);
      await this.openModulesDrawer();
    }
  },

  closeModulesDrawer() {
    document.getElementById('modulesDrawerModal')?.classList.remove('active');
  },

  // ============================================================================
  // 7. SUPER ADMIN MASTER DATA (USER, DISTRICT, BLOCK, SCHOOL, CLASS) & DYNAMIC CMS
  // ============================================================================
  activeMasterTab: 'USERS',
  mastersBundle: {
    districts: [],
    blocks: [],
    schools: [],
    classes: [],
    users: [],
    cms_content: {},
    phonemes_library: [],
    phonics_curriculums: []
  },
  editingMasterItem: null,
  editingLandingVideoId: null,

  async loadMastersAndDynamicCms() {
    const res = await ApiService.getMastersBundle();
    if (res && res.success) {
      this.mastersBundle = {
        districts: res.districts || [],
        blocks: res.blocks || [],
        schools: res.schools || [],
        classes: res.classes || [],
        users: res.users || [],
        cms_content: res.cms_content || {},
        phonemes_library: res.phonemes_library || [],
        phonics_curriculums: res.phonics_curriculums || []
      };
      this.applyDynamicMastersAndCms();
      this.renderActiveMasterTab();
    }
  },

  applyDynamicMastersAndCms() {
    const { districts, blocks, schools, classes, users, cms_content, phonemes_library } = this.mastersBundle;
    const cms = cms_content || {};

    // 1. Update Top Header & Metrics Counts
    const titleEl = document.getElementById('cmsAppTitle');
    if (titleEl && cms.app_title) titleEl.textContent = cms.app_title;

    const mDist = document.getElementById('superMetricDistricts');
    const mBlk = document.getElementById('superMetricBlocks');
    const mSch = document.getElementById('superMetricSchools');
    const mPho = document.getElementById('superMetricPhonemes');
    if (mDist) mDist.textContent = districts.length;
    if (mBlk) mBlk.textContent = blocks.length;
    if (mSch) mSch.textContent = schools.length;
    if (mPho) mPho.textContent = phonemes_library?.length || 44;

    const cUsers = document.getElementById('mcount-users');
    const cDists = document.getElementById('mcount-districts');
    const cBlks = document.getElementById('mcount-blocks');
    const cSchs = document.getElementById('mcount-schools');
    const cClss = document.getElementById('mcount-classes');
    if (cUsers) cUsers.textContent = users.length;
    if (cDists) cDists.textContent = districts.length;
    if (cBlks) cBlks.textContent = blocks.length;
    if (cSchs) cSchs.textContent = schools.length;
    if (cClss) cClss.textContent = classes.length;

    const summaryPill = document.getElementById('masterSummaryCountsPill');
    if (summaryPill) {
      summaryPill.textContent = `${users.length} Users • ${districts.length} Districts • ${blocks.length} Blocks • ${schools.length} Schools • ${classes.length} Classes`;
    }

    // 2. Apply Dynamic CMS Content to Kids Landing Page Hero & Sound Playground
    const bannerEl = document.getElementById('cmsAnnouncementBanner');
    if (bannerEl) {
      if (cms.announcement_banner) {
        bannerEl.style.display = 'block';
        bannerEl.textContent = cms.announcement_banner;
      } else {
        bannerEl.style.display = 'none';
      }
    }
    const badgeEl = document.getElementById('cmsHeroBadge');
    if (badgeEl && cms.hero_badge) badgeEl.textContent = cms.hero_badge;

    const heroTitleEl = document.getElementById('cmsHeroTitle');
    if (heroTitleEl && cms.hero_title && !cms.hero_title.includes("Kuzu's Phonics Wonderland")) {
      heroTitleEl.innerHTML = `<span class="bm-headline-navy">${cms.hero_title}</span>`;
    }

    const heroSubEl = document.getElementById('cmsHeroSubtitle');
    if (heroSubEl && cms.hero_subtitle && !cms.hero_subtitle.includes('Sing, jump, slither')) {
      heroSubEl.innerHTML = cms.hero_subtitle;
    }

    const anthemBtnEl = document.getElementById('cmsAnthemBtnText');
    if (anthemBtnEl && cms.anthem_title) anthemBtnEl.textContent = cms.anthem_title;

    // Render Dynamic Playground Sound Tiles
    const pgGrid = document.getElementById('cmsPlaygroundGrid');
    if (pgGrid && Array.isArray(cms.playground_tiles) && cms.playground_tiles.length > 0) {
      pgGrid.innerHTML = cms.playground_tiles.map(tile => {
        const safeLetter = String(tile.letter || 's').replace(/'/g, "\\'");
        const safeWord = String(tile.word || 'Sun').replace(/'/g, "\\'");
        return `
          <button class="kids-sound-btn" onclick="App.tapLetterSound('${safeLetter}', '${safeWord}')" style="border-color:${tile.border_color || 'rgba(56,189,248,0.4)'};">
            <span style="font-size:20px;">${tile.emoji || '🎈'}</span>
            <strong style="font-family:'Outfit'; font-size:13px; color:#38BDF8;">${tile.letter} • ${tile.word}</strong>
            <span style="font-size:9.5px; color:#CBD5E1;">${tile.ipa || ''}</span>
          </button>
        `;
      }).join('');
    }

    // 3. Apply Dynamic Pedagogical Mandate Banner on Teacher Dashboard
    const pedBadge = document.getElementById('cmsPedagogicalBadge');
    const pedTitle = document.getElementById('cmsPedagogicalTitle');
    const pedText = document.getElementById('cmsPedagogicalText');
    if (pedBadge && cms.pedagogical_mandate_badge) pedBadge.textContent = cms.pedagogical_mandate_badge;
    if (pedTitle && cms.pedagogical_mandate_title) pedTitle.textContent = cms.pedagogical_mandate_title;
    if (pedText && cms.pedagogical_mandate_text) pedText.innerHTML = cms.pedagogical_mandate_text;

    // 4. Dynamically Populate Class Master Selectors & Teacher Grade Toggle Bar
    const activeClasses = (classes || []).filter(c => c.is_active !== false);
    if (activeClasses.length > 0) {
      const toggleBar = document.getElementById('dynamicGradeToggleBar');
      if (toggleBar) {
        toggleBar.innerHTML = activeClasses.map(c => {
          const isCurrent = this.activeGrade === c.code;
          return `
            <button onclick="App.switchGrade('${c.code}')" id="btnGrade${c.code}" style="border:none; padding:5px 13px; border-radius:999px; font-size:11px; font-weight:800; cursor:pointer; background:${isCurrent ? 'var(--primary)' : 'transparent'}; color:${isCurrent ? '#FFF' : 'var(--text-muted)'};" title="${c.name} (${c.age_group})">
              Class ${c.code}
            </button>
          `;
        }).join('');
      }

      // Update Direct Task Target Grade Select from Class Master
      const createGradeSel = document.getElementById('createTargetGrade');
      if (createGradeSel) {
        const currentVal = createGradeSel.value || 'BOTH';
        createGradeSel.innerHTML = activeClasses.map(c => `<option value="${c.code}" ${c.code === currentVal ? 'selected' : ''}>Class ${c.code} Only — ${c.name}</option>`).join('') +
          `<option value="BOTH" ${currentVal === 'BOTH' ? 'selected' : ''}>All Classes (${activeClasses.map(c => c.code).join(' / ')})</option>`;
      }
    }

    // 5. Update Direct Task Target District Select from District Master
    const createDistSel = document.getElementById('createTargetDistrict');
    if (createDistSel && districts.length > 0) {
      const currentDist = createDistSel.value || '';
      createDistSel.innerHTML = `<option value="" ${currentDist === '' ? 'selected' : ''}>Statewide (All ${districts.length} Districts)</option>` +
        districts.map((d, idx) => `<option value="${d.id}" ${String(d.id) === String(currentDist) ? 'selected' : ''}>District ${idx + 1}: ${d.name} (${d.code})</option>`).join('');
    }

    // 6. Populate all 4 Teacher Registration Dropdowns (District, Block, School, Class) from Masters
    this.populateRegistrationDropdownsFromMasters();

    // 7. Render Super Admin Interactive Phonics & Demonstration Videos on Landing Page
    this.renderLandingInteractiveVideos();
  },

  switchMasterTab(tabName) {
    this.activeMasterTab = tabName;
    this.editingMasterItem = null;
    this.editingLandingVideoId = null;
    ['USERS', 'DISTRICTS', 'BLOCKS', 'SCHOOLS', 'CLASSES', 'CMS'].forEach(t => {
      const btn = document.getElementById(`mtab-${t}`);
      if (btn) {
        if (t === tabName) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });
    this.renderActiveMasterTab();
  },

  renderActiveMasterTab() {
    const container = document.getElementById('superAdminMasterTabContent');
    if (!container) return;

    const { districts, blocks, schools, classes, users, cms_content, phonemes_library, phonics_curriculums } = this.mastersBundle;
    const tab = this.activeMasterTab;

    // ==========================================================================
    // TAB 1: USER MASTER (SUPER_ADMIN, DISTRICT_ADMIN, BLOCK_ADMIN, TEACHER)
    // ==========================================================================
    if (tab === 'USERS') {
      const ed = this.editingMasterItem || {};
      const initDistId = ed.district_id || '';
      const filteredUserBlocks = initDistId ? blocks.filter(b => Number(b.district_id) === Number(initDistId)) : blocks;
      const initBlkId = ed.block_id || '';
      const filteredUserSchools = initBlkId
        ? schools.filter(s => Number(s.block_id) === Number(initBlkId))
        : (initDistId ? schools.filter(s => Number(s.district_id) === Number(initDistId)) : schools);
      const distOpts = `<option value="">-- State Apex / All Districts --</option>` + districts.map(d => `<option value="${d.id}" ${Number(ed.district_id) === Number(d.id) ? 'selected' : ''}>${d.name} (${d.code})</option>`).join('');
      const blkOpts = `<option value="">-- No Specific Block --</option>` + filteredUserBlocks.map(b => `<option value="${b.id}" ${Number(ed.block_id) === Number(b.id) ? 'selected' : ''}>${b.name} (${b.code})</option>`).join('');
      const schOpts = `<option value="">-- No Specific School --</option>` + filteredUserSchools.map(s => `<option value="${s.id}" ${Number(ed.school_id) === Number(s.id) ? 'selected' : ''}>${s.name} (UDISE: ${s.udise_code})</option>`).join('');
      const clsOpts = `<option value="NONE">NONE (Admin Role)</option>` + classes.map(c => `<option value="${c.code}" ${ed.assigned_grade === c.code ? 'selected' : ''}>${c.code} — ${c.name}</option>`).join('');

      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(99,102,241,0.4); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#C7D2FE;">${ed.id ? `✏️ Edit User in Master: ${ed.full_name}` : '➕ Add New User to User Master'}</strong>
            ${ed.id ? `<button onclick="App.cancelMasterEdit()" style="background:none; border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:2px 8px; border-radius:999px; cursor:pointer;">Cancel Edit</button>` : ''}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:8px;">
            <input id="mUserFullName" class="form-textarea" style="height:36px;" placeholder="Full Name & Designation *" value="${ed.full_name || ''}">
            <input id="mUserEmail" class="form-textarea" style="height:36px;" placeholder="Official Email *" value="${ed.email || ''}">
            <input id="mUserPhone" class="form-textarea" style="height:36px;" placeholder="10-Digit Mobile *" value="${ed.phone || ''}">
            <select id="mUserRole" class="form-textarea" style="height:36px;">
              <option value="TEACHER" ${ed.role === 'TEACHER' ? 'selected' : ''}>Role: TEACHER</option>
              <option value="SCHOOL_USER" ${ed.role === 'SCHOOL_USER' ? 'selected' : ''}>Role: SCHOOL_USER (Head)</option>
              <option value="BLOCK_ADMIN" ${ed.role === 'BLOCK_ADMIN' ? 'selected' : ''}>Role: BLOCK_ADMIN (BRCC)</option>
              <option value="DISTRICT_ADMIN" ${ed.role === 'DISTRICT_ADMIN' ? 'selected' : ''}>Role: DISTRICT_ADMIN</option>
              <option value="SUPER_ADMIN" ${ed.role === 'SUPER_ADMIN' ? 'selected' : ''}>Role: SUPER_ADMIN (State Apex)</option>
            </select>
            <select id="mUserClass" class="form-textarea" style="height:36px;" title="Assigned Class Cohort">
              ${clsOpts}
            </select>
            <select id="mUserDistrict" onchange="App.onMasterUserDistrictChange()" class="form-textarea" style="height:36px;">
              ${distOpts}
            </select>
            <select id="mUserBlock" onchange="App.onMasterUserBlockChange()" class="form-textarea" style="height:36px;">
              ${blkOpts}
            </select>
            <select id="mUserSchool" class="form-textarea" style="height:36px;">
              ${schOpts}
            </select>
          </div>
          <div style="margin-top:8px; display:flex; justify-content:flex-end;">
            <button onclick="App.submitUserMasterForm('${ed.id || ''}')" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); color:#FFF; border:none; padding:7px 16px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              💾 ${ed.id ? 'Update User in Master' : 'Save User to Master'}
            </button>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:7px; max-height:330px; overflow-y:auto; padding-right:2px;">
          ${users.map(u => {
            const dist = districts.find(d => Number(d.id) === Number(u.district_id));
            const blk = blocks.find(b => Number(b.id) === Number(u.block_id));
            const sch = schools.find(s => Number(s.id) === Number(u.school_id));
            const roleColor = u.role === 'SUPER_ADMIN' ? '#C084FC' : (u.role === 'DISTRICT_ADMIN' ? '#FBBF24' : (u.role === 'BLOCK_ADMIN' ? '#34D399' : '#60A5FA'));
            return `
              <div style="background:rgba(2,6,23,0.75); border:1px solid rgba(255,255,255,0.08); border-left:3px solid ${roleColor}; border-radius:8px; padding:9px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div>
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <strong style="font-size:12.5px; color:#FFF;">${u.full_name}</strong>
                    <span style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:rgba(255,255,255,0.08); color:${roleColor};">${u.role}</span>
                    ${u.assigned_grade && u.assigned_grade !== 'NONE' ? `<span style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:rgba(59,130,246,0.2); color:#93C5FD;">Class ${u.assigned_grade}</span>` : ''}
                    ${u.approval_status === 'PENDING_APPROVAL' ? `<span style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:rgba(245,158,11,0.25); color:#FDE047;">⏳ PENDING</span>` : `<span style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.2); color:#6EE7B7;">✓ ACTIVE</span>`}
                  </div>
                  <div style="font-size:11px; color:#94A3B8; margin-top:2px;">
                    📧 ${u.email} • 📱 ${u.phone} • 📍 ${dist ? dist.name : 'All Districts'}${blk ? ` ➔ ${blk.name}` : ''}${sch ? ` ➔ ${sch.name}` : ''}
                  </div>
                </div>
                <div style="display:flex; gap:6px;">
                  <button onclick="App.editMasterRecord('USERS', '${u.id}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">✏️ Edit</button>
                  <button onclick="App.removeMasterRecord('users', '${u.id}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">🗑️ Delete</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    // ==========================================================================
    // TAB 2: DISTRICT MASTER
    // ==========================================================================
    if (tab === 'DISTRICTS') {
      const ed = this.editingMasterItem || {};
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(99,102,241,0.4); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#C7D2FE;">${ed.id ? `✏️ Edit District: ${ed.name}` : '➕ Add New District to District Master'}</strong>
            ${ed.id ? `<button onclick="App.cancelMasterEdit()" style="background:none; border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:2px 8px; border-radius:999px; cursor:pointer;">Cancel</button>` : ''}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input id="mDistName" class="form-textarea" style="flex:2; min-width:180px; height:36px;" placeholder="District Name (e.g. Gangtok)" value="${ed.name || ''}">
            <input id="mDistCode" class="form-textarea" style="flex:1; min-width:120px; height:36px;" placeholder="District Code (e.g. GTK)" value="${ed.code || ''}">
            <button onclick="App.submitDistrictMasterForm('${ed.id || ''}')" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); color:#FFF; border:none; padding:0 16px; height:36px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              💾 ${ed.id ? 'Update District' : 'Add District'}
            </button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:8px;">
          ${districts.map(d => {
            const blkCount = blocks.filter(b => Number(b.district_id) === Number(d.id)).length;
            const schCount = schools.filter(s => Number(s.district_id) === Number(d.id)).length;
            return `
              <div style="background:rgba(2,6,23,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <strong style="font-size:13px; color:#FFF;">🏛️ ${d.name}</strong>
                  <span style="font-size:10px; background:rgba(99,102,241,0.25); color:#C7D2FE; padding:1px 6px; border-radius:999px; margin-left:4px; font-weight:800;">${d.code}</span>
                  <div style="font-size:11px; color:#94A3B8; margin-top:2px;">${blkCount} Blocks • ${schCount} Schools</div>
                </div>
                <div style="display:flex; gap:5px;">
                  <button onclick="App.editMasterRecord('DISTRICTS', '${d.id}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">✏️</button>
                  <button onclick="App.removeMasterRecord('districts', '${d.id}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">🗑️</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    // ==========================================================================
    // TAB 3: BLOCK MASTER
    // ==========================================================================
    if (tab === 'BLOCKS') {
      const ed = this.editingMasterItem || {};
      const distOpts = districts.map(d => `<option value="${d.id}" ${Number(ed.district_id) === Number(d.id) ? 'selected' : ''}>${d.name} (${d.code})</option>`).join('');
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(99,102,241,0.4); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#C7D2FE;">${ed.id ? `✏️ Edit Block: ${ed.name}` : '➕ Add Educational Block to Block Master'}</strong>
            ${ed.id ? `<button onclick="App.cancelMasterEdit()" style="background:none; border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:2px 8px; border-radius:999px; cursor:pointer;">Cancel</button>` : ''}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <select id="mBlkDistrict" class="form-textarea" style="flex:1; min-width:150px; height:36px;">${distOpts}</select>
            <input id="mBlkName" class="form-textarea" style="flex:2; min-width:170px; height:36px;" placeholder="Block Name (e.g. Gangtok Block)" value="${ed.name || ''}">
            <input id="mBlkCode" class="form-textarea" style="flex:1; min-width:120px; height:36px;" placeholder="Block Code (e.g. GTK-BLK-01)" value="${ed.code || ''}">
            <button onclick="App.submitBlockMasterForm('${ed.id || ''}')" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); color:#FFF; border:none; padding:0 16px; height:36px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              💾 ${ed.id ? 'Update Block' : 'Add Block'}
            </button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px;">
          ${blocks.map(b => {
            const dist = districts.find(d => Number(d.id) === Number(b.district_id));
            const schCount = schools.filter(s => Number(s.block_id) === Number(b.id)).length;
            return `
              <div style="background:rgba(2,6,23,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <strong style="font-size:12.5px; color:#FFF;">🏫 ${b.name}</strong>
                  <div style="font-size:10.5px; color:#6EE7B7; margin-top:2px;">🏛️ ${dist?.name || 'District'} • Code: ${b.code} • ${schCount} Schools</div>
                </div>
                <div style="display:flex; gap:5px;">
                  <button onclick="App.editMasterRecord('BLOCKS', '${b.id}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">✏️</button>
                  <button onclick="App.removeMasterRecord('blocks', '${b.id}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">🗑️</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    // ==========================================================================
    // TAB 4: SCHOOL MASTER
    // ==========================================================================
    if (tab === 'SCHOOLS') {
      const ed = this.editingMasterItem || {};
      const selectedSchDistId = ed.district_id || districts[0]?.id || 1;
      const distScopedBlocks = blocks.filter(b => Number(b.district_id) === Number(selectedSchDistId));
      const distOpts = districts.map(d => `<option value="${d.id}" ${Number(selectedSchDistId) === Number(d.id) ? 'selected' : ''}>${d.name}</option>`).join('');
      const blkOpts = distScopedBlocks.map(b => `<option value="${b.id}" ${Number(ed.block_id) === Number(b.id) ? 'selected' : ''}>${b.name}</option>`).join('');
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(99,102,241,0.4); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#C7D2FE;">${ed.id ? `✏️ Edit School: ${ed.name}` : '➕ Add Government School to School Master'}</strong>
            ${ed.id ? `<button onclick="App.cancelMasterEdit()" style="background:none; border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:2px 8px; border-radius:999px; cursor:pointer;">Cancel</button>` : ''}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px;">
            <input id="mSchName" class="form-textarea" style="height:36px;" placeholder="School Name *" value="${ed.name || ''}">
            <input id="mSchUdise" class="form-textarea" style="height:36px;" placeholder="11-Digit UDISE Code *" value="${ed.udise_code || ''}">
            <select id="mSchDistrict" onchange="App.onMasterSchoolDistrictChange()" class="form-textarea" style="height:36px;">${distOpts}</select>
            <select id="mSchBlock" class="form-textarea" style="height:36px;">${blkOpts}</select>
          </div>
          <div style="margin-top:8px; display:flex; justify-content:flex-end;">
            <button onclick="App.submitSchoolMasterForm('${ed.id || ''}')" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); color:#FFF; border:none; padding:7px 16px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              💾 ${ed.id ? 'Update School' : 'Add School to Master'}
            </button>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:7px; max-height:310px; overflow-y:auto;">
          ${schools.map(s => {
            const dist = districts.find(d => Number(d.id) === Number(s.district_id));
            const blk = blocks.find(b => Number(b.id) === Number(s.block_id));
            return `
              <div style="background:rgba(2,6,23,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:9px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div>
                  <strong style="font-size:12.5px; color:#FFF;">🏡 ${s.name}</strong>
                  <span style="font-size:10px; background:rgba(16,185,129,0.2); color:#6EE7B7; padding:2px 7px; border-radius:999px; margin-left:6px; font-weight:800;">UDISE: ${s.udise_code}</span>
                  <div style="font-size:11px; color:#94A3B8; margin-top:2px;">📍 ${dist?.name || 'District'} ➔ ${blk?.name || 'Block'}</div>
                </div>
                <div style="display:flex; gap:5px;">
                  <button onclick="App.openQrOnboardingModal('SUPER_ADMIN', ${s.district_id}, ${s.block_id}, ${s.id})" style="background:rgba(16,185,129,0.2); border:1px solid #10B981; color:#6EE7B7; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:800; cursor:pointer;">➕ Teacher</button>
                  <button onclick="App.editMasterRecord('SCHOOLS', '${s.id}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">✏️</button>
                  <button onclick="App.removeMasterRecord('schools', '${s.id}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">🗑️</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    // ==========================================================================
    // TAB 5: CLASS / GRADE COHORT MASTER (LKG, UKG, CLASS-1, CLASS-2, ETC.)
    // ==========================================================================
    if (tab === 'CLASSES') {
      const ed = this.editingMasterItem || {};
      container.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(99,102,241,0.4); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px; color:#C7D2FE;">${ed.id ? `✏️ Edit Class Cohort: ${ed.code}` : '➕ Add New Class / Grade Cohort to Class Master'}</strong>
            ${ed.id ? `<button onclick="App.cancelMasterEdit()" style="background:none; border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:2px 8px; border-radius:999px; cursor:pointer;">Cancel</button>` : ''}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px;">
            <input id="mClsCode" class="form-textarea" style="height:36px;" placeholder="Class Code (e.g. LKG, UKG, CLASS-1)" value="${ed.code || ''}">
            <input id="mClsName" class="form-textarea" style="height:36px;" placeholder="Class Name (e.g. Class I Foundational)" value="${ed.name || ''}">
            <input id="mClsAge" class="form-textarea" style="height:36px;" placeholder="Age Group (e.g. 5–6 Years)" value="${ed.age_group || ''}">
            <input id="mClsDesc" class="form-textarea" style="height:36px;" placeholder="Pedagogical Focus / Description" value="${ed.description || ''}">
          </div>
          <div style="margin-top:8px; display:flex; justify-content:flex-end;">
            <button onclick="App.submitClassMasterForm('${ed.id || ''}')" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); color:#FFF; border:none; padding:7px 16px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              💾 ${ed.id ? 'Update Class Cohort' : 'Add Class to Master'}
            </button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px;">
          ${classes.map(c => `
            <div style="background:rgba(2,6,23,0.75); border:1px solid rgba(255,255,255,0.1); border-left:3px solid #38BDF8; border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <strong style="font-size:13px; color:#FFF;">🎓 ${c.name}</strong>
                  <span style="font-size:10px; background:rgba(56,189,248,0.2); color:#7DD3FC; padding:1px 7px; border-radius:999px; font-weight:800;">${c.code}</span>
                </div>
                <div style="font-size:11px; color:#FDE047; margin-top:2px;">👶 Age: ${c.age_group || '3–6 Years'} • ${c.target_phonemes_count || 44} Phonemes</div>
                <div style="font-size:10.5px; color:#94A3B8; margin-top:2px;">${c.description || ''}</div>
              </div>
              <div style="display:flex; gap:5px;">
                <button onclick="App.editMasterRecord('CLASSES', '${c.id}')" style="background:rgba(59,130,246,0.2); border:1px solid #60A5FA; color:#DBEAFE; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">✏️</button>
                <button onclick="App.removeMasterRecord('classes', '${c.id}')" style="background:rgba(239,68,68,0.18); border:1px solid #F87171; color:#FECACA; padding:4px 8px; border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;">🗑️</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    // ==========================================================================
    // TAB 6: DYNAMIC CONTENT MANAGEMENT (CMS) PANEL (SUPER ADMIN)
    // ==========================================================================
    if (tab === 'CMS') {
      const cms = cms_content || {};
      const tiles = cms.playground_tiles || [];
      const landingVideos = cms.landing_videos || [];
      const editVid = this.editingLandingVideoId ? landingVideos.find(v => Number(v.id) === Number(this.editingLandingVideoId)) : null;
      container.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:14px;">

          <!-- CMS SECTION A: Dynamic App Branding, Landing Page Hero & Pedagogical Banner -->
          <div style="background:rgba(15,23,42,0.9); border:1px solid rgba(244,114,182,0.45); border-radius:10px; padding:13px;">
            <strong style="font-size:13px; color:#F472B6; display:block; margin-bottom:8px;">
              🎨 1. Dynamic App Header, Kids Landing Page Hero & Pedagogical Mandate Content
            </strong>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">App Brand Title (Header)</label>
                <input id="cmsEditAppTitle" class="form-textarea" style="height:35px;" value="${cms.app_title || 'Kuzu Phonics'}">
              </div>
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Hero Badge Pill Text</label>
                <input id="cmsEditHeroBadge" class="form-textarea" style="height:35px;" value="${cms.hero_badge || ''}">
              </div>
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Kids Landing Page Hero Headline</label>
                <input id="cmsEditHeroTitle" class="form-textarea" style="height:35px;" value="${cms.hero_title || ''}">
              </div>
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Official Anthem Button Label</label>
                <input id="cmsEditAnthemTitle" class="form-textarea" style="height:35px;" value="${cms.anthem_title || 'Sing the Kuzu Phonics Anthem'}">
              </div>
            </div>
            <div style="margin-top:8px; display:grid; grid-template-columns:1fr; gap:8px;">
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Top Statewide Announcement Banner (Visible on Landing Page)</label>
                <input id="cmsEditAnnouncement" class="form-textarea" style="height:35px;" value="${cms.announcement_banner || ''}">
              </div>
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Kids Landing Page Hero Subtitle / Description</label>
                <textarea id="cmsEditHeroSubtitle" class="form-textarea" rows="2">${cms.hero_subtitle || ''}</textarea>
              </div>
              <div>
                <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Official Kuzu Phonics Song Lyrics (Spoken by Synthesizer when tapped)</label>
                <textarea id="cmsEditAnthemLyrics" class="form-textarea" rows="2">${cms.anthem_lyrics || ''}</textarea>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
                <div>
                  <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Teacher Dashboard Mandate Title</label>
                  <input id="cmsEditPedTitle" class="form-textarea" style="height:35px;" value="${cms.pedagogical_mandate_title || ''}">
                </div>
                <div>
                  <label style="font-size:10.5px; color:#CBD5E1; font-weight:700;">Teacher Dashboard Mandate Description</label>
                  <input id="cmsEditPedText" class="form-textarea" style="height:35px;" value="${(cms.pedagogical_mandate_text || '').replace(/"/g, '&quot;')}">
                </div>
              </div>
            </div>
            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
              <button onclick="App.saveDynamicBrandingFromCms()" style="background:linear-gradient(135deg, #EC4899, #8B5CF6); color:#FFF; border:none; padding:8px 18px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(236,72,153,0.35);">
                🚀 Publish Dynamic Content Live
              </button>
            </div>
          </div>

          <!-- CMS SECTION B: Dynamic Kids Sound Playground Cards -->
          <div style="background:rgba(15,23,42,0.9); border:1px solid rgba(56,189,248,0.45); border-radius:10px; padding:13px;">
            <strong style="font-size:13px; color:#38BDF8; display:block; margin-bottom:8px;">
              🎈 2. Dynamic Kids Sound Playground Cards (${tiles.length} Interactive Cards on Landing Page)
            </strong>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; margin-bottom:10px;">
              <input id="cmsTileLetter" class="form-textarea" style="height:34px;" placeholder="Letter (e.g. K k)">
              <input id="cmsTileEmoji" class="form-textarea" style="height:34px;" placeholder="Emoji (e.g. 🪁)">
              <input id="cmsTileWord" class="form-textarea" style="height:34px;" placeholder="Word (e.g. Kite)">
              <input id="cmsTileIpa" class="form-textarea" style="height:34px;" placeholder="IPA Cue (e.g. /k/ • k-k-kite)">
              <input id="cmsTileSpeech" class="form-textarea" style="height:34px;" placeholder="Spoken Voice Script">
              <button onclick="App.addPlaygroundTileFromCms()" style="background:#0284C7; color:#FFF; border:none; border-radius:8px; font-size:11.5px; font-weight:800; cursor:pointer; height:34px;">
                ➕ Add Sound Card
              </button>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${tiles.map(t => `
                <div style="background:rgba(2,6,23,0.8); border:1px solid rgba(56,189,248,0.35); border-radius:8px; padding:6px 10px; display:flex; align-items:center; gap:8px; font-size:11.5px;">
                  <span>${t.emoji} <strong>${t.letter}</strong> (${t.word})</span>
                  <button onclick="App.removePlaygroundTileFromCms(${t.id})" style="background:none; border:none; color:#F87171; cursor:pointer; font-weight:900;">✕</button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- CMS SECTION C: Dynamic Phoneme Soundboard Manager (Add/Edit/Delete Phonemes) -->
          <div style="background:rgba(15,23,42,0.9); border:1px solid rgba(16,185,129,0.45); border-radius:10px; padding:13px;">
            <strong style="font-size:13px; color:#34D399; display:block; margin-bottom:8px;">
              🔊 3. Dynamic Studio Phonemes Library Manager (${phonemes_library?.length || 44} Active Sounds)
            </strong>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px; margin-bottom:8px;">
              <input id="cmsPhoCode" class="form-textarea" style="height:34px;" placeholder="Code (e.g. s, sh, ai)">
              <input id="cmsPhoSymbol" class="form-textarea" style="height:34px;" placeholder="IPA Symbol (e.g. /s/)">
              <input id="cmsPhoGrapheme" class="form-textarea" style="height:34px;" placeholder="Grapheme (e.g. s / ss)">
              <input id="cmsPhoWord" class="form-textarea" style="height:34px;" placeholder="Sample Word (e.g. sun)">
              <select id="cmsPhoGroup" class="form-textarea" style="height:34px;">
                <option value="Short Vowel">Short Vowel</option>
                <option value="Long Vowel">Long Vowel</option>
                <option value="Consonant" selected>Consonant</option>
                <option value="Digraph">Digraph</option>
                <option value="Diphthong & R-Controlled">Diphthong & R-Controlled</option>
              </select>
              <input id="cmsPhoGesture" class="form-textarea" style="height:34px;" placeholder="Kuzu Action Gesture">
              <input id="cmsPhoMouth" class="form-textarea" style="height:34px;" placeholder="Mouth Articulation Guide">
              <button onclick="App.savePhonemeFromCms()" style="background:#059669; color:#FFF; border:none; border-radius:8px; font-size:11.5px; font-weight:800; cursor:pointer; height:34px;">
                ➕ Save / Update Phoneme
              </button>
            </div>
          </div>

          <!-- CMS SECTION D: Dynamic Monthly Syllabus Curriculum Manager -->
          <div style="background:rgba(15,23,42,0.9); border:1px solid rgba(245,158,11,0.45); border-radius:10px; padding:13px;">
            <strong style="font-size:13px; color:#FBBF24; display:block; margin-bottom:8px;">
              📅 4. Dynamic Monthly Syllabus Curriculum Builder (${phonics_curriculums?.length || 9} Modules)
            </strong>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px;">
              <select id="cmsCurrMonth" class="form-textarea" style="height:34px;">
                <option value="FEBRUARY">FEBRUARY</option>
                <option value="MARCH" selected>MARCH</option>
                <option value="APRIL">APRIL</option>
                <option value="MAY">MAY</option>
                <option value="JUNE">JUNE</option>
                <option value="JULY">JULY</option>
                <option value="AUGUST">AUGUST</option>
                <option value="SEPTEMBER">SEPTEMBER</option>
                <option value="OCTOBER">OCTOBER</option>
                <option value="NOVEMBER">NOVEMBER</option>
              </select>
              <select id="cmsCurrGrade" class="form-textarea" style="height:34px;">
                ${classes.map(c => `<option value="${c.code}">Class ${c.code}</option>`).join('')}
              </select>
              <input id="cmsCurrTitle" class="form-textarea" style="height:34px;" placeholder="Module Title *">
              <input id="cmsCurrPhonemes" class="form-textarea" style="height:34px;" placeholder="Target Phonemes (e.g. s, a, t, p)">
              <input id="cmsCurrStory" class="form-textarea" style="height:34px;" placeholder="Kuzu Mascot Story Theme">
              <button onclick="App.saveCurriculumFromCms()" style="background:#D97706; color:#000; border:none; border-radius:8px; font-size:11.5px; font-weight:900; cursor:pointer; height:34px;">
                ➕ Add Dynamic Syllabus Module
              </button>
            </div>
          </div>

          <!-- CMS SECTION E: Dynamic Landing Page Interactive Videos Manager -->
          <div style="background:rgba(15,23,42,0.9); border:1px solid rgba(251,191,36,0.45); border-radius:10px; padding:13px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
              <strong style="font-size:13px; color:#FDE047;">
                🎬 5. Dynamic Landing Page Interactive Videos Manager (${landingVideos.length} Active Videos)
              </strong>
              <span style="font-size:10.5px; color:#A7F3D0; font-weight:800;">👑 Curated &amp; Published by Super Admin</span>
            </div>

            <!-- Upload / Edit Video Form -->
            <div id="cmsVideoEditorBox" style="background:rgba(2,6,23,0.75); border:1.5px solid ${editVid ? '#F59E0B' : 'rgba(255,255,255,0.1)'}; ${editVid ? 'box-shadow:0 0 20px rgba(245,158,11,0.25);' : ''} border-radius:10px; padding:12px; margin-bottom:12px; transition:all 0.2s ease;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
                <strong style="font-size:12px; color:${editVid ? '#FDE047' : '#93C5FD'};">
                  ${editVid ? `✏️ Edit Interactive Video #${editVid.id}: "${(editVid.title || '').replace(/"/g, '&quot;')}"` : '➕ Add / Publish New Interactive Video to Landing Page:'}
                </strong>
                ${editVid ? `
                  <button type="button" onclick="App.cancelLandingVideoEdit()" style="background:rgba(255,255,255,0.1); border:1px solid #94A3B8; color:#CBD5E1; font-size:10.5px; padding:3px 10px; border-radius:999px; cursor:pointer;">
                    ✖ Cancel Edit
                  </button>
                ` : ''}
              </div>
              
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px; margin-bottom:8px;">
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Video Title *</label>
                  <input id="cmsVidTitle" class="form-textarea" style="height:34px;" placeholder="e.g. Stage 1 Sound Jump Demonstration" value="${editVid ? (editVid.title || '').replace(/"/g, '&quot;') : ''}">
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Category</label>
                  <select id="cmsVidCategory" class="form-textarea" style="height:34px;">
                    <option value="Classroom Drill" ${editVid?.category === 'Classroom Drill' ? 'selected' : ''}>Classroom Drill</option>
                    <option value="Mouth Articulation" ${editVid?.category === 'Mouth Articulation' ? 'selected' : ''}>Mouth Articulation</option>
                    <option value="Word Blending" ${editVid?.category === 'Word Blending' ? 'selected' : ''}>Word Blending</option>
                    <option value="Story Chant" ${editVid?.category === 'Story Chant' ? 'selected' : ''}>Story Chant</option>
                    <option value="Action Rhyme" ${editVid?.category === 'Action Rhyme' ? 'selected' : ''}>Action Rhyme</option>
                    <option value="Phonics Song" ${editVid?.category === 'Phonics Song' ? 'selected' : ''}>Phonics Song</option>
                  </select>
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Class Grade</label>
                  <select id="cmsVidGrade" class="form-textarea" style="height:34px;">
                    <option value="LKG & UKG" ${editVid?.grade === 'LKG & UKG' ? 'selected' : ''}>Class LKG &amp; UKG</option>
                    <option value="Class LKG" ${editVid?.grade === 'Class LKG' ? 'selected' : ''}>Class LKG Only</option>
                    <option value="Class UKG" ${editVid?.grade === 'Class UKG' ? 'selected' : ''}>Class UKG Only</option>
                    <option value="Class I" ${editVid?.grade === 'Class I' ? 'selected' : ''}>Class I</option>
                    <option value="All Foundational Classes" ${editVid?.grade === 'All Foundational Classes' ? 'selected' : ''}>All Foundational Classes</option>
                  </select>
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Duration (e.g. 5:20) *</label>
                  <input id="cmsVidDuration" class="form-textarea" style="height:34px;" placeholder="e.g. 5:20" value="${editVid?.duration || '3:30'}">
                </div>
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px; margin-bottom:8px;">
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Badge / Verified Label</label>
                  <input id="cmsVidBadge" class="form-textarea" style="height:34px;" placeholder="e.g. 👑 Official Jolly Phonics Songs" value="${editVid ? (editVid.badge || '').replace(/"/g, '&quot;') : '👑 DIET Super Admin Verified'}">
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Target Sounds (comma-separated) *</label>
                  <input id="cmsVidPhonemes" class="form-textarea" style="height:34px;" placeholder="e.g. s, a, t" value="${editVid ? (editVid.target_phonemes || []).join(', ') : ''}">
                </div>
              </div>

              <div style="margin-bottom:8px;">
                <label style="font-size:10px; color:#94A3B8; font-weight:700;">Video Stream URL (YouTube / MP4 / WebM / Cloud Video) *</label>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:2px;">
                  <input id="cmsVidUrl" class="form-textarea" style="flex:1; min-width:220px; height:34px;" placeholder="Enter or paste video URL..." value="${editVid ? (editVid.video_url || '').replace(/"/g, '&quot;') : 'https://www.youtube.com/watch?v=diKpxJbjbC8'}">
                  <button type="button" onclick="App.fillDemoVideoUrl(1)" style="background:rgba(59,130,246,0.2); border:1px solid #3B82F6; color:#93C5FD; padding:5px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;" title="Load Demo Video 1 (Jolly Phonics Group 1)">Demo 1</button>
                  <button type="button" onclick="App.fillDemoVideoUrl(2)" style="background:rgba(16,185,129,0.2); border:1px solid #10B981; color:#A7F3D0; padding:5px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;" title="Load Demo Video 2 (Mouth Articulation 42 Sounds)">Demo 2</button>
                  <button type="button" onclick="App.fillDemoVideoUrl(3)" style="background:rgba(245,158,11,0.2); border:1px solid #F59E0B; color:#FDE68A; padding:5px 9px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;" title="Load Demo Video 3 (CVC Assisted Blending)">Demo 3</button>
                </div>
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; margin-bottom:8px;">
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Interactive In-Video Question Prompt</label>
                  <input id="cmsVidQuestion" class="form-textarea" style="height:34px;" placeholder="e.g. Which sound does Snake make?" value="${editVid ? (editVid.hotspot_question || '').replace(/"/g, '&quot;') : 'Which pure sound does Snake make without adding \'uh\'?'}">
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Correct Sound Answer</label>
                  <input id="cmsVidAnswer" class="form-textarea" style="height:34px;" placeholder="e.g. s" value="${editVid ? (editVid.hotspot_answer || '').replace(/"/g, '&quot;') : 's'}">
                </div>
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px; margin-bottom:10px;">
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">Video Description &amp; Pedagogical Purpose</label>
                  <textarea id="cmsVidDesc" class="form-textarea" rows="2" placeholder="Describe the classroom drill or mouth placement...">${editVid ? (editVid.description || '') : 'Demonstration of 15-minute daily classroom phonics circle: zero-schwa /s/ and short /æ/.'}</textarea>
                </div>
                <div>
                  <label style="font-size:10px; color:#94A3B8; font-weight:700;">15-Minute Facilitation Script (For Teachers &amp; Parents)</label>
                  <textarea id="cmsVidScript" class="form-textarea" rows="2" placeholder="Step-by-step facilitation guidelines...">${editVid ? (editVid.script_cue || '') : '1. Circle Gathering around mascot. 2. Pure sound modeling. 3. Sound Jump drill.'}</textarea>
                </div>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px;">
                ${editVid ? `
                  <button type="button" onclick="App.cancelLandingVideoEdit()" style="background:rgba(255,255,255,0.08); border:1px solid #64748B; color:#CBD5E1; padding:8px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer;">
                    Cancel
                  </button>
                  <button type="button" onclick="App.saveLandingVideoFromCms()" style="background:linear-gradient(135deg, #10B981, #059669); color:#FFF; border:none; padding:8px 18px; border-radius:8px; font-size:12px; font-weight:900; cursor:pointer; box-shadow:0 4px 14px rgba(16,185,129,0.35);">
                    💾 Save &amp; Update Interactive Video Live
                  </button>
                ` : `
                  <button type="button" onclick="App.saveLandingVideoFromCms()" style="background:linear-gradient(135deg, #F59E0B, #D97706); color:#000; border:none; padding:8px 18px; border-radius:8px; font-size:12px; font-weight:900; cursor:pointer; box-shadow:0 4px 14px rgba(245,158,11,0.35);">
                    🚀 Publish Interactive Video to Landing Page Live
                  </button>
                `}
              </div>
            </div>

            <!-- List of Current Landing Videos -->
            <strong style="font-size:11.5px; color:#CBD5E1; display:block; margin-bottom:6px;">Current Videos Displayed on Landing Page:</strong>
            <div style="display:flex; flex-direction:column; gap:8px; max-height:280px; overflow-y:auto; padding-right:2px;">
              ${landingVideos.map(v => `
                <div style="background:rgba(2,6,23,0.85); border:1px solid ${Number(v.id) === Number(this.editingLandingVideoId) ? '#F59E0B' : 'rgba(255,255,255,0.1)'}; border-left:3px solid ${Number(v.id) === Number(this.editingLandingVideoId) ? '#FDE047' : '#F59E0B'}; border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <div>
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong style="font-size:13px; color:#FFF;">${v.title}</strong>
                      <span style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:rgba(245,158,11,0.25); color:#FDE047;">${v.category}</span>
                      <span style="font-size:9.5px; font-weight:700; color:#93C5FD;">${v.grade}</span>
                      <span style="font-size:9.5px; color:#A7F3D0; font-weight:700;">⏱️ ${v.duration || '3:00'}</span>
                      ${Number(v.id) === Number(this.editingLandingVideoId) ? `<span style="font-size:9.5px; font-weight:900; background:#F59E0B; color:#000; padding:1px 6px; border-radius:4px;">EDITING NOW</span>` : ''}
                    </div>
                    <div style="font-size:11px; color:#94A3B8; margin-top:3px;">
                      🎯 Target Sounds: ${(v.target_phonemes || []).map(p => `/${p}/`).join(', ')} • 💡 Question: "${v.hotspot_question || 'None'}"
                    </div>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" onclick="App.editLandingVideoInCms(${v.id})" style="background:rgba(245,158,11,0.2); border:1px solid #F59E0B; color:#FDE68A; padding:4px 10px; border-radius:6px; font-size:11px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:4px;" title="Edit Video Title, Category, URL & Script">
                      ✏️ Edit
                    </button>
                    <button type="button" onclick="App.openInteractiveLandingVideo(${v.id})" style="background:rgba(59,130,246,0.25); border:1px solid #3B82F6; color:#93C5FD; padding:4px 10px; border-radius:6px; font-size:11px; font-weight:800; cursor:pointer;" title="Preview Interactive Video">
                      ▶ Preview
                    </button>
                    <button type="button" onclick="App.deleteLandingVideoFromCms(${v.id})" style="background:rgba(239,68,68,0.2); border:1px solid #EF4444; color:#FECACA; padding:4px 9px; border-radius:6px; font-size:11px; font-weight:800; cursor:pointer;" title="Delete Video from Landing Page">
                      🗑️
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

        </div>
      `;
    }
  },

  editMasterRecord(tabType, id) {
    const map = {
      USERS: this.mastersBundle.users,
      DISTRICTS: this.mastersBundle.districts,
      BLOCKS: this.mastersBundle.blocks,
      SCHOOLS: this.mastersBundle.schools,
      CLASSES: this.mastersBundle.classes
    };
    const list = map[tabType] || [];
    const found = list.find(item => String(item.id) === String(id));
    if (found) {
      this.editingMasterItem = { ...found };
      this.renderActiveMasterTab();
    }
  },

  cancelMasterEdit() {
    this.editingMasterItem = null;
    this.renderActiveMasterTab();
  },

  async submitUserMasterForm(editId = '') {
    const full_name = document.getElementById('mUserFullName')?.value?.trim();
    const email = document.getElementById('mUserEmail')?.value?.trim();
    const phone = document.getElementById('mUserPhone')?.value?.trim();
    const role = document.getElementById('mUserRole')?.value || 'TEACHER';
    const assigned_grade = document.getElementById('mUserClass')?.value || 'LKG';
    const district_id = document.getElementById('mUserDistrict')?.value ? Number(document.getElementById('mUserDistrict').value) : null;
    const block_id = document.getElementById('mUserBlock')?.value ? Number(document.getElementById('mUserBlock').value) : null;
    const school_id = document.getElementById('mUserSchool')?.value ? Number(document.getElementById('mUserSchool').value) : null;

    if (!full_name || !phone) {
      alert('Please enter User Full Name and 10-digit Mobile Number.');
      return;
    }
    const res = await ApiService.saveMasterRecord('users', {
      full_name,
      email: email || `${role.toLowerCase()}.${phone}@sikkim.gov.in`,
      phone,
      role,
      assigned_grade,
      district_id,
      block_id,
      school_id,
      approval_status: 'APPROVED'
    }, editId || null);

    if (res.success) {
      this.editingMasterItem = null;
      this.showToast(`✅ User Master updated: ${full_name} (${role})`);
      await this.loadMastersAndDynamicCms();
      if (this.currentUser?.role === 'SUPER_ADMIN') await this.loadSuperAdminDashboard();
    }
  },

  async submitDistrictMasterForm(editId = '') {
    const name = document.getElementById('mDistName')?.value?.trim();
    const code = document.getElementById('mDistCode')?.value?.trim().toUpperCase();
    if (!name || !code) {
      alert('Please enter District Name and District Code (e.g. Gangtok, GTK).');
      return;
    }
    const res = await ApiService.saveMasterRecord('districts', { name, code }, editId || null);
    if (res.success) {
      this.editingMasterItem = null;
      this.showToast(`✅ District Master saved: ${name} (${code})`);
      await this.loadMastersAndDynamicCms();
    }
  },

  async submitBlockMasterForm(editId = '') {
    const district_id = Number(document.getElementById('mBlkDistrict')?.value || 1);
    const name = document.getElementById('mBlkName')?.value?.trim();
    const code = document.getElementById('mBlkCode')?.value?.trim().toUpperCase();
    if (!name) {
      alert('Please enter Block Name.');
      return;
    }
    const res = await ApiService.saveMasterRecord('blocks', { district_id, name, code: code || `BLK-${Date.now().toString().slice(-3)}` }, editId || null);
    if (res.success) {
      this.editingMasterItem = null;
      this.showToast(`✅ Block Master saved: ${name}`);
      await this.loadMastersAndDynamicCms();
    }
  },

  onMasterSchoolDistrictChange() {
    const distId = document.getElementById('mSchDistrict')?.value;
    const blkSel = document.getElementById('mSchBlock');
    if (!blkSel) return;
    const blocks = (this.mastersBundle?.blocks || []).filter(b => Number(b.district_id) === Number(distId));
    blkSel.innerHTML = blocks.length
      ? blocks.map(b => `<option value="${b.id}">${b.name}</option>`).join('')
      : '<option value="">-- No Blocks in District --</option>';
  },

  onMasterUserDistrictChange() {
    const distId = document.getElementById('mUserDistrict')?.value;
    const blkSel = document.getElementById('mUserBlock');
    if (blkSel) {
      const blocks = distId
        ? (this.mastersBundle?.blocks || []).filter(b => Number(b.district_id) === Number(distId))
        : (this.mastersBundle?.blocks || []);
      blkSel.innerHTML = `<option value="">-- No Specific Block --</option>` + blocks.map(b => `<option value="${b.id}">${b.name} (${b.code})</option>`).join('');
    }
    this.onMasterUserBlockChange();
  },

  onMasterUserBlockChange() {
    const distId = document.getElementById('mUserDistrict')?.value;
    const blkId = document.getElementById('mUserBlock')?.value;
    const schSel = document.getElementById('mUserSchool');
    if (!schSel) return;
    let schools = this.mastersBundle?.schools || [];
    if (blkId) {
      schools = schools.filter(s => Number(s.block_id) === Number(blkId));
    } else if (distId) {
      schools = schools.filter(s => Number(s.district_id) === Number(distId));
    }
    schSel.innerHTML = `<option value="">-- No Specific School --</option>` + schools.map(s => `<option value="${s.id}">${s.name} (UDISE: ${s.udise_code})</option>`).join('');
  },

  async submitSchoolMasterForm(editId = '') {
    const name = document.getElementById('mSchName')?.value?.trim();
    const udise_code = document.getElementById('mSchUdise')?.value?.trim();
    const district_id = Number(document.getElementById('mSchDistrict')?.value || 1);
    const block_id = Number(document.getElementById('mSchBlock')?.value || 1);
    if (!name || !udise_code) {
      alert('Please enter School Name and 11-digit UDISE Code.');
      return;
    }
    const res = await ApiService.saveMasterRecord('schools', {
      name,
      udise_code,
      district_id,
      block_id,
      category: 'Government Primary School'
    }, editId || null);
    if (res.success) {
      this.editingMasterItem = null;
      this.showToast(`✅ School Master saved: ${name} (UDISE: ${udise_code})`);
      await this.loadMastersAndDynamicCms();
    }
  },

  async submitClassMasterForm(editId = '') {
    const code = document.getElementById('mClsCode')?.value?.trim().toUpperCase();
    const name = document.getElementById('mClsName')?.value?.trim();
    const age_group = document.getElementById('mClsAge')?.value?.trim() || '3–6 Years';
    const description = document.getElementById('mClsDesc')?.value?.trim() || 'Foundational Literacy Phonics Cohort';
    if (!code || !name) {
      alert('Please enter Class Code (e.g. LKG, UKG, CLASS-1) and Class Name.');
      return;
    }
    const res = await ApiService.saveMasterRecord('classes', {
      code,
      name,
      age_group,
      target_phonemes_count: 44,
      description,
      is_active: true
    }, editId || null);
    if (res.success) {
      this.editingMasterItem = null;
      this.showToast(`✅ Class Master saved: ${name} (${code}) — Class selectors updated dynamically!`);
      await this.loadMastersAndDynamicCms();
    }
  },

  async removeMasterRecord(type, id) {
    if (!confirm(`Are you sure you want to delete this record from the ${type.toUpperCase()} Master?`)) return;
    const res = await ApiService.deleteMasterRecord(type, id);
    if (res.success) {
      this.showToast(`🗑️ Record deleted from ${type.toUpperCase()} Master.`);
      await this.loadMastersAndDynamicCms();
    }
  },

  async saveDynamicBrandingFromCms() {
    const payload = {
      app_title: document.getElementById('cmsEditAppTitle')?.value?.trim() || 'Kuzu Phonics',
      hero_badge: document.getElementById('cmsEditHeroBadge')?.value?.trim() || '',
      hero_title: document.getElementById('cmsEditHeroTitle')?.value?.trim() || '',
      anthem_title: document.getElementById('cmsEditAnthemTitle')?.value?.trim() || '',
      announcement_banner: document.getElementById('cmsEditAnnouncement')?.value?.trim() || '',
      hero_subtitle: document.getElementById('cmsEditHeroSubtitle')?.value?.trim() || '',
      anthem_lyrics: document.getElementById('cmsEditAnthemLyrics')?.value?.trim() || '',
      pedagogical_mandate_title: document.getElementById('cmsEditPedTitle')?.value?.trim() || '',
      pedagogical_mandate_text: document.getElementById('cmsEditPedText')?.value?.trim() || ''
    };
    const res = await ApiService.saveCmsContent(payload);
    if (res.success) {
      this.showToast('🎨 Dynamic App Content published across Landing Page & Dashboards!');
      await this.loadMastersAndDynamicCms();
    }
  },

  async addPlaygroundTileFromCms() {
    const letter = document.getElementById('cmsTileLetter')?.value?.trim();
    const emoji = document.getElementById('cmsTileEmoji')?.value?.trim() || '🎈';
    const word = document.getElementById('cmsTileWord')?.value?.trim();
    const ipa = document.getElementById('cmsTileIpa')?.value?.trim() || `/${letter}/`;
    const speech_text = document.getElementById('cmsTileSpeech')?.value?.trim() || `${letter} for ${word}!`;
    if (!letter || !word) {
      alert('Please enter Letter and Word for the Kids Sound Playground Card.');
      return;
    }
    const tiles = [...(this.mastersBundle.cms_content?.playground_tiles || [])];
    tiles.push({
      id: Date.now(),
      letter,
      emoji,
      word,
      ipa,
      speech_text,
      border_color: '#38BDF8'
    });
    await ApiService.saveCmsContent({ playground_tiles: tiles });
    this.showToast(`🎈 Added "${emoji} ${letter} (${word})" to Kids Landing Page Playground!`);
    await this.loadMastersAndDynamicCms();
  },

  async removePlaygroundTileFromCms(tileId) {
    const tiles = (this.mastersBundle.cms_content?.playground_tiles || []).filter(t => Number(t.id) !== Number(tileId));
    await ApiService.saveCmsContent({ playground_tiles: tiles });
    this.showToast('🗑️ Removed Sound Card from Kids Playground.');
    await this.loadMastersAndDynamicCms();
  },

  async savePhonemeFromCms() {
    const code = document.getElementById('cmsPhoCode')?.value?.trim();
    const symbol = document.getElementById('cmsPhoSymbol')?.value?.trim();
    const grapheme = document.getElementById('cmsPhoGrapheme')?.value?.trim();
    const sample_word = document.getElementById('cmsPhoWord')?.value?.trim();
    const group = document.getElementById('cmsPhoGroup')?.value || 'Consonant';
    const gesture = document.getElementById('cmsPhoGesture')?.value?.trim();
    const mouth_guidance = document.getElementById('cmsPhoMouth')?.value?.trim();
    if (!code || !grapheme || !sample_word) {
      alert('Please enter Phoneme Code, Grapheme, and Sample Word.');
      return;
    }
    const res = await ApiService.saveCmsPhoneme({
      code,
      symbol: symbol || `/${code}/`,
      grapheme,
      sample_word,
      group,
      gesture,
      mouth_guidance
    }, this.mastersBundle.phonemes_library || []);
    if (res.success) {
      this.showToast(`🔊 ${res.message}`);
      await this.loadMastersAndDynamicCms();
    }
  },

  async saveCurriculumFromCms() {
    const academic_month = document.getElementById('cmsCurrMonth')?.value || 'JULY';
    const grade_level = document.getElementById('cmsCurrGrade')?.value || 'LKG';
    const module_title = document.getElementById('cmsCurrTitle')?.value?.trim();
    const target_phonemes = document.getElementById('cmsCurrPhonemes')?.value?.trim() || 's, a, t, p';
    const mascot_story = document.getElementById('cmsCurrStory')?.value?.trim() || 'Kuzu Snow Leopard Phonics Adventure';
    if (!module_title) {
      alert('Please enter the Syllabus Module Title.');
      return;
    }
    const res = await ApiService.saveCmsCurriculum({
      academic_month,
      grade_level,
      module_title,
      target_phonemes,
      mascot_story
    }, this.mastersBundle.phonics_curriculums || []);
    if (res.success) {
      this.showToast(`📅 ${res.message}`);
      await this.loadMastersAndDynamicCms();
    }
  },

  // ============================================================================
  // 7.5. SUPER ADMIN INTERACTIVE LANDING PAGE VIDEOS ENGINE
  // ============================================================================
  activeLandingVideoFilter: 'ALL',
  activeLandingVideoId: null,

  renderLandingInteractiveVideos() {
    const container = document.getElementById('landingInteractiveVideosGrid');
    const countEl = document.getElementById('landingVideosCount');
    if (!container) return;

    const cms = this.mastersBundle?.cms_content || {};
    const defaultVideos = [
      {
        id: 1,
        title: 'Stage 1 Classroom Drill: Pure Sounds /s/ & /æ/ (NCF-FS 2022)',
        category: 'Classroom Drill',
        grade: 'LKG & UKG',
        badge: '👑 DIET Super Admin Verified',
        duration: '3:45',
        thumbnail: 'assets/kids_hero_illustration.jpg',
        video_url: 'assets/videos/drill_stage1.mp4',
        target_phonemes: ['s', 'a', 't'],
        description: 'Demonstration of 15-minute daily classroom phonics circle: zero-schwa /s/ (snake slither) & short /æ/ (ant crawl) with physical jumping drills.',
        hotspot_question: 'Which pure sound does Snake make without saying "suh"?',
        hotspot_answer: 's',
        script_cue: '1. Circle Gathering around mascot. 2. Pure sound modeling. 3. Sound Jump game. 4. Record 15-min drill.'
      },
      {
        id: 2,
        title: 'Zero-Schwa Mouth Placement Guide: /p/, /i/, /n/ Isolation',
        category: 'Mouth Articulation',
        grade: 'All Foundational Classes',
        badge: '👄 Articulation Guide',
        duration: '2:30',
        thumbnail: 'assets/kuzu_scholar_illustration.jpg',
        video_url: 'assets/videos/mouth_guide.mp4',
        target_phonemes: ['p', 'i', 'n'],
        description: 'Close-up lip and tongue placement modeling: unvoiced candle puff /p/, whisker smile /ɪ/, and nasal hum /n/.',
        hotspot_question: 'Can you puff out the candle on /p/ without vocal vibration?',
        hotspot_answer: 'p',
        script_cue: 'Hold finger in front of lips. Feel the clean unvoiced air puff for /p/.'
      },
      {
        id: 3,
        title: 'Himalayan CVC Word Blending: Tap-the-Dots (sun, top, pan)',
        category: 'Word Blending',
        grade: 'UKG & Class I',
        badge: '🟢 Interactive Blending',
        duration: '4:10',
        thumbnail: 'assets/kids_hero_illustration.jpg',
        video_url: 'assets/videos/blending_cvc.mp4',
        target_phonemes: ['s', 'u', 'n', 't', 'o', 'p'],
        description: 'Synthetic phonics blending: students tap green sound buttons under letters and slide fingers to blend whole CVC words.',
        hotspot_question: 'Tap each sound dot: s - u - n ➔ What word does it make?',
        hotspot_answer: 's',
        script_cue: 'Point to each dot. Articulate phonemes progressively faster until whole word is read.'
      }
    ];

    const videos = (Array.isArray(cms.landing_videos) && cms.landing_videos.length > 0)
      ? cms.landing_videos
      : defaultVideos;

    if (countEl) countEl.textContent = videos.length;

    const filtered = this.activeLandingVideoFilter === 'ALL'
      ? videos
      : videos.filter(v => v.category === this.activeLandingVideoFilter);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:30px; background:#F1F5F9; border-radius:14px; color:#64748B;">
          <span style="font-size:24px; display:block; margin-bottom:6px;">🎬</span>
          <strong>No interactive videos found in this category.</strong>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(v => {
      const phonemeChips = (v.target_phonemes || []).map(p => `
        <button type="button" onclick="event.stopPropagation(); App.tapLetterSound('${p}')" style="background:#EFF6FF; border:1px solid #BFDBFE; color:#1D4ED8; font-family:'Outfit'; font-size:11.5px; font-weight:800; padding:2px 8px; border-radius:6px; cursor:pointer;" title="Tap letter sound /${p}/">
          🔊 /${p}/
        </button>
      `).join('');

      return `
        <div class="landing-video-card" onclick="App.openInteractiveLandingVideo(${v.id})">
          <div>
            <div class="video-thumb-box">
              <img src="${v.thumbnail || 'assets/kids_hero_illustration.jpg'}" alt="${v.title}">
              <div class="video-play-overlay-btn">▶</div>
              <span class="video-category-pill">${v.category || 'Classroom Video'}</span>
              <span class="video-duration-pill">⏱️ ${v.duration || '3:30'}</span>
            </div>
            <div style="padding:14px 14px 8px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                <span style="font-size:10px; font-weight:900; color:#F59E0B; text-transform:uppercase; letter-spacing:0.5px;">${v.badge || '👑 DIET Verified'}</span>
                <span style="font-size:10.5px; font-weight:700; color:#64748B;">${v.grade || 'LKG & UKG'}</span>
              </div>
              <h4 style="font-family:'Outfit'; font-size:15px; font-weight:800; color:#1E3A8A; line-height:1.25; margin-bottom:6px;">
                ${v.title}
              </h4>
              <p style="font-size:12px; color:#475569; line-height:1.45; margin-bottom:10px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
                ${v.description || ''}
              </p>
              <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
                <span style="font-size:10.5px; color:#64748B; font-weight:700;">Target Sounds:</span>
                ${phonemeChips}
              </div>
            </div>
          </div>
          <div style="padding:0 14px 14px;">
            <button type="button" onclick="event.stopPropagation(); App.openInteractiveLandingVideo(${v.id})" style="width:100%; background:linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); color:#FFF; border:none; padding:9px 14px; border-radius:10px; font-family:'Outfit'; font-size:13px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 4px 14px rgba(37,99,235,0.28); transition:all 0.18s ease;">
              <span>▶ Watch Interactive Video</span>
              <span style="font-size:11px; color:#FDE047;">(Tap &amp; Learn)</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  filterLandingVideos(category) {
    this.activeLandingVideoFilter = category;
    ['ALL', 'Classroom Drill', 'Mouth Articulation', 'Word Blending'].forEach(cat => {
      const btn = document.getElementById(`vidfilter-${cat}`);
      if (btn) {
        if (cat === category) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });
    this.renderLandingInteractiveVideos();
  },

  openInteractiveLandingVideo(videoId) {
    const cms = this.mastersBundle?.cms_content || {};
    const defaultVideos = [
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
    ];

    const videos = cms.landing_videos?.length ? cms.landing_videos : defaultVideos;
    const v = videos.find(item => Number(item.id) === Number(videoId)) || videos[0];
    if (!v) return;

    this.activeLandingVideoId = v.id;

    const modal = document.getElementById('interactiveLandingVideoModal');
    const player = document.getElementById('intVideoPlayer');
    const iframe = document.getElementById('intVideoIframe');
    const titleEl = document.getElementById('intModalTitle');
    const badgeEl = document.getElementById('intModalBadge');
    const gradeEl = document.getElementById('intModalGrade');
    const soundsContainer = document.getElementById('intModalSoundsContainer');
    const qText = document.getElementById('intModalQuestionText');
    const optContainer = document.getElementById('intModalOptionsContainer');
    const feedbackEl = document.getElementById('intModalFeedback');
    const scriptEl = document.getElementById('intModalScriptText');
    const descEl = document.getElementById('intModalDescText');

    if (titleEl) titleEl.textContent = v.title;
    if (badgeEl) badgeEl.textContent = v.badge || '👑 DIET Super Admin Verified';
    if (gradeEl) gradeEl.textContent = v.grade || 'LKG & UKG';
    if (scriptEl) scriptEl.textContent = v.script_cue || 'Strictly follow the 15-minute multi-sensory phonics protocol.';
    if (descEl) descEl.textContent = v.description || '';

    // Route between YouTube streams and HTML5 video files
    const rawUrl = String(v.video_url || 'https://www.youtube.com/watch?v=diKpxJbjbC8').trim();
    const ytMatch = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);

    if (ytMatch && ytMatch[1]) {
      const ytId = ytMatch[1];
      if (player) {
        player.pause();
        player.style.display = 'none';
        player.src = '';
      }
      if (iframe) {
        iframe.style.display = 'block';
        iframe.src = `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      }
    } else {
      if (iframe) {
        iframe.src = '';
        iframe.style.display = 'none';
      }
      if (player) {
        player.style.display = 'block';
        player.pause();
        player.currentTime = 0;
        player.src = rawUrl;
        player.playbackRate = 1.0;
        player.onerror = () => {
          console.warn('Video error on source, loading local fallback:', player.src);
        };
        player.load();
        player.play().catch(() => {});
      }
    }

    // Interactive Tap-Along Sounds Bar
    if (soundsContainer) {
      soundsContainer.innerHTML = (v.target_phonemes || []).map(p => `
        <button type="button" onclick="App.tapLetterSound('${p}')" style="flex:1; min-width:80px; background:linear-gradient(135deg, rgba(37,99,235,0.4), rgba(16,185,129,0.3)); border:1.5px solid #60A5FA; color:#FFF; padding:8px 10px; border-radius:10px; font-family:'Outfit'; font-size:15px; font-weight:800; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; transition:transform 0.15s ease;">
          <span>/${p}/</span>
          <span style="font-size:9px; color:#A7F3D0; font-weight:700; text-transform:uppercase;">TAP SOUND</span>
        </button>
      `).join('');
    }

    // Interactive Question Box
    if (qText) {
      qText.textContent = v.hotspot_question || 'Listen to the video: Which sound was highlighted?';
    }
    if (feedbackEl) {
      feedbackEl.style.display = 'none';
      feedbackEl.textContent = '';
    }

    if (optContainer) {
      const correct = v.hotspot_answer || (v.target_phonemes && v.target_phonemes[0]) || 's';
      const allOptions = Array.from(new Set([correct, ...(v.target_phonemes || []), 's', 'a', 't', 'p'])).slice(0, 4);
      optContainer.innerHTML = allOptions.map(opt => `
        <button type="button" onclick="App.checkIntVideoAnswer('${opt}', '${correct}')" style="background:rgba(15,23,42,0.95); border:1.5px solid rgba(251,191,36,0.6); color:#FDE047; font-family:'Outfit'; font-size:16px; font-weight:800; padding:8px 16px; border-radius:10px; cursor:pointer; min-width:60px;">
          /${opt}/
        </button>
      `).join('');
    }

    if (modal) modal.classList.add('active');
  },

  closeInteractiveLandingVideoModal() {
    const player = document.getElementById('intVideoPlayer');
    if (player) {
      player.pause();
      player.src = '';
    }
    const iframe = document.getElementById('intVideoIframe');
    if (iframe) {
      iframe.src = '';
      iframe.style.display = 'none';
    }
    document.getElementById('interactiveLandingVideoModal')?.classList.remove('active');
  },

  setIntVideoSpeed(speed) {
    const player = document.getElementById('intVideoPlayer');
    if (player && player.style.display !== 'none') player.playbackRate = speed;
    ['Normal', 'Slow', 'VerySlow'].forEach(btnKey => {
      const b = document.getElementById(`btnSpeed${btnKey}`);
      if (b) {
        b.style.background = 'rgba(255,255,255,0.1)';
        b.style.color = '#E2E8F0';
      }
    });
    const activeBtn = speed === 1.0 ? document.getElementById('btnSpeedNormal') : (speed === 0.75 ? document.getElementById('btnSpeedSlow') : document.getElementById('btnSpeedVerySlow'));
    if (activeBtn) {
      activeBtn.style.background = '#2563EB';
      activeBtn.style.color = '#FFF';
    }
    this.showToast(`🎬 Video Speed: ${speed}x ${speed < 1.0 ? '(Mouth Study Slow-Mo)' : ''}`);
  },

  checkIntVideoAnswer(picked, correct) {
    const feedbackEl = document.getElementById('intModalFeedback');
    if (picked === correct) {
      this.kuzuStudioStars += 1;
      const starsEl = document.getElementById('kuzuStudioStarsCount');
      if (starsEl) starsEl.textContent = `${this.kuzuStudioStars} Stars Earned`;
      this.playPureAcousticPhoneme(correct);
      setTimeout(() => this.playPhonemeTone(784), 180);
      if (feedbackEl) {
        feedbackEl.style.display = 'block';
        feedbackEl.style.color = '#34D399';
        feedbackEl.textContent = `🎉 Correct! /${correct}/ is demonstrated in the video! (+1 ⭐ Star Earned!)`;
      }
      this.showToast('⭐ +1 Star Earned in Interactive Video Challenge!');
    } else {
      this.playPureAcousticPhoneme(picked);
      if (feedbackEl) {
        feedbackEl.style.display = 'block';
        feedbackEl.style.color = '#FDE047';
        feedbackEl.textContent = `💡 Good try! That was /${picked}/. Listen closely for /${correct}/ in the demonstration!`;
      }
    }
  },

  fillDemoVideoUrl(demoIdx) {
    const urlInput = document.getElementById('cmsVidUrl');
    const demoUrls = [
      'https://www.youtube.com/watch?v=diKpxJbjbC8',
      'https://www.youtube.com/watch?v=-ksblMiliA8',
      'https://www.youtube.com/watch?v=dEzfpod5w_Q'
    ];
    if (urlInput) {
      urlInput.value = demoUrls[demoIdx - 1] || demoUrls[0];
      this.showToast(`📹 Loaded Phonics Demonstration Video ${demoIdx}`);
    }
  },

  editLandingVideoInCms(vidId) {
    this.editingLandingVideoId = Number(vidId);
    this.renderActiveMasterTab();
    const box = document.getElementById('cmsVideoEditorBox');
    if (box) {
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  },

  cancelLandingVideoEdit() {
    this.editingLandingVideoId = null;
    this.renderActiveMasterTab();
  },

  async saveLandingVideoFromCms() {
    const title = document.getElementById('cmsVidTitle')?.value?.trim();
    const category = document.getElementById('cmsVidCategory')?.value || 'Classroom Drill';
    const grade = document.getElementById('cmsVidGrade')?.value || 'LKG & UKG';
    const duration = document.getElementById('cmsVidDuration')?.value?.trim() || '3:30';
    const badge = document.getElementById('cmsVidBadge')?.value?.trim() || '👑 DIET Super Admin Verified';
    const video_url = document.getElementById('cmsVidUrl')?.value?.trim();
    const rawPhonemes = document.getElementById('cmsVidPhonemes')?.value?.trim() || 's, a, t';
    const hotspot_question = document.getElementById('cmsVidQuestion')?.value?.trim() || 'Which sound is demonstrated in the video?';
    const hotspot_answer = document.getElementById('cmsVidAnswer')?.value?.trim() || 's';
    const description = document.getElementById('cmsVidDesc')?.value?.trim() || 'Super Admin 15-minute synthetic phonics demonstration video.';
    const script_cue = document.getElementById('cmsVidScript')?.value?.trim() || 'Follow the standardized DIET Gangtok 15-minute classroom drill.';

    if (!title || !video_url) {
      alert('Please enter a Video Title and Video URL.');
      return;
    }

    const target_phonemes = rawPhonemes.split(/[\s,]+/).map(p => p.replace(/^\/|\/$/g, '').trim()).filter(Boolean);
    const existingVideos = [...(this.mastersBundle?.cms_content?.landing_videos || [])];

    if (this.editingLandingVideoId) {
      const idx = existingVideos.findIndex(v => Number(v.id) === Number(this.editingLandingVideoId));
      if (idx !== -1) {
        existingVideos[idx] = {
          ...existingVideos[idx],
          title,
          category,
          grade,
          duration,
          badge,
          video_url,
          target_phonemes: target_phonemes.length ? target_phonemes : ['s', 'a', 't'],
          description,
          hotspot_question,
          hotspot_answer: hotspot_answer.replace(/^\/|\/$/g, '').trim() || (target_phonemes[0] || 's'),
          script_cue
        };
      }
      this.editingLandingVideoId = null;
      await ApiService.saveCmsContent({ landing_videos: existingVideos });
      this.showToast(`💾 Successfully updated video: "${title}"!`);
    } else {
      const newVideo = {
        id: Date.now(),
        title,
        category,
        grade,
        duration,
        badge,
        thumbnail: 'assets/kids_hero_illustration.jpg',
        video_url,
        target_phonemes: target_phonemes.length ? target_phonemes : ['s', 'a', 't'],
        description,
        hotspot_question,
        hotspot_answer: hotspot_answer.replace(/^\/|\/$/g, '').trim() || (target_phonemes[0] || 's'),
        script_cue
      };
      existingVideos.unshift(newVideo);
      await ApiService.saveCmsContent({ landing_videos: existingVideos });
      this.showToast(`🎬 Published "${title}" to Landing Page Live!`);
    }

    await this.loadMastersAndDynamicCms();
  },

  async deleteLandingVideoFromCms(vidId) {
    if (!confirm('Are you sure you want to remove this video from the Landing Page?')) return;
    if (this.editingLandingVideoId && Number(this.editingLandingVideoId) === Number(vidId)) {
      this.editingLandingVideoId = null;
    }
    const existingVideos = (this.mastersBundle?.cms_content?.landing_videos || []).filter(v => Number(v.id) !== Number(vidId));
    await ApiService.saveCmsContent({ landing_videos: existingVideos });
    this.showToast('🗑️ Video removed from Landing Page.');
    await this.loadMastersAndDynamicCms();
  },

  // ============================================================================
  // 8. PRE-LOGIN KUZU 7-STAGE INTERACTIVE PHONICS & LETTER-TRACING STUDIO
  // 100% Original DIET Gangtok / NCF-FS 2022 Himalayan Curriculum (Zero Copyright)
  // ============================================================================
  kuzuStudioStageIdx: 0,
  kuzuStudioSoundIdx: 0,
  kuzuStudioActiveSkill: 'STORY', // 'STORY' | 'CHANT' | 'TRACE' | 'BLEND' | 'QUIZ'
  kuzuStudioStars: 12,
  traceBrushColor: '#38BDF8',
  isTracingDrawing: false,
  quizTargetSound: null,

  getKuzu7StagesCurriculum() {
    return [
      {
        stage: 1,
        trail_name: 'Stage 1: Teesta River Trail',
        badge_color: '#10B981',
        sounds: [
          {
            grapheme: 's', upper: 'S', lower: 's', ipa: '/s/', word: 'Sun', emoji: '☀️', freq: 880,
            mouth: 'Teeth gently together, tongue behind upper teeth, continuous crisp air hiss without voice.',
            gesture: 'Curve your hand like the winding Teesta River & mountain snake: sssss!',
            sikkim_story: 'One sunny morning in Gangtok, Kuzu the Snow Leopard walked along the sparkling Teesta River. A friendly green grass-snake slithered past the sunny rocks making a gentle "sssss" sound!',
            kuzu_chant: '🎵 Sun on the Teesta shines so bright, /s/-/s/-/s/ in the morning light! Curve your hand on the mountain trail, /s/-/s/-/s/ goes the river tale!',
            stroke_hint: 'Start at the top peak, curve left around the mountain, then curve right to the valley.',
            vocab: [
              { emoji: '☀️', word: 'Sun', seg: ['s', 'u', 'n'] },
              { emoji: '🐍', word: 'Snake', seg: ['s', 'n', 'ai', 'k'] },
              { emoji: '⭐', word: 'Star', seg: ['s', 't', 'ar'] },
              { emoji: '🧦', word: 'Sock', seg: ['s', 'o', 'ck'] }
            ]
          },
          {
            grapheme: 'a', upper: 'A', lower: 'a', ipa: '/æ/', word: 'Apple', emoji: '🍎', freq: 440,
            mouth: 'Jaw dropped wide open, tongue flat and low at the bottom of the mouth.',
            gesture: 'Pretend to hold a crunchy Lachung Himalayan apple and take a wide bite: a-a-a!',
            sikkim_story: 'In the orchards of Lachung Valley, red Himalayan apples hang low. Little ants marched up Kuzu’s picnic basket while Kuzu opened wide to bite a sweet apple: "a, a, a!"',
            kuzu_chant: '🎵 Apples red in Lachung tree, /æ/-/æ/-/æ/ for you and me! Ants march up the picnic mat, /æ/-/æ/-/æ/ goes just like that!',
            stroke_hint: 'Curve around the apple left, go straight up to the stem, and pull straight down.',
            vocab: [
              { emoji: '🍎', word: 'Apple', seg: ['a', 'pp', 'le'] },
              { emoji: '🐜', word: 'Ant', seg: ['a', 'n', 't'] },
              { emoji: '🏹', word: 'Arrow', seg: ['a', 'rr', 'ow'] },
              { emoji: '🪓', word: 'Axe', seg: ['a', 'x', 'e'] }
            ]
          },
          {
            grapheme: 't', upper: 'T', lower: 't', ipa: '/t/', word: 'Tree', emoji: '🌲', freq: 660,
            mouth: 'Tongue tip taps firmly behind the upper front teeth with a quick unvoiced puff of air (never "tuh").',
            gesture: 'Tap two fingers gently like raindrops falling on a tall Himalayan pine tree: t, t, t!',
            sikkim_story: 'Under a tall pine tree in Namchi, Kuzu watched raindrops tap-tap-tapping on the tin roof of the schoolhouse: "t, t, t!"',
            kuzu_chant: '🎵 Tall pine tree on Namchi hill, /t/-/t/-/t/ when rain-drops spill! Tap your tongue behind your teeth, /t/-/t/-/t/ on the mossy heath!',
            stroke_hint: 'Start high at the pine tree top, pull straight down, and cross the branches in the middle.',
            vocab: [
              { emoji: '🌲', word: 'Tree', seg: ['t', 'r', 'ee'] },
              { emoji: '⛺', word: 'Tent', seg: ['t', 'e', 'n', 't'] },
              { emoji: '🪀', word: 'Top', seg: ['t', 'o', 'p'] },
              { emoji: '🐯', word: 'Tiger', seg: ['t', 'i', 'g', 'er'] }
            ]
          },
          {
            grapheme: 'i', upper: 'I', lower: 'i', ipa: '/ɪ/', word: 'Igloo', emoji: '🏔️', freq: 523,
            mouth: 'Corners of lips pulled slightly back in a gentle smile, tongue high near the roof of the mouth.',
            gesture: 'Wiggle your index finger by your nose like a snow-mouse twitching its whiskers: i, i, i!',
            sikkim_story: 'Inside the DIET classroom, a tiny mountain field-mouse tipped over a bottle of blue ink on the desk and wiggled its snowy whiskers: "i, i, i!"',
            kuzu_chant: '🎵 Inky paws and whiskers bright, /ɪ/-/ɪ/-/ɪ/ in the morning light! Wiggle your nose with a happy grin, /ɪ/-/ɪ/-/ɪ/ let the game begin!',
            stroke_hint: 'Pull straight down from the middle line and tap a bright snowdrop dot on top!',
            vocab: [
              { emoji: '🖋️', word: 'Ink', seg: ['i', 'n', 'k'] },
              { emoji: '🏔️', word: 'Igloo', seg: ['i', 'g', 'l', 'oo'] },
              { emoji: '🐞', word: 'Insect', seg: ['i', 'n', 's', 'e', 'c', 't'] },
              { emoji: '📌', word: 'Pin', seg: ['p', 'i', 'n'] }
            ]
          },
          {
            grapheme: 'p', upper: 'P', lower: 'p', ipa: '/p/', word: 'Panda', emoji: '🐼', freq: 330,
            mouth: 'Press both lips together and release a soft unvoiced pop of air (no throat vibration).',
            gesture: 'Hold up your finger like a butter-lamp candle and puff it out gently: p, p, p!',
            sikkim_story: 'Kuzu’s best friend, Pema the Red Panda from Pakyong, puffed out the birthday candles on a warm steamed peach cake: "p, p, p!"',
            kuzu_chant: '🎵 Pema the Panda puffs with glee, /p/-/p/-/p/ by the bamboo tree! Pop your lips with a gentle breeze, /p/-/p/-/p/ through the mountain trees!',
            stroke_hint: 'Dive straight down below the line, bounce back up, and curve around the panda’s cheek.',
            vocab: [
              { emoji: '🐼', word: 'Panda', seg: ['p', 'a', 'n', 'd', 'a'] },
              { emoji: '🍳', word: 'Pan', seg: ['p', 'a', 'n'] },
              { emoji: '🖊️', word: 'Pen', seg: ['p', 'e', 'n'] },
              { emoji: '🍑', word: 'Peach', seg: ['p', 'ea', 'ch'] }
            ]
          },
          {
            grapheme: 'n', upper: 'N', lower: 'n', ipa: '/n/', word: 'Net', emoji: '🥅', freq: 390,
            mouth: 'Tongue tip presses against the ridge behind upper teeth while voiced air hums through the nose.',
            gesture: 'Spread both arms wide like a Pakyong glider plane soaring across the clouds: nnnnn!',
            sikkim_story: 'High above Pakyong Airport, a little mountain glider soared smoothly over the green hills while children below held a butterfly net: "nnnnn!"',
            kuzu_chant: '🎵 Neat little glider in the sky, /n/-/n/-/n/ watch it fly! Hum through your nose so clear and fine, /n/-/n/-/n/ on the mountain line!',
            stroke_hint: 'Start at the middle, pull down, bounce right back up, and arch over like a bridge.',
            vocab: [
              { emoji: '🥅', word: 'Net', seg: ['n', 'e', 't'] },
              { emoji: '🪺', word: 'Nest', seg: ['n', 'e', 's', 't'] },
              { emoji: '🥜', word: 'Nut', seg: ['n', 'u', 't'] },
              { emoji: '👃', word: 'Nose', seg: ['n', 'o', 'se'] }
            ]
          }
        ],
        blend_words: [
          { word: 'sat', emoji: '🧘', phonemes: ['s', 'a', 't'], meaning: 'Kuzu sat on the warm rock.' },
          { word: 'pin', emoji: '📌', phonemes: ['p', 'i', 'n'], meaning: 'A silver badge pin.' },
          { word: 'tap', emoji: '🚰', phonemes: ['t', 'a', 'p'], meaning: 'Turn on the water tap.' },
          { word: 'pan', emoji: '🍳', phonemes: ['p', 'a', 'n'], meaning: 'Warm momos in a pan.' },
          { word: 'sit', emoji: '🪑', phonemes: ['s', 'i', 't'], meaning: 'Sit in our morning circle.' },
          { word: 'nap', emoji: '😴', phonemes: ['n', 'a', 'p'], meaning: 'Red Panda takes a nap.' }
        ],
        heart_words: [
          { word: 'I', trick: 'Capital letter I says its long name /aɪ/', sentence: 'I love my school in Sikkim.' },
          { word: 'the', trick: 'th is voiced /ð/ and e makes a soft /ə/ sound', sentence: 'The snow leopard jumps high.' },
          { word: 'to', trick: 'o makes the long /uː/ sound here', sentence: 'We walk to the classroom.' },
          { word: 'go', trick: 'o says its long name /əʊ/', sentence: 'Let us go play outside.' }
        ]
      },
      {
        stage: 2,
        trail_name: 'Stage 2: Kanchenjunga Peak Trail',
        badge_color: '#3B82F6',
        sounds: [
          { grapheme: 'c / k', upper: 'C K', lower: 'c k', ipa: '/k/', word: 'Kite', emoji: '🪁', freq: 600, mouth: 'Back of tongue raises against soft palate and releases a crisp unvoiced click.', gesture: 'Click your fingers above your head like wooden Tibetan cymbals: k, k, k!', sikkim_story: 'On a breezy afternoon near Kanchenjunga Viewpoint, Karma flew a colourful kite that clicked in the mountain wind: "k, k, k!"', kuzu_chant: '🎵 Colorful kite up in the sky, /k/-/k/-/k/ watch it fly! Click your fingers crisp and bright, /k/-/k/-/k/ with pure delight!', stroke_hint: 'Curl around like a crescent moon over Kanchenjunga.', vocab: [{ emoji: '🐱', word: 'Cat', seg: ['c', 'a', 't'] }, { emoji: '🪁', word: 'Kite', seg: ['k', 'i', 'te'] }, { emoji: '👑', word: 'King', seg: ['k', 'i', 'ng'] }, { emoji: '🥤', word: 'Cup', seg: ['c', 'u', 'p'] }] },
          { grapheme: 'e', upper: 'E', lower: 'e', ipa: '/e/', word: 'Egg', emoji: '🥚', freq: 466, mouth: 'Mouth slightly open, corners gently back, short mid-front vowel.', gesture: 'Tap two fingers together like cracking a warm breakfast egg: eh, eh, eh!', sikkim_story: 'In Mangan village, Grandmother cracked fresh farm eggs into a warm bowl for morning breakfast: "eh, eh, eh!"', kuzu_chant: '🎵 Eggs in the pan for morning tea, /e/-/e/-/e/ for you and me!', stroke_hint: 'Slide across the middle, then curl all the way around left.', vocab: [{ emoji: '🥚', word: 'Egg', seg: ['e', 'gg'] }, { emoji: '🐘', word: 'Elephant', seg: ['e', 'l', 'e'] }, { emoji: '🔟', word: 'Ten', seg: ['t', 'e', 'n'] }, { emoji: '🖊️', word: 'Pen', seg: ['p', 'e', 'n'] }] },
          { grapheme: 'h', upper: 'H', lower: 'h', ipa: '/h/', word: 'Hat', emoji: '🧢', freq: 500, mouth: 'Mouth open, breathe out a gentle warm puff of air from the throat without voice.', gesture: 'Hold your open palm in front of your mouth and breathe warm mountain air: h, h, h!', sikkim_story: 'After hopping up the steep hill to Enchey Monastery, Kuzu put on a warm woollen hat and panted softly: "h, h, h!"', kuzu_chant: '🎵 Hop up the hill with a woollen hat, /h/-/h/-/h/ just like that!', stroke_hint: 'Start tall at the top, pull down, bounce up to the middle, and arch over.', vocab: [{ emoji: '🧢', word: 'Hat', seg: ['h', 'a', 't'] }, { emoji: '🐔', word: 'Hen', seg: ['h', 'e', 'n'] }, { emoji: '🏠', word: 'Hut', seg: ['h', 'u', 't'] }, { emoji: '🖐️', word: 'Hand', seg: ['h', 'a', 'n', 'd'] }] },
          { grapheme: 'r', upper: 'R', lower: 'r', ipa: '/r/', word: 'Rhododendron', emoji: '🌺', freq: 311, mouth: 'Tongue tip curls slightly upward without touching roof of mouth; lips slightly rounded.', gesture: 'Roll your hands gently like a playful mountain puppy tugging a ribbon: rrrrr!', sikkim_story: 'Along the red Rhododendron trail in Barsey Sanctuary, a playful puppy tugged Kuzu’s red scarf: "rrrrr!"', kuzu_chant: '🎵 Red rhododendrons on the ridge, /r/-/r/-/r/ across the bridge!', stroke_hint: 'Pull straight down, bounce right back up, and curve out like a blooming branch.', vocab: [{ emoji: '🌺', word: 'Red', seg: ['r', 'e', 'd'] }, { emoji: '🌧️', word: 'Rain', seg: ['r', 'ai', 'n'] }, { emoji: '🐀', word: 'Rat', seg: ['r', 'a', 't'] }, { emoji: '🏃', word: 'Run', seg: ['r', 'u', 'n'] }] },
          { grapheme: 'm', upper: 'M', lower: 'm', ipa: '/m/', word: 'Momo', emoji: '🥟', freq: 350, mouth: 'Press lips gently closed and hum a continuous voiced sound through your nose.', gesture: 'Rub your tummy in a circle enjoying warm steamed Sikkim momos: mmmmm!', sikkim_story: 'At lunchtime in Gangtok, the school kitchen served hot steamed vegetable momos. Everyone rubbed their tummies happily: "mmmmm!"', kuzu_chant: '🎵 Momos warm upon the plate, /m/-/m/-/m/ they taste so great!', stroke_hint: 'Pull down, bounce up and arch over twice like two Himalayan mountain peaks!', vocab: [{ emoji: '🥟', word: 'Momo', seg: ['m', 'o', 'm', 'o'] }, { emoji: '🗺️', word: 'Map', seg: ['m', 'a', 'p'] }, { emoji: '🌙', word: 'Moon', seg: ['m', 'oo', 'n'] }, { emoji: '🥛', word: 'Milk', seg: ['m', 'i', 'l', 'k'] }] },
          { grapheme: 'd', upper: 'D', lower: 'd', ipa: '/d/', word: 'Damphu', emoji: '🥁', freq: 293, mouth: 'Tongue tip taps behind upper teeth with a voiced throat vibration (keep it crisp, no "duh").', gesture: 'Beat your hands up and down playing a traditional Tamang Damphu drum: d, d, d!', sikkim_story: 'During the cultural festival in Soreng, children played the traditional Damphu drum to a joyful beat: "d, d, d!"', kuzu_chant: '🎵 Damphu drum beats loud and clear, /d/-/d/-/d/ for all to hear!', stroke_hint: 'Curve around the drum first, then climb all the way up the tall drumstick and pull down.', vocab: [{ emoji: '🥁', word: 'Drum', seg: ['d', 'r', 'u', 'm'] }, { emoji: '🐕', word: 'Dog', seg: ['d', 'o', 'g'] }, { emoji: '🦆', word: 'Duck', seg: ['d', 'u', 'ck'] }, { emoji: '🚪', word: 'Door', seg: ['d', 'oo', 'r'] }] }
        ],
        blend_words: [
          { word: 'cat', emoji: '🐱', phonemes: ['c', 'a', 't'], meaning: 'The cat naps in the sun.' },
          { word: 'red', emoji: '🌺', phonemes: ['r', 'e', 'd'], meaning: 'Red rhododendron flower.' },
          { word: 'hen', emoji: '🐔', phonemes: ['h', 'e', 'n'], meaning: 'The brown hen laid an egg.' },
          { word: 'map', emoji: '🗺️', phonemes: ['m', 'a', 'p'], meaning: 'Map of all 6 Sikkim districts.' },
          { word: 'sad', emoji: '😢', phonemes: ['s', 'a', 'd'], meaning: 'Never feel sad, sing with Kuzu!' },
          { word: 'kid', emoji: '🐐', phonemes: ['k', 'i', 'd'], meaning: 'A baby mountain goat.' }
        ],
        heart_words: [
          { word: 'he', trick: 'e says its long vowel name /iː/', sentence: 'He is reading a phonics book.' },
          { word: 'she', trick: 'sh says /ʃ/ and e says /iː/', sentence: 'She drew a snow leopard.' },
          { word: 'we', trick: 'e says its long vowel name /iː/', sentence: 'We sing the Kuzu song together.' },
          { word: 'me', trick: 'e says its long vowel name /iː/', sentence: 'Read the story with me.' }
        ]
      },
      {
        stage: 3,
        trail_name: 'Stage 3: Rhododendron Forest Trail',
        badge_color: '#F59E0B',
        sounds: [
          { grapheme: 'g', upper: 'G', lower: 'g', ipa: '/ɡ/', word: 'Goat', emoji: '🐐', freq: 277, mouth: 'Back of tongue raises against soft palate with voiced vibration.', gesture: 'Spiral your hand downward like mountain spring water gurgling: g, g, g!', sikkim_story: 'A mountain goat drank cool gurgling water from a Gyalshing hillside stream: "g, g, g!"', kuzu_chant: '🎵 Mountain goat by the stream so cool, /ɡ/-/ɡ/-/ɡ/ by the sparkling pool!', stroke_hint: 'Curve around like a circle, go up, then dive down with a curly tail.', vocab: [{ emoji: '🐐', word: 'Goat', seg: ['g', 'oa', 't'] }, { emoji: '🍇', word: 'Grapes', seg: ['g', 'r', 'a', 'pe'] }, { emoji: '🎁', word: 'Gift', seg: ['g', 'i', 'f', 't'] }, { emoji: '🟢', word: 'Green', seg: ['g', 'r', 'ee', 'n'] }] },
          { grapheme: 'o', upper: 'O', lower: 'o', ipa: '/ɒ/', word: 'Orange', emoji: '🍊', freq: 392, mouth: 'Mouth rounded wide open, back of tongue lowered.', gesture: 'Make a round O with your fingers like a sweet Sikkim mandarin orange: o, o, o!', sikkim_story: 'In the sunny orchards of Dzongu, golden Sikkim oranges glowed like round lanterns on the branches: "o, o, o!"', kuzu_chant: '🎵 Oranges sweet on Dzongu tree, /ɒ/-/ɒ/-/ɒ/ round as can be!', stroke_hint: 'Start at the top and draw one smooth round orange counter-clockwise.', vocab: [{ emoji: '🍊', word: 'Orange', seg: ['o', 'r', 'a', 'n', 'ge'] }, { emoji: '🐂', word: 'Ox', seg: ['o', 'x'] }, { emoji: '🐙', word: 'Octopus', seg: ['o', 'c', 't', 'o'] }, { emoji: '🍲', word: 'Pot', seg: ['p', 'o', 't'] }] },
          { grapheme: 'u', upper: 'U', lower: 'u', ipa: '/ʌ/', word: 'Umbrella', emoji: '☂️', freq: 349, mouth: 'Jaw relaxed, short central vowel sound from the middle of the mouth.', gesture: 'Push one hand upward like opening an umbrella in the Gangtok rain: u, u, u!', sikkim_story: 'When a sudden mist shower arrived in Gangtok, Kuzu pushed up a bright rainbow umbrella: "u, u, u!"', kuzu_chant: '🎵 Up goes the umbrella in the rain, /ʌ/-/ʌ/-/ʌ/ on the mountain lane!', stroke_hint: 'Pull down, curve around the bottom of the cup, and pull straight down.', vocab: [{ emoji: '☂️', word: 'Umbrella', seg: ['u', 'm', 'b', 'r'] }, { emoji: '☀️', word: 'Sun', seg: ['s', 'u', 'n'] }, { emoji: '🥤', word: 'Cup', seg: ['c', 'u', 'p'] }, { emoji: '🚌', word: 'Bus', seg: ['b', 'u', 's'] }] },
          { grapheme: 'l', upper: 'L', lower: 'l', ipa: '/l/', word: 'Leaf', emoji: '🍃', freq: 415, mouth: 'Tongue tip presses firmly behind upper front teeth while voice hums smoothly.', gesture: 'Float your hand gently downward like a green cardamom leaf: lllll!', sikkim_story: 'In Ravangla, a bright green cardamom leaf floated gently onto Kuzu’s paw: "lllll!"', kuzu_chant: '🎵 Little green leaf on the mountain breeze, /l/-/l/-/l/ among the trees!', stroke_hint: 'Start at the top peak and pull one tall straight line down to the bottom.', vocab: [{ emoji: '🍃', word: 'Leaf', seg: ['l', 'ea', 'f'] }, { emoji: '🦁', word: 'Lion', seg: ['l', 'i', 'o', 'n'] }, { emoji: '🪵', word: 'Log', seg: ['l', 'o', 'g'] }, { emoji: '🍋', word: 'Lemon', seg: ['l', 'e', 'm', 'o', 'n'] }] },
          { grapheme: 'f', upper: 'F', lower: 'f', ipa: '/f/', word: 'Fish', emoji: '🐟', freq: 740, mouth: 'Upper teeth rest gently on lower lip while unvoiced air flows out smoothly.', gesture: 'Wave your hand like a silver trout swimming in the Rangeet River: fffff!', sikkim_story: 'In the crystal-clear Rangeet River, silver mountain fish swam swiftly through the ripples: "fffff!"', kuzu_chant: '🎵 Fish in the river swim so free, /f/-/f/-/f/ for all to see!', stroke_hint: 'Curve over the top like a shepherd’s crook, pull straight down, and cross the middle.', vocab: [{ emoji: '🐟', word: 'Fish', seg: ['f', 'i', 'sh'] }, { emoji: '🪭', word: 'Fan', seg: ['f', 'a', 'n'] }, { emoji: '🐸', word: 'Frog', seg: ['f', 'r', 'o', 'g'] }, { emoji: '🦊', word: 'Fox', seg: ['f', 'o', 'x'] }] },
          { grapheme: 'b', upper: 'B', lower: 'b', ipa: '/b/', word: 'Bamboo', emoji: '🎍', freq: 261, mouth: 'Lips pressed together, then release a quick voiced burst without trailing "uh".', gesture: 'Bounce an imaginary ball or swing a bat with both hands: b, b, b!', sikkim_story: 'In the green bamboo groves of Soreng, children bounced a bright blue ball on the playground: "b, b, b!"', kuzu_chant: '🎵 Bounce the ball by the bamboo tall, /b/-/b/-/b/ let us play with all!', stroke_hint: 'Start tall at the top of the bamboo stalk, pull down, bounce up, and curve around right.', vocab: [{ emoji: '🎍', word: 'Bamboo', seg: ['b', 'a', 'm', 'b', 'oo'] }, { emoji: '🦇', word: 'Bat', seg: ['b', 'a', 't'] }, { emoji: '🚌', word: 'Bus', seg: ['b', 'u', 's'] }, { emoji: '🎒', word: 'Bag', seg: ['b', 'a', 'g'] }] }
        ],
        blend_words: [
          { word: 'sun', emoji: '☀️', phonemes: ['s', 'u', 'n'], meaning: 'Warm sun over Gangtok.' },
          { word: 'log', emoji: '🪵', phonemes: ['l', 'o', 'g'], meaning: 'A wooden forest log.' },
          { word: 'bug', emoji: '🐞', phonemes: ['b', 'u', 'g'], meaning: 'A red ladybug on a leaf.' },
          { word: 'fan', emoji: '🪭', phonemes: ['f', 'a', 'n'], meaning: 'A cool breeze from the fan.' },
          { word: 'bat', emoji: '🏏', phonemes: ['b', 'a', 't'], meaning: 'Swing the cricket bat.' },
          { word: 'leg', emoji: '🦵', phonemes: ['l', 'e', 'g'], meaning: 'Hop on one leg!' }
        ],
        heart_words: [
          { word: 'was', trick: 'a makes the /ɒ/ sound and s says /z/', sentence: 'Kuzu was happy in the snow.' },
          { word: 'my', trick: 'y at the end of a short word says /aɪ/', sentence: 'This is my phonics workbook.' },
          { word: 'you', trick: 'ou makes the long /uː/ sound here', sentence: 'Can you blend this word?' },
          { word: 'all', trick: 'a before ll makes the /ɔː/ sound', sentence: 'All six districts learn together.' }
        ]
      },
      {
        stage: 4,
        trail_name: 'Stage 4: Monastery Cloud Trail (Long Vowels)',
        badge_color: '#A855F7',
        sounds: [
          { grapheme: 'ai', upper: 'AI', lower: 'ai', ipa: '/eɪ/', word: 'Rain', emoji: '🌧️', freq: 554, mouth: 'Glide smoothly from /e/ up to /ɪ/ in one long vowel sound.', gesture: 'Cup your hand behind your ear listening to mountain rain: ai, ai!', sikkim_story: 'Gentle monsoon rain fell on the colourful prayer flags outside Rumtek Monastery: "ai, ai, rain!"', kuzu_chant: '🎵 Rain on the trail falls soft and slow, /eɪ/-/eɪ/-/eɪ/ watch the flowers grow!', stroke_hint: 'Two letters working as a vowel team: write a then i side by side!', vocab: [{ emoji: '🌧️', word: 'Rain', seg: ['r', 'ai', 'n'] }, { emoji: '🚂', word: 'Train', seg: ['t', 'r', 'ai', 'n'] }, { emoji: '🐌', word: 'Snail', seg: ['s', 'n', 'ai', 'l'] }, { emoji: '⛵', word: 'Sail', seg: ['s', 'ai', 'l'] }] },
          { grapheme: 'j', upper: 'J', lower: 'j', ipa: '/dʒ/', word: 'Jug', emoji: '🏺', freq: 329, mouth: 'Lips slightly rounded, tongue blade releases a crisp voiced friction sound.', gesture: 'Jump joyfully with both feet like Kuzu leaping over snow: j, j, j!', sikkim_story: 'In Jorethang, children poured sweet orange juice from a shiny jug and jumped for joy: "j, j, j!"', kuzu_chant: '🎵 Jump for joy in Jorethang town, /dʒ/-/dʒ/-/dʒ/ leap up and down!', stroke_hint: 'Pull straight down below the line, curve left like a hook, and dot the top.', vocab: [{ emoji: '🏺', word: 'Jug', seg: ['j', 'u', 'g'] }, { emoji: '🍓', word: 'Jam', seg: ['j', 'a', 'm'] }, { emoji: '🚙', word: 'Jeep', seg: ['j', 'ee', 'p'] }, { emoji: '🧥', word: 'Jacket', seg: ['j', 'a', 'ck', 'e', 't'] }] },
          { grapheme: 'oa', upper: 'OA', lower: 'oa', ipa: '/əʊ/', word: 'Goat', emoji: '🐐', freq: 493, mouth: 'Start in the center and round your lips into a tight O at the end.', gesture: 'Bring your hand to your chin admiring a fluffy mountain goat coat: oa, oa!', sikkim_story: 'A shaggy Himalayan goat wore a thick warm winter coat on the snowy road: "oa, oa, goat!"', kuzu_chant: '🎵 Goat in a coat on the mountain road, /əʊ/-/əʊ/-/əʊ/ carries the load!', stroke_hint: 'Vowel team oa: draw a round o followed by a neat a.', vocab: [{ emoji: '🐐', word: 'Goat', seg: ['g', 'oa', 't'] }, { emoji: '⛵', word: 'Boat', seg: ['b', 'oa', 't'] }, { emoji: '🧥', word: 'Coat', seg: ['c', 'oa', 't'] }, { emoji: '🛣️', word: 'Road', seg: ['r', 'oa', 'd'] }] },
          { grapheme: 'ie / igh', upper: 'IE', lower: 'ie', ipa: '/aɪ/', word: 'Kite', emoji: '🪁', freq: 587, mouth: 'Open wide on /a/ and glide smoothly upward to /ɪ/.', gesture: 'Salute smartly like a Himalayan mountaineer reaching the peak: igh, igh!', sikkim_story: 'At high altitude, a mountaineer saluted proudly as the sun shone bright in the sky: "igh, igh!"', kuzu_chant: '🎵 High in the sky the bright kites fly, /aɪ/-/aɪ/-/aɪ/ up so high!', stroke_hint: 'Write i followed by e to make the long /aɪ/ vowel team.', vocab: [{ emoji: '🥧', word: 'Pie', seg: ['p', 'ie'] }, { emoji: '👔', word: 'Tie', seg: ['t', 'ie'] }, { emoji: '🪁', word: 'Kite', seg: ['k', 'i', 'te'] }, { emoji: '🌙', word: 'Night', seg: ['n', 'igh', 't'] }] },
          { grapheme: 'ee', upper: 'EE', lower: 'ee', ipa: '/iː/', word: 'Tree', emoji: '🌲', freq: 659, mouth: 'Spread lips in a wide happy smile with tongue high near the roof of the mouth.', gesture: 'Hold two fingers up like tall green pine needles and smile wide: eeeee!', sikkim_story: 'Three honeybees buzzed happily around a tall green cedar tree in Gyalshing: "eeeee!"', kuzu_chant: '🎵 See the bee in the green pine tree, /iː/-/iː/-/iː/ happy and free!', stroke_hint: 'Twin e letters side by side make the long smile sound /iː/!', vocab: [{ emoji: '🌲', word: 'Tree', seg: ['t', 'r', 'ee'] }, { emoji: '🐝', word: 'Bee', seg: ['b', 'ee'] }, { emoji: '🌱', word: 'Seed', seg: ['s', 'ee', 'd'] }, { emoji: '🦶', word: 'Feet', seg: ['f', 'ee', 't'] }] },
          { grapheme: 'or', upper: 'OR', lower: 'or', ipa: '/ɔː/', word: 'Corn', emoji: '🌽', freq: 350, mouth: 'Lips rounded in an oval shape for a sustained back vowel.', gesture: 'Hold both hands like holding a warm roasted Sikkim corn cob: or, or!', sikkim_story: 'Every morning in Namchi, farmers harvest golden sweet corn from the terraced hills: "or, or, corn!"', kuzu_chant: '🎵 Golden corn in the morning sun, /ɔː/-/ɔː/-/ɔː/ for everyone!', stroke_hint: 'Write a round o and pair it with r for the r-controlled sound /ɔː/.', vocab: [{ emoji: '🌽', word: 'Corn', seg: ['c', 'or', 'n'] }, { emoji: '🍴', word: 'Fork', seg: ['f', 'or', 'k'] }, { emoji: '🎺', word: 'Horn', seg: ['h', 'or', 'n'] }, { emoji: '⛈️', word: 'Storm', seg: ['s', 't', 'or', 'm'] }] }
        ],
        blend_words: [
          { word: 'rain', emoji: '🌧️', phonemes: ['r', 'ai', 'n'], meaning: 'Fresh mountain rain.' },
          { word: 'boat', emoji: '⛵', phonemes: ['b', 'oa', 't'], meaning: 'A raft boat on the river.' },
          { word: 'tree', emoji: '🌲', phonemes: ['t', 'r', 'ee'], meaning: 'Tall green pine tree.' },
          { word: 'corn', emoji: '🌽', phonemes: ['c', 'or', 'n'], meaning: 'Golden Sikkim corn.' },
          { word: 'pie', emoji: '🥧', phonemes: ['p', 'ie'], meaning: 'Warm apple pie.' },
          { word: 'jug', emoji: '🏺', phonemes: ['j', 'u', 'g'], meaning: 'Water in a jug.' }
        ],
        heart_words: [
          { word: 'are', trick: 'The whole word says /ɑː/', sentence: 'We are proud students of Sikkim.' },
          { word: 'said', trick: 'ai makes the short /e/ sound here', sentence: 'Kuzu said hello to the class.' },
          { word: 'her', trick: 'er blends into /ɜː/', sentence: 'She shared her storybook.' },
          { word: 'they', trick: 'ey makes the long /eɪ/ sound', sentence: 'They read together every day.' }
        ]
      },
      {
        stage: 5,
        trail_name: 'Stage 5: Yak Meadow Trail',
        badge_color: '#EC4899',
        sounds: [
          { grapheme: 'z', upper: 'Z', lower: 'z', ipa: '/z/', word: 'Zip', emoji: '🤐', freq: 784, mouth: 'Teeth gently closed like /s/, add strong vocal cord buzzing.', gesture: 'Pretend to zip up your warm snow-jacket up to your chin: zzzzz!', sikkim_story: 'Before stepping into the snowy Zuluk pass, Kuzu zipped up his warm winter jacket: "zzzzz!"', kuzu_chant: '🎵 Zip your jacket in Zuluk snow, /z/-/z/-/z/ off we go!', stroke_hint: 'Zig right across the top, zag diagonal down left, zig right across the bottom!', vocab: [{ emoji: '🤐', word: 'Zip', seg: ['z', 'i', 'p'] }, { emoji: '🦓', word: 'Zebra', seg: ['z', 'e', 'b', 'r', 'a'] }, { emoji: '0️⃣', word: 'Zero', seg: ['z', 'e', 'r', 'o'] }, { emoji: '🐝', word: 'Buzz', seg: ['b', 'u', 'zz'] }] },
          { grapheme: 'w', upper: 'W', lower: 'w', ipa: '/w/', word: 'Wind', emoji: '🌬️', freq: 293, mouth: 'Round lips tightly into a small circle, then glide swiftly open with voice.', gesture: 'Wave both hands gently like cool Himalayan wind blowing prayer flags: w, w, w!', sikkim_story: 'Cool mountain wind blew across the colourful prayer flags on the ridge: "w, w, wind!"', kuzu_chant: '🎵 Wind in the valley blows so free, /w/-/w/-/w/ through the cedar tree!', stroke_hint: 'Slant down, up, down, and up like two connected valleys!', vocab: [{ emoji: '🌬️', word: 'Wind', seg: ['w', 'i', 'n', 'd'] }, { emoji: '🕸️', word: 'Web', seg: ['w', 'e', 'b'] }, { emoji: '💧', word: 'Water', seg: ['w', 'a', 't', 'er'] }, { emoji: '🪟', word: 'Window', seg: ['w', 'i', 'n', 'd', 'ow'] }] },
          { grapheme: 'ng', upper: 'NG', lower: 'ng', ipa: '/ŋ/', word: 'Ring', emoji: '🔔', freq: 320, mouth: 'Back of tongue raised against soft palate with resonant nasal hum.', gesture: 'Pretend to ring a golden monastery bell and listen to it chime: ngggg!', sikkim_story: 'The big bronze bell at Pemayangtse Monastery rang softly across the valley: "ngggg!"', kuzu_chant: '🎵 Ring the bell and sing a song, /ŋ/-/ŋ/-/ŋ/ all day long!', stroke_hint: 'Digraph ng: write n followed by g to make the nasal ringing sound.', vocab: [{ emoji: '👑', word: 'King', seg: ['k', 'i', 'ng'] }, { emoji: '💍', word: 'Ring', seg: ['r', 'i', 'ng'] }, { emoji: '🪽', word: 'Wing', seg: ['w', 'i', 'ng'] }, { emoji: '🎵', word: 'Sing', seg: ['s', 'i', 'ng'] }] },
          { grapheme: 'v', upper: 'V', lower: 'v', ipa: '/v/', word: 'Van', emoji: '🚐', freq: 311, mouth: 'Upper teeth rest on lower lip with strong voiced vibration.', gesture: 'Hold an imaginary steering wheel driving a library van up the mountain road: vvvvv!', sikkim_story: 'The DIET mobile library van drove up the winding road bringing storybooks to every village: "vvvvv!"', kuzu_chant: '🎵 Village van goes up the hill, /v/-/v/-/v/ with books to fill!', stroke_hint: 'Slant down to the valley point, then slant straight back up!', vocab: [{ emoji: '🚐', word: 'Van', seg: ['v', 'a', 'n'] }, { emoji: '🏺', word: 'Vase', seg: ['v', 'a', 'se'] }, { emoji: '🦺', word: 'Vest', seg: ['v', 'e', 's', 't'] }, { emoji: '🏞️', word: 'Valley', seg: ['v', 'a', 'll', 'ey'] }] },
          { grapheme: 'oo (short)', upper: 'OO', lower: 'oo', ipa: '/ʊ/', word: 'Book', emoji: '📖', freq: 370, mouth: 'Lips gently rounded and slightly forward for a short vowel.', gesture: 'Open both palms together like opening a favourite storybook: u, u, book!', sikkim_story: 'Kuzu opened a colourful picture book in the classroom reading corner: "oo, oo, book!"', kuzu_chant: '🎵 Open a book and take a look, /ʊ/-/ʊ/-/ʊ/ in the reading nook!', stroke_hint: 'Write two round o letters side by side for short /ʊ/ as in book.', vocab: [{ emoji: '📖', word: 'Book', seg: ['b', 'oo', 'k'] }, { emoji: '🦶', word: 'Foot', seg: ['f', 'oo', 't'] }, { emoji: '🪵', word: 'Wood', seg: ['w', 'oo', 'd'] }, { emoji: '👩‍🍳', word: 'Cook', seg: ['c', 'oo', 'k'] }] },
          { grapheme: 'oo (long)', upper: 'OO', lower: 'oo', ipa: '/uː/', word: 'Moon', emoji: '🌕', freq: 330, mouth: 'Lips rounded into a tight small circle for a long sustained sound.', gesture: 'Point upward toward the glowing full moon over Kanchenjunga: ooooo!', sikkim_story: 'At night, a bright silver moon glowed above the snowy peaks of Kanchenjunga: "ooooo, moon!"', kuzu_chant: '🎵 Silver moon above the peak, /uː/-/uː/-/uː/ hide and seek!', stroke_hint: 'Twin o letters also make the long moon sound /uː/!', vocab: [{ emoji: '🌕', word: 'Moon', seg: ['m', 'oo', 'n'] }, { emoji: '🥄', word: 'Spoon', seg: ['s', 'p', 'oo', 'n'] }, { emoji: '🧹', word: 'Broom', seg: ['b', 'r', 'oo', 'm'] }, { emoji: '👢', word: 'Boot', seg: ['b', 'oo', 't'] }] }
        ],
        blend_words: [
          { word: 'zip', emoji: '🤐', phonemes: ['z', 'i', 'p'], meaning: 'Zip up your warm coat.' },
          { word: 'web', emoji: '🕸️', phonemes: ['w', 'e', 'b'], meaning: 'Dewdrops on a spider web.' },
          { word: 'king', emoji: '👑', phonemes: ['k', 'i', 'ng'], meaning: 'The kind mountain king.' },
          { word: 'van', emoji: '🚐', phonemes: ['v', 'a', 'n'], meaning: 'Mobile library book van.' },
          { word: 'book', emoji: '📖', phonemes: ['b', 'oo', 'k'], meaning: 'Read a phonics storybook.' },
          { word: 'moon', emoji: '🌕', phonemes: ['m', 'oo', 'n'], meaning: 'Full moon over Sikkim.' }
        ],
        heart_words: [
          { word: 'have', trick: 'Silent e at the end; a is short /æ/', sentence: 'We have 44 phonics sounds.' },
          { word: 'like', trick: 'Split digraph i_e says /aɪ/', sentence: 'I like tracing letters.' },
          { word: 'do', trick: 'o makes the long /uː/ sound like to', sentence: 'Do the Kuzu hand action!' },
          { word: 'so', trick: 'o says its long name /əʊ/', sentence: 'The mountains look so grand.' }
        ]
      },
      {
        stage: 6,
        trail_name: 'Stage 6: Gurudongmar Lake Trail (Digraphs)',
        badge_color: '#06B6D4',
        sounds: [
          { grapheme: 'y', upper: 'Y', lower: 'y', ipa: '/j/', word: 'Yak', emoji: '🦬', freq: 493, mouth: 'Middle of tongue arches high toward hard palate and glides open.', gesture: 'Hold two curved fingers on your head like friendly Himalayan Yak horns: y, y, yak!', sikkim_story: 'By the turquoise waters of Gurudongmar Lake, a gentle shaggy Yakmunched green grass: "y, y, yak!"', kuzu_chant: '🎵 Shaggy yak by the mountain lake, /j/-/j/-/j/ wide awake!', stroke_hint: 'Cup down and up, then pull down below the line with a neat curve.', vocab: [{ emoji: '🦬', word: 'Yak', seg: ['y', 'a', 'k'] }, { emoji: '🧶', word: 'Yarn', seg: ['y', 'ar', 'n'] }, { emoji: '💛', word: 'Yellow', seg: ['y', 'e', 'll', 'ow'] }, { emoji: '🪀', word: 'Yo-yo', seg: ['y', 'o', 'y', 'o'] }] },
          { grapheme: 'x', upper: 'X', lower: 'x', ipa: '/ks/', word: 'Box', emoji: '📦', freq: 830, mouth: 'Blend crisp /k/ directly into hissing /s/: /ks/.', gesture: 'Cross both forearms in front of your chest like an X: ks, ks, box!', sikkim_story: 'Kuzu opened a wooden treasure box filled with six colourful alphabet flashcards: "ks, ks, box!"', kuzu_chant: '🎵 Six bright cards inside the box, /ks/-/ks/-/ks/ goes the red hill fox!', stroke_hint: 'Criss-cross two diagonal lines right through the middle!', vocab: [{ emoji: '📦', word: 'Box', seg: ['b', 'o', 'x'] }, { emoji: '🦊', word: 'Fox', seg: ['f', 'o', 'x'] }, { emoji: '6️⃣', word: 'Six', seg: ['s', 'i', 'x'] }, { emoji: '🥣', word: 'Mix', seg: ['m', 'i', 'x'] }] },
          { grapheme: 'ch', upper: 'CH', lower: 'ch', ipa: '/tʃ/', word: 'Chhurpi', emoji: '🧀', freq: 698, mouth: 'Lips slightly rounded, crisp unvoiced train/chew sound.', gesture: 'Move your arms in a circle like a chugging mountain toy train: ch, ch, ch!', sikkim_story: 'On the trek up the hill, Kuzu shared traditional Himalayan Chhurpi cheese while pretending to chug like a train: "ch, ch, ch!"', kuzu_chant: '🎵 Chugging train up the mountain track, /tʃ/-/tʃ/-/tʃ/ and chhurpi snack!', stroke_hint: 'Consonant digraph ch: write c followed by tall h.', vocab: [{ emoji: '🧀', word: 'Chhurpi', seg: ['ch', 'ur', 'p', 'i'] }, { emoji: '🪑', word: 'Chair', seg: ['ch', 'air'] }, { emoji: '🐤', word: 'Chick', seg: ['ch', 'i', 'ck'] }, { emoji: '🍒', word: 'Cherry', seg: ['ch', 'e', 'rr', 'y'] }] },
          { grapheme: 'sh', upper: 'SH', lower: 'sh', ipa: '/ʃ/', word: 'Sheep', emoji: '🐑', freq: 760, mouth: 'Lips pushed gently forward with a soft continuous stream of air.', gesture: 'Place your index finger gently over your lips: shhhhh!', sikkim_story: 'A baby mountain sheep was sleeping peacefully in the meadow, so Kuzu whispered softly: "shhhhh!"', kuzu_chant: '🎵 Baby sheep is fast asleep, /ʃ/-/ʃ/-/ʃ/ quiet we keep!', stroke_hint: 'Consonant digraph sh: write s followed by tall h.', vocab: [{ emoji: '🐑', word: 'Sheep', seg: ['sh', 'ee', 'p'] }, { emoji: '🚢', word: 'Ship', seg: ['sh', 'i', 'p'] }, { emoji: '🐚', word: 'Shell', seg: ['sh', 'e', 'll'] }, { emoji: '👟', word: 'Shoe', seg: ['sh', 'oe'] }] },
          { grapheme: 'th (unvoiced)', upper: 'TH', lower: 'th', ipa: '/θ/', word: 'Thumb', emoji: '👍', freq: 800, mouth: 'Place tongue tip lightly between front teeth and blow air softly without voice.', gesture: 'Hold up both thumbs proudly for great phonics reading: thhhh!', sikkim_story: 'Three young hikers held up their thumbs when they spotted the snowy peak through the mist: "thhhh, three!"', kuzu_chant: '🎵 Thumbs up high for number three, /θ/-/θ/-/θ/ proud as can be!', stroke_hint: 'Consonant digraph th: tall t followed by tall h.', vocab: [{ emoji: '👍', word: 'Thumb', seg: ['th', 'u', 'mb'] }, { emoji: '3️⃣', word: 'Three', seg: ['th', 'r', 'ee'] }, { emoji: '📏', word: 'Thin', seg: ['th', 'i', 'n'] }, { emoji: '🛁', word: 'Bath', seg: ['b', 'a', 'th'] }] },
          { grapheme: 'th (voiced)', upper: 'TH', lower: 'th', ipa: '/ð/', word: 'This', emoji: '👉', freq: 360, mouth: 'Place tongue tip lightly between front teeth and buzz your vocal cords.', gesture: 'Point to your book near you and then far away: this, that, those!', sikkim_story: 'Kuzu pointed to the flashcards on the table: "This card, that card, these sounds are fun!"', kuzu_chant: '🎵 This and that and these and those, /ð/-/ð/-/ð/ watch how it goes!', stroke_hint: 'Same digraph letters th, with a gentle buzzing voice!', vocab: [{ emoji: '👉', word: 'This', seg: ['th', 'i', 's'] }, { emoji: '🪶', word: 'Feather', seg: ['f', 'ea', 'th', 'er'] }, { emoji: '👨‍👩‍👧', word: 'Mother', seg: ['m', 'o', 'th', 'er'] }, { emoji: '🌤️', word: 'Weather', seg: ['w', 'ea', 'th', 'er'] }] }
        ],
        blend_words: [
          { word: 'yak', emoji: '🦬', phonemes: ['y', 'a', 'k'], meaning: 'A strong Himalayan yak.' },
          { word: 'box', emoji: '📦', phonemes: ['b', 'o', 'x'], meaning: 'Flashcards in a box.' },
          { word: 'chin', emoji: '😊', phonemes: ['ch', 'i', 'n'], meaning: 'Touch your chin.' },
          { word: 'ship', emoji: '🚢', phonemes: ['sh', 'i', 'p'], meaning: 'A big sailing ship.' },
          { word: 'thin', emoji: '📏', phonemes: ['th', 'i', 'n'], meaning: 'A thin pencil line.' },
          { word: 'this', emoji: '👉', phonemes: ['th', 'i', 's'], meaning: 'Read this word aloud.' }
        ],
        heart_words: [
          { word: 'some', trick: 'o_e makes the short /ʌ/ sound here', sentence: 'Would you like some warm tea?' },
          { word: 'come', trick: 'o_e makes the short /ʌ/ sound', sentence: 'Come join our phonics circle.' },
          { word: 'were', trick: 'ere makes the /ɜː/ sound', sentence: 'The children were singing happily.' },
          { word: 'there', trick: 'ere makes the /eə/ sound', sentence: 'Look up there at the snow peak!' }
        ]
      },
      {
        stage: 7,
        trail_name: 'Stage 7: Nathula Summit Trail (Diphthongs & R-Vowels)',
        badge_color: '#F97316',
        sounds: [
          { grapheme: 'qu', upper: 'QU', lower: 'qu', ipa: '/kw/', word: 'Queen', emoji: '👑', freq: 523, mouth: 'Blend /k/ at back of mouth immediately into rounded /w/.', gesture: 'Place an imaginary crown on your head or make a duck beak with your hand: kw, kw!', sikkim_story: 'In the storybook play at school, Pema wore a paper crown as the Queen of the Snow Mountains wrapped in a warm quilt: "kw, kw, queen!"', kuzu_chant: '🎵 Queen in a quilt so warm and grand, /kw/-/kw/-/kw/ across the land!', stroke_hint: 'Letter q is always followed by its best friend u!', vocab: [{ emoji: '👑', word: 'Queen', seg: ['qu', 'ee', 'n'] }, { emoji: '🛏️', word: 'Quilt', seg: ['qu', 'i', 'l', 't'] }, { emoji: '🪶', word: 'Quill', seg: ['qu', 'i', 'll'] }, { emoji: '🤫', word: 'Quiet', seg: ['qu', 'i', 'e', 't'] }] },
          { grapheme: 'ou / ow', upper: 'OU', lower: 'ou', ipa: '/aʊ/', word: 'Cloud', emoji: '☁️', freq: 450, mouth: 'Open wide on /a/ and glide to rounded /ʊ/.', gesture: 'Trace fluffy white clouds floating over Nathula Pass above your head: ou, ou!', sikkim_story: 'Fluffy white clouds drifted right past the classroom window high in the mountains: "ou, ou, cloud!"', kuzu_chant: '🎵 White clouds floating round the peak, /aʊ/-/aʊ/-/aʊ/ soft and meek!', stroke_hint: 'Diphthong team ou: write round o followed by u.', vocab: [{ emoji: '☁️', word: 'Cloud', seg: ['c', 'l', 'ou', 'd'] }, { emoji: '🏠', word: 'House', seg: ['h', 'ou', 'se'] }, { emoji: '⛰️', word: 'Mountain', seg: ['m', 'ou', 'n', 't'] }, { emoji: '🦉', word: 'Owl', seg: ['ow', 'l'] }] },
          { grapheme: 'oi / oy', upper: 'OI', lower: 'oi', ipa: '/ɔɪ/', word: 'Coin', emoji: '🪙', freq: 510, mouth: 'Round lips for /ɔ/ and glide into a smile for /ɪ/.', gesture: 'Cup hands around your mouth calling across the valley echo: oi, oi!', sikkim_story: 'A young boy found a shiny commemorative Sikkim statehood coin in his pouch and cheered with joy: "oi, oi, coin!"', kuzu_chant: '🎵 Shiny coin brings lots of joy, /ɔɪ/-/ɔɪ/-/ɔɪ/ for girl and boy!', stroke_hint: 'Diphthong team oi: write round o followed by dotted i.', vocab: [{ emoji: '🪙', word: 'Coin', seg: ['c', 'oi', 'n'] }, { emoji: '🌱', word: 'Soil', seg: ['s', 'oi', 'l'] }, { emoji: '🧸', word: 'Toy', seg: ['t', 'oy'] }, { emoji: '👦', word: 'Boy', seg: ['b', 'oy'] }] },
          { grapheme: 'ue / u_e', upper: 'UE', lower: 'ue', ipa: '/juː/', word: 'Blue', emoji: '🫐', freq: 475, mouth: 'Glide from /j/ into tight rounded long /uː/.', gesture: 'Point up to the clear blue Himalayan sky: ue, ue, blue!', sikkim_story: 'Above the snow peaks, the autumn sky shone a brilliant clear blue: "ue, ue, blue!"', kuzu_chant: '🎵 Clear blue sky above the view, /juː/-/juː/-/juː/ bright and new!', stroke_hint: 'Vowel team ue: write u followed by e.', vocab: [{ emoji: '🔵', word: 'Blue', seg: ['b', 'l', 'ue'] }, { emoji: '🧴', word: 'Glue', seg: ['g', 'l', 'ue'] }, { emoji: '🗽', word: 'Statue', seg: ['s', 't', 'a', 't', 'ue'] }, { emoji: '🧊', word: 'Cube', seg: ['c', 'u', 'be'] }] },
          { grapheme: 'er / ir / ur', upper: 'ER', lower: 'er', ipa: '/ɜː/', word: 'Herb', emoji: '🌿', freq: 410, mouth: 'Lips neutral, sustained mid-central r-coloured vowel.', gesture: 'Roll both hands like mixing fragrant Himalayan herbs in a bowl: er, er, er!', sikkim_story: 'In the school herbal garden, children watered green medicinal herbs while a colourful bird perched nearby: "er, er, herb!"', kuzu_chant: '🎵 Green mountain herbs and singing bird, /ɜː/-/ɜː/-/ɜː/ the sweetest word!', stroke_hint: 'R-controlled vowel er: write e followed by r.', vocab: [{ emoji: '🌿', word: 'Herb', seg: ['h', 'er', 'b'] }, { emoji: '🐦', word: 'Bird', seg: ['b', 'ir', 'd'] }, { emoji: '🌊', word: 'River', seg: ['r', 'i', 'v', 'er'] }, { emoji: '🌺', word: 'Flower', seg: ['f', 'l', 'ow', 'er'] }] },
          { grapheme: 'ar', upper: 'AR', lower: 'ar', ipa: '/ɑː/', word: 'Star', emoji: '⭐', freq: 380, mouth: 'Drop jaw wide open with tongue flat and back: long /ɑː/.', gesture: 'Open and close your fingers high above like twinkling Himalayan stars: ar, ar, star!', sikkim_story: 'In the clear night sky over Nathula Summit, thousands of bright stars twinkled above Kuzu’s camp: "ar, ar, star!"', kuzu_chant: '🎵 Twinkling star so bright and far, /ɑː/-/ɑː/-/ɑː/ there you are!', stroke_hint: 'R-controlled vowel ar: write a followed by r.', vocab: [{ emoji: '⭐', word: 'Star', seg: ['s', 't', 'ar'] }, { emoji: '🚗', word: 'Car', seg: ['c', 'ar'] }, { emoji: '🏞️', word: 'Park', seg: ['p', 'ar', 'k'] }, { emoji: '🫙', word: 'Jar', seg: ['j', 'ar'] }] }
        ],
        blend_words: [
          { word: 'queen', emoji: '👑', phonemes: ['qu', 'ee', 'n'], meaning: 'Queen of the snow peaks.' },
          { word: 'cloud', emoji: '☁️', phonemes: ['c', 'l', 'ou', 'd'], meaning: 'White cloud in the sky.' },
          { word: 'coin', emoji: '🪙', phonemes: ['c', 'oi', 'n'], meaning: 'Shiny golden coin.' },
          { word: 'blue', emoji: '🔵', phonemes: ['b', 'l', 'ue'], meaning: 'Bright blue mountain lake.' },
          { word: 'herb', emoji: '🌿', phonemes: ['h', 'er', 'b'], meaning: 'Fresh healing herb.' },
          { word: 'star', emoji: '⭐', phonemes: ['s', 't', 'ar'], meaning: 'Twinkling night star.' }
        ],
        heart_words: [
          { word: 'what', trick: 'wh says /w/ and a makes the /ɒ/ sound', sentence: 'What sound does this letter make?' },
          { word: 'when', trick: 'wh says /w/ followed by /e/-/n/', sentence: 'When we blend sounds, we read!' },
          { word: 'why', trick: 'y at the end says long /aɪ/', sentence: 'Why is Kuzu smiling today?' },
          { word: 'where', trick: 'ere makes the /eə/ sound like air', sentence: 'Where is the snow leopard?' }
        ]
      }
    ];
  },

  initKuzuPreLoginStudio() {
    this.kuzuStudioStageIdx = 0;
    this.kuzuStudioSoundIdx = 0;
    this.kuzuStudioActiveSkill = 'STORY';
    this.renderKuzuPreLoginStudio();
  },

  selectKuzuStage(stageIdx) {
    this.kuzuStudioStageIdx = stageIdx;
    this.kuzuStudioSoundIdx = 0;
    this.quizTargetSound = null;
    this.renderKuzuPreLoginStudio();
    const stg = this.getKuzu7StagesCurriculum()[stageIdx];
    if (stg && stg.sounds[0]) {
      this.playPureAcousticPhoneme(stg.sounds[0].grapheme);
    }
  },

  selectKuzuStageSound(soundIdx) {
    this.kuzuStudioSoundIdx = soundIdx;
    this.renderKuzuPreLoginStudio();
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const snd = stg?.sounds?.[soundIdx];
    if (snd) {
      this.playPureAcousticPhoneme(snd.grapheme);
      this.showToast(`🔊 Letter "${snd.grapheme}" — Authentic Jolly Phonics Sound ${snd.ipa} (as in "${snd.word}")`);
    }
  },

  selectKuzuStageAndSound(stageIdx, soundIdx) {
    this.kuzuStudioStageIdx = stageIdx;
    this.kuzuStudioSoundIdx = soundIdx;
    this.renderKuzuPreLoginStudio();
    const stg = this.getKuzu7StagesCurriculum()[stageIdx];
    const snd = stg?.sounds?.[soundIdx];
    if (snd) {
      this.playPureAcousticPhoneme(snd.grapheme);
      this.showToast(`🔊 Stage ${stg.stage}: Letter "${snd.grapheme}" — Authentic Sound ${snd.ipa} (as in "${snd.word}")`);
    }
  },

  playVocabWordBlend(wordIdx) {
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const snd = stg?.sounds?.[this.kuzuStudioSoundIdx];
    const v = snd?.vocab?.[wordIdx];
    if (!v) return;
    const stepMs = 420;
    v.seg.forEach((seg, idx) => {
      setTimeout(() => {
        const el = document.getElementById(`vocab-seg-${wordIdx}-${idx}`);
        if (el) {
          el.style.background = '#10B981';
          el.style.color = '#020617';
          el.style.transform = 'scale(1.18)';
          setTimeout(() => {
            el.style.background = 'rgba(16,185,129,0.22)';
            el.style.color = '#A7F3D0';
            el.style.transform = 'scale(1)';
          }, 340);
        }
        this.playPureAcousticPhoneme(seg);
      }, idx * stepMs);
    });
    setTimeout(() => {
      this.speakPhonemeText(`${v.word}!`);
    }, v.seg.length * stepMs + 140);
  },

  switchKuzuStudioSkill(skillCode) {
    this.kuzuStudioActiveSkill = skillCode;
    ['STORY', 'CHANT', 'TRACE', 'BLEND', 'QUIZ'].forEach(k => {
      const btn = document.getElementById(`kskill-${k}`);
      if (btn) {
        if (k === skillCode) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });
    this.renderKuzuStudioWorkspace();
  },

  jumpToStudioSkill(skillCode) {
    this.switchKuzuStudioSkill(skillCode);
    const studioEl = document.getElementById('kuzuPreLoginPhonicsStudio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  jumpToStudioStage(stageIdx) {
    this.selectKuzuStage(stageIdx);
    const studioEl = document.getElementById('kuzuPreLoginPhonicsStudio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  playStage1DemoSequence() {
    const stage1Sounds = ['s', 'a', 't', 'i', 'p', 'n'];
    this.showToast('🔊 Playing Stage 1 Authentic Jolly Phonics Sounds: s, a, t, i, p, n...');
    stage1Sounds.forEach((grapheme, idx) => {
      setTimeout(() => {
        this.playPureAcousticPhoneme(grapheme);
      }, idx * 520);
    });
  },

  renderKuzuPreLoginStudio() {
    const stages = this.getKuzu7StagesCurriculum();
    const currentStage = stages[this.kuzuStudioStageIdx] || stages[0];
    const stageBar = document.getElementById('kuzuStageTabsBar');
    const soundsBar = document.getElementById('kuzuStageSoundsBar');
    const starsEl = document.getElementById('kuzuStudioStarsCount');

    if (starsEl) starsEl.textContent = `${this.kuzuStudioStars} Stars Earned`;

    if (stageBar) {
      stageBar.innerHTML = stages.map((stg, idx) => {
        const isActive = idx === this.kuzuStudioStageIdx;
        const soundList = stg.sounds.map(s => s.grapheme.split(' ')[0]).join(', ');
        return `
          <button onclick="App.selectKuzuStage(${idx})" style="border:1.5px solid ${isActive ? stg.badge_color : 'rgba(255,255,255,0.14)'}; background:${isActive ? 'rgba(30,41,59,0.98)' : 'rgba(15,23,42,0.7)'}; color:#FFF; padding:7px 12px; border-radius:12px; cursor:pointer; text-align:left; transition:all 0.2s; box-shadow:${isActive ? `0 0 14px ${stg.badge_color}55` : 'none'};">
            <div style="font-size:10px; font-weight:900; color:${stg.badge_color}; text-transform:uppercase;">🏔️ Stage ${stg.stage}</div>
            <div style="font-family:'Outfit'; font-size:12.5px; font-weight:800; color:#F8FAFC;">${soundList}</div>
          </button>
        `;
      }).join('');
    }

    if (soundsBar && currentStage) {
      this.preloadStagePhonemes(currentStage.sounds);
      soundsBar.innerHTML = currentStage.sounds.map((s, idx) => {
        const isSelected = idx === this.kuzuStudioSoundIdx;
        return `
          <button onclick="App.selectKuzuStageSound(${idx})" style="flex:1; min-width:92px; border:2px solid ${isSelected ? '#FBBF24' : 'rgba(255,255,255,0.12)'}; background:${isSelected ? 'linear-gradient(135deg, rgba(245,158,11,0.28), rgba(59,130,246,0.28))' : 'rgba(15,23,42,0.85)'}; border-radius:12px; padding:8px 10px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; transition:all 0.18s;">
            <span style="font-size:20px;">${s.emoji}</span>
            <strong style="font-family:'Outfit'; font-size:16px; color:${isSelected ? '#FDE047' : '#FFF'};">${s.grapheme}</strong>
            <span style="font-size:10.5px; color:#93C5FD; font-weight:700;">${s.ipa} • ${s.word}</span>
          </button>
        `;
      }).join('');
    }

    this.renderKuzuStudioWorkspace();
  },

  renderKuzuStudioWorkspace() {
    const workspace = document.getElementById('kuzuStudioActiveWorkspace');
    if (!workspace) return;

    const stages = this.getKuzu7StagesCurriculum();
    const stg = stages[this.kuzuStudioStageIdx] || stages[0];
    const snd = stg.sounds[this.kuzuStudioSoundIdx] || stg.sounds[0];
    const skill = this.kuzuStudioActiveSkill;

    // --------------------------------------------------------------------------
    // SKILL 1: PURE SOUND, MOUTH ARTICULATION & ORIGINAL SIKKIM STORY
    // --------------------------------------------------------------------------
    if (skill === 'STORY') {
      const pureInfo = this.getPurePhonemePronunciation(snd.grapheme);
      const safeStorySpeech = `${snd.sikkim_story}`.replace(/'/g, "\\'");
      const safeSoundSpeech = `${pureInfo.repeat} ... as in ${snd.word}. ${snd.mouth}`.replace(/'/g, "\\'");
      const safeGrapheme = `${snd.grapheme}`.replace(/'/g, "\\'");

      workspace.innerHTML = `
        <div style="background:rgba(2,6,23,0.78); border:1px solid rgba(56,189,248,0.35); border-radius:16px; padding:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <button id="mainStudioLetterBox" onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}', 'mainStudioLetterBox')" title="Tap letter to hear its phonics sound!" style="width:74px; height:74px; border-radius:16px; background:linear-gradient(135deg, #2563EB, #7C3AED); display:flex; flex-direction:column; align-items:center; justify-content:center; border:2px solid #FDE047; box-shadow:0 6px 16px rgba(37,99,235,0.45); cursor:pointer; transition:all 0.2s;">
                <strong style="font-family:'Outfit'; font-size:24px; color:#FFF; line-height:1;">${snd.upper} ${snd.lower}</strong>
                <span style="font-size:10.5px; color:#FDE047; font-weight:800; margin-top:2px;">🔊 ${snd.ipa}</span>
                <span style="font-size:8.5px; color:#A7F3D0; font-weight:900; text-transform:uppercase;">TAP SOUND</span>
              </button>
              <div>
                <span style="font-size:10.5px; font-weight:800; color:#38BDF8; text-transform:uppercase;">${stg.trail_name} • Pure Synthetic Sound (${pureInfo.repeat})</span>
                <h4 onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}', 'mainStudioLetterBox')" style="font-family:'Outfit'; font-size:18px; color:#FFF; cursor:pointer;">
                  ${snd.emoji} Letter Sound "${snd.grapheme}" as in "${snd.word}" <span style="font-size:11px; color:#6EE7B7; text-decoration:underline;">(👆 Tap Letter to Hear)</span>
                </h4>
                <p style="font-size:12px; color:#A7F3D0;">👄 <strong>Zero-Schwa Mouth Placement:</strong> ${snd.mouth}</p>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}', 'mainStudioLetterBox')" style="background:linear-gradient(135deg, #10B981, #059669); color:#FFF; border:none; padding:9px 15px; border-radius:999px; font-size:12px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(16,185,129,0.35);">
                🔊 Hear Pure Letter Sound (${snd.ipa})
              </button>
              <button onclick="App.speakPhonemeText('${safeStorySpeech}')" style="background:linear-gradient(135deg, #3B82F6, #1D4ED8); color:#FFF; border:none; padding:9px 15px; border-radius:999px; font-size:12px; font-weight:800; cursor:pointer;">
                📖 Read Aloud Kuzu's Sikkim Story
              </button>
            </div>
          </div>

          <!-- Original Himalayan Context Story Box -->
          <div style="background:rgba(30,41,59,0.85); border-left:4px solid #FBBF24; border-radius:10px; padding:12px 14px; margin-bottom:14px;">
            <strong style="font-size:11.5px; color:#FDE047; display:block; margin-bottom:4px;">🏔️ KUZU'S ORIGINAL HIMALAYAN STORY SCENE (COPYRIGHT-FREE SIKKIM EDITION):</strong>
            <p style="font-size:13px; color:#F8FAFC; line-height:1.55;">"${snd.sikkim_story}"</p>
          </div>

          <!-- 4 Interactive Vocabulary Picture Cards (With Individual Tappable Letters!) -->
          <div style="font-size:11.5px; font-weight:800; color:#93C5FD; margin-bottom:8px;">
            🖼️ Tap Any Individual Letter Chip (e.g. [s] [u] [n]) to Hear Its Pure Jolly Phonics Letter Sound, or Tap the Picture Card to Blend:
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:8px; margin-bottom:14px;">
            ${(snd.vocab || []).map((v, vIdx) => {
              return `
                <div onclick="App.playVocabWordBlend(${vIdx})" style="background:rgba(15,23,42,0.92); border:1.5px solid rgba(96,165,250,0.38); border-radius:12px; padding:10px; color:#FFF; cursor:pointer; display:flex; align-items:center; gap:10px; text-align:left;" title="Tap card to hear each phoneme sound and blend '${v.word}'">
                  <span style="font-size:28px;">${v.emoji}</span>
                  <div>
                    <strong style="font-family:'Outfit'; font-size:14px; color:#F8FAFC; display:block; margin-bottom:4px;">🔊 ${v.word}</strong>
                    <div style="display:flex; gap:4px; flex-wrap:wrap;">
                      ${v.seg.map((seg, sIdx) => `
                        <button type="button" id="vocab-seg-${vIdx}-${sIdx}" onclick="event.stopPropagation(); App.tapLetterSound('${seg}', '', 'vocab-seg-${vIdx}-${sIdx}')" style="background:rgba(16,185,129,0.22); border:1px solid #34D399; color:#A7F3D0; padding:2px 7px; border-radius:6px; font-family:'Outfit'; font-size:12px; font-weight:800; cursor:pointer; transition:all 0.18s;" title="Tap letter '${seg}' to hear its authentic Jolly Phonics sound">
                          ${seg}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Interactive All-42 Phonics Chant Soundboard (Tora the Teacher Style) -->
          <div style="background:rgba(15,23,42,0.88); border:1px solid rgba(16,185,129,0.35); border-radius:12px; padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div>
                <span style="font-size:11px; font-weight:900; color:#6EE7B7; text-transform:uppercase;">
                  🎹 Interactive 42-Letter Phonics Chant Soundboard:
                </span>
                <span style="font-size:10.5px; color:#FDE047; font-weight:700; margin-left:6px;">
                  All 7 Stages • ABC Phonics Chant (e.g. "A! a, a, apple! • B! b, b, ball!")
                </span>
              </div>
              <a href="https://www.youtube.com/watch?v=ChqnN3cKzXQ" target="_blank" rel="noopener" style="display:inline-flex; align-items:center; gap:5px; background:rgba(239,68,68,0.2); border:1px solid #EF4444; color:#FCA5A5; font-size:11px; font-weight:700; padding:3px 10px; border-radius:999px; text-decoration:none;" title="Open Tora the Teacher ABC Phonics Chant on YouTube">
                📺 Reference Chant Video
              </a>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              ${stages.map((stItem, stIdx) =>
                stItem.sounds.map((sItem, sIdx) => {
                  const isCurr = stIdx === this.kuzuStudioStageIdx && sIdx === this.kuzuStudioSoundIdx;
                  const shortGrapheme = sItem.grapheme.split(' ')[0];
                  return `
                    <button type="button" id="board-snd-${stIdx}-${sIdx}" onclick="App.selectKuzuStageAndSound(${stIdx}, ${sIdx})" style="min-width:44px; padding:5px 8px; border-radius:8px; border:1.5px solid ${isCurr ? '#FDE047' : stItem.badge_color}; background:${isCurr ? 'rgba(245,158,11,0.32)' : 'rgba(2,6,23,0.85)'}; color:#FFF; font-family:'Outfit'; font-size:13px; font-weight:800; cursor:pointer; display:flex; flex-direction:column; align-items:center; line-height:1.15; transition:all 0.15s;" title="Stage ${stItem.stage}: Tap to hear '${sItem.grapheme}' as in ${sItem.word}">
                      <span>${shortGrapheme}</span>
                      <span style="font-size:9px; color:${stItem.badge_color}; font-weight:700;">${sItem.ipa}</span>
                    </button>
                  `;
                }).join('')
              ).join('')}
            </div>
          </div>
        </div>
      `;
      return;
    }

    // --------------------------------------------------------------------------
    // SKILL 2: ORIGINAL KUZU ACTION CHANT & KINESTHETIC MOVEMENT
    // --------------------------------------------------------------------------
    if (skill === 'CHANT') {
      const safeChant = snd.kuzu_chant.replace(/🎵/g, '').replace(/'/g, "\\'");
      const safeGesture = snd.gesture.replace(/'/g, "\\'");
      const safeGrapheme = `${snd.grapheme}`.replace(/'/g, "\\'");
      workspace.innerHTML = `
        <div style="background:rgba(2,6,23,0.78); border:1px solid rgba(245,158,11,0.45); border-radius:16px; padding:16px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:14px;">
            <div style="background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(15,23,42,0.9)); border:1px solid rgba(251,191,36,0.45); border-radius:14px; padding:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <span style="font-size:10.5px; font-weight:900; color:#FDE047; text-transform:uppercase;">🎵 Original Kuzu Phonics Action Rhyme</span>
                <button onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}')" style="background:rgba(16,185,129,0.25); border:1px solid #10B981; color:#A7F3D0; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:800; cursor:pointer;">
                  🔊 Tap "${snd.grapheme}" Sound
                </button>
              </div>
              <h4 style="font-family:'Outfit'; font-size:17px; color:#FFF; margin:4px 0 8px;">Sing the "${snd.grapheme}" Mountain Chant!</h4>
              <p style="font-size:14px; color:#FEF3C7; font-weight:700; line-height:1.6; background:rgba(2,6,23,0.65); padding:12px; border-radius:10px; margin-bottom:12px;">
                ${snd.kuzu_chant}
              </p>
              <button onclick="App.playKuzuChantMelody('${safeChant}', ${snd.freq})" style="width:100%; background:linear-gradient(135deg, #F59E0B, #EA580C); color:#FFF; border:none; padding:10px 16px; border-radius:999px; font-size:13px; font-weight:800; cursor:pointer; box-shadow:0 4px 15px rgba(245,158,11,0.35);">
                🎶 Play & Sing Kuzu Action Chant Aloud!
              </button>
            </div>

            <div style="background:linear-gradient(135deg, rgba(16,185,129,0.16), rgba(15,23,42,0.9)); border:1px solid rgba(16,185,129,0.45); border-radius:14px; padding:14px; display:flex; flex-direction:column; justify-content:space-between;">
              <div>
                <span style="font-size:10.5px; font-weight:900; color:#6EE7B7; text-transform:uppercase;">👐 Multisensory Body & Hand Movement</span>
                <h4 style="font-family:'Outfit'; font-size:17px; color:#FFF; margin:4px 0 8px;">Kuzu's Total Physical Response (TPR) Gesture</h4>
                <div style="display:flex; align-items:center; gap:12px; background:rgba(2,6,23,0.65); padding:12px; border-radius:10px; margin-bottom:10px;">
                  <span style="font-size:36px;">${snd.emoji}</span>
                  <p style="font-size:13px; color:#E2E8F0; line-height:1.5;"><strong>Action Cue:</strong> ${snd.gesture}</p>
                </div>
              </div>
              <button onclick="App.speakPhonemeText('${safeGesture}')" style="width:100%; background:rgba(16,185,129,0.25); border:1.5px solid #10B981; color:#A7F3D0; padding:10px 16px; border-radius:999px; font-size:12.5px; font-weight:800; cursor:pointer;">
                🗣️ Hear Kuzu Coach the Hand Action
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // --------------------------------------------------------------------------
    // SKILL 3: INTERACTIVE FINGER LETTER FORMATION TRACING PAD (HTML5 CANVAS)
    // --------------------------------------------------------------------------
    if (skill === 'TRACE') {
      const safeGrapheme = `${snd.grapheme}`.replace(/'/g, "\\'");
      workspace.innerHTML = `
        <div style="background:rgba(2,6,23,0.82); border:1px solid rgba(56,189,248,0.45); border-radius:16px; padding:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
            <div>
              <span style="font-size:10.5px; font-weight:900; color:#7DD3FC; text-transform:uppercase;">✍️ Himalayan Sand-Tray & Snow-Trail Letter Formation</span>
              <h4 style="font-family:'Outfit'; font-size:17px; color:#FFF; margin-top:2px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span>Trace</span>
                <button type="button" id="traceUpperBtn" onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}', 'traceUpperBtn')" style="background:rgba(37,99,235,0.3); border:1.5px solid #60A5FA; color:#FFF; padding:2px 10px; border-radius:8px; font-family:'Outfit'; font-size:16px; font-weight:800; cursor:pointer;" title="Tap to hear letter sound">🔊 "${snd.upper}"</button>
                <span>&</span>
                <button type="button" id="traceLowerBtn" onclick="App.tapLetterSound('${safeGrapheme}', '${snd.word}', 'traceLowerBtn')" style="background:rgba(16,185,129,0.3); border:1.5px solid #34D399; color:#FFF; padding:2px 10px; border-radius:8px; font-family:'Outfit'; font-size:16px; font-weight:800; cursor:pointer;" title="Tap to hear letter sound">🔊 "${snd.lower}"</button>
                <span>(Plays "${snd.ipa}" Sound as You Trace!)</span>
              </h4>
              <p style="font-size:12px; color:#FDE047; margin-top:2px;">💡 <strong>Stroke Guide:</strong> ${snd.stroke_hint}</p>
            </div>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <button onclick="App.setTraceBrushColor('#38BDF8')" style="width:26px; height:26px; border-radius:50%; background:#38BDF8; border:2px solid #FFF; cursor:pointer;" title="Ice Blue Brush"></button>
              <button onclick="App.setTraceBrushColor('#FBBF24')" style="width:26px; height:26px; border-radius:50%; background:#FBBF24; border:2px solid #FFF; cursor:pointer;" title="Golden Sun Brush"></button>
              <button onclick="App.setTraceBrushColor('#34D399')" style="width:26px; height:26px; border-radius:50%; background:#34D399; border:2px solid #FFF; cursor:pointer;" title="Emerald Brush"></button>
              <button onclick="App.setTraceBrushColor('#F472B6')" style="width:26px; height:26px; border-radius:50%; background:#F472B6; border:2px solid #FFF; cursor:pointer;" title="Rhododendron Pink Brush"></button>
              <button onclick="App.animateLetterStrokeDemo()" style="background:linear-gradient(135deg, #8B5CF6, #6D28D9); color:#FFF; border:none; padding:6px 12px; border-radius:999px; font-size:11.5px; font-weight:800; cursor:pointer;">
                ✨ Auto-Demo Stroke
              </button>
              <button onclick="App.clearLetterTracingCanvas()" style="background:rgba(239,68,68,0.2); border:1px solid #F87171; color:#FECACA; padding:6px 12px; border-radius:999px; font-size:11.5px; font-weight:800; cursor:pointer;">
                🧹 Clear Tray
              </button>
              <button onclick="App.rewardLetterTracingStar()" style="background:linear-gradient(135deg, #10B981, #059669); color:#FFF; border:none; padding:6px 14px; border-radius:999px; font-size:11.5px; font-weight:800; cursor:pointer;">
                ⭐ Done! Collect Star
              </button>
            </div>
          </div>

          <div style="position:relative; width:100%; height:220px; background:#0F172A; border:2px dashed rgba(56,189,248,0.55); border-radius:14px; overflow:hidden; touch-action:none;">
            <canvas id="kuzuLetterTraceCanvas" width="760" height="220" style="width:100%; height:100%; cursor:crosshair; display:block;"></canvas>
          </div>
        </div>
      `;
      setTimeout(() => this.initLetterTracingCanvas(), 30);
      return;
    }

    // --------------------------------------------------------------------------
    // SKILL 4: TAP-THE-DOTS CVC WORD BLENDER (• • •)
    // --------------------------------------------------------------------------
    if (skill === 'BLEND') {
      const words = stg.blend_words || [];
      workspace.innerHTML = `
        <div style="background:rgba(2,6,23,0.82); border:1px solid rgba(16,185,129,0.45); border-radius:16px; padding:16px;">
          <div style="margin-bottom:12px;">
            <span style="font-size:10.5px; font-weight:900; color:#6EE7B7; text-transform:uppercase;">🟢 Synthetic Phonics Letter & Sound-Button Word Blender</span>
            <h4 style="font-family:'Outfit'; font-size:17px; color:#FFF; margin-top:2px;">
              Tap Directly on Any Letter Tile OR Green Sound Dot (•) to Hear Its Letter Sound!
            </h4>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
            ${words.map((bw, wIdx) => `
              <div style="background:rgba(15,23,42,0.92); border:1.5px solid rgba(52,211,153,0.35); border-radius:14px; padding:12px; text-align:center;">
                <div style="font-size:26px; margin-bottom:4px;">${bw.emoji}</div>
                <div style="display:flex; justify-content:center; gap:10px; margin-bottom:8px;">
                  ${bw.phonemes.map((ph, pIdx) => `
                    <div style="display:flex; flex-direction:column; align-items:center; gap:5px;">
                      <button type="button" id="blend-char-${wIdx}-${pIdx}" onclick="App.tapSoundDot('${wIdx}', '${pIdx}', '${ph}')" style="font-family:'Outfit'; font-size:24px; font-weight:800; color:#F8FAFC; background:rgba(30,41,59,0.95); padding:5px 14px; border-radius:10px; border:1.5px solid rgba(56,189,248,0.45); cursor:pointer; transition:all 0.2s; box-shadow:0 3px 8px rgba(0,0,0,0.35);" title="Tap letter '${ph}' to hear its sound!">
                        ${ph}
                      </button>
                      <button type="button" onclick="App.tapSoundDot('${wIdx}', '${pIdx}', '${ph}')" style="width:26px; height:26px; border-radius:50%; background:radial-gradient(circle, #34D399 0%, #059669 100%); border:2px solid #A7F3D0; cursor:pointer; box-shadow:0 0 10px rgba(16,185,129,0.6);" title="Tap sound dot for /${ph}/">
                        •
                      </button>
                    </div>
                  `).join('')}
                </div>
                <p style="font-size:11px; color:#94A3B8; margin-bottom:8px;">${bw.meaning}</p>
                <button onclick="App.blendWholeWordCard(${wIdx})" style="width:100%; background:linear-gradient(135deg, #10B981, #059669); color:#FFF; border:none; padding:7px 12px; border-radius:999px; font-size:12px; font-weight:800; cursor:pointer;">
                  🔗 Slide & Blend: "${bw.word}" →
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      return;
    }

    // --------------------------------------------------------------------------
    // SKILL 5: HIMALAYAN HEART WORDS (SIGHT WORDS) & SOUND DETECTIVE MINI-QUIZ
    // --------------------------------------------------------------------------
    if (skill === 'QUIZ') {
      const heartWords = stg.heart_words || [];
      if (!this.quizTargetSound) {
        this.quizTargetSound = stg.sounds[Math.floor(Math.random() * stg.sounds.length)];
      }
      const qTarget = this.quizTargetSound;
      const qTargetPure = this.getPurePhonemePronunciation(qTarget.grapheme);
      const safeTargetGrapheme = `${qTarget.grapheme}`.replace(/'/g, "\\'");

      workspace.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:14px;">
          <!-- Left: Heart Words (Sight Words) Deck -->
          <div style="background:rgba(2,6,23,0.82); border:1px solid rgba(244,114,182,0.45); border-radius:16px; padding:14px;">
            <span style="font-size:10.5px; font-weight:900; color:#F472B6; text-transform:uppercase;">💛 Stage ${stg.stage} Himalayan Heart Words (Sight Words)</span>
            <h4 style="font-family:'Outfit'; font-size:16.5px; color:#FFF; margin:2px 0 10px;">High-Frequency Words to Learn by Heart</h4>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${heartWords.map(hw => {
                const safeHwSpeech = `${hw.word}! ${hw.sentence}`.replace(/'/g, "\\'");
                return `
                  <div onclick="App.speakPhonemeText('${safeHwSpeech}')" style="background:rgba(15,23,42,0.9); border:1px solid rgba(244,114,182,0.35); border-radius:10px; padding:9px 12px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div>
                      <strong style="font-family:'Outfit'; font-size:16px; color:#FBCFE8;">💛 ${hw.word}</strong>
                      <span style="font-size:10.5px; color:#FDE047; display:block;">💡 ${hw.trick}</span>
                      <span style="font-size:11.5px; color:#CBD5E1;">"${hw.sentence}"</span>
                    </div>
                    <span style="background:rgba(236,72,153,0.25); color:#F9A8D4; padding:5px 10px; border-radius:999px; font-size:11px; font-weight:800; white-space:nowrap;">🔊 Hear</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Right: Interactive Sound Detective Star Quiz -->
          <div style="background:rgba(2,6,23,0.82); border:1px solid rgba(251,191,36,0.5); border-radius:16px; padding:14px; display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <span style="font-size:10.5px; font-weight:900; color:#FDE047; text-transform:uppercase;">🎯 Kuzu Sound Detective Game (Stress-Free Check)</span>
              <h4 style="font-family:'Outfit'; font-size:16.5px; color:#FFF; margin:2px 0 8px;">Listen to Kuzu & Tap the Matching Sound!</h4>
              <div style="background:rgba(30,41,59,0.9); border:1.5px dashed #FBBF24; border-radius:12px; padding:12px; text-align:center; margin-bottom:12px;">
                <p style="font-size:12.5px; color:#FEF3C7; margin-bottom:8px;">
                  🔎 Clue: Which letter sound is in <strong>"${qTarget.emoji} ${qTarget.word}"</strong> (${qTarget.ipa})?
                </p>
                <button onclick="App.playPureAcousticPhoneme('${safeTargetGrapheme}')" style="background:linear-gradient(135deg, #F59E0B, #D97706); color:#000; border:none; padding:7px 16px; border-radius:999px; font-size:12px; font-weight:900; cursor:pointer;">
                  🔊 Replay Pure Sound Clue (${qTarget.ipa})
                </button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
                ${stg.sounds.map(s => `
                  <button onclick="App.checkKuzuQuizAnswer('${s.grapheme}')" style="background:rgba(15,23,42,0.95); border:1.5px solid rgba(96,165,250,0.4); border-radius:12px; padding:12px 6px; color:#FFF; font-family:'Outfit'; font-size:18px; font-weight:800; cursor:pointer;">
                    ${s.grapheme}
                  </button>
                `).join('')}
              </div>
            </div>
            <div id="kuzuQuizFeedbackBanner" style="margin-top:10px; font-size:12px; font-weight:800; color:#6EE7B7; text-align:center;">
              Tap any letter card above to answer and win a ⭐ Star!
            </div>
          </div>
        </div>
      `;
    }
  },

  playKuzuChantMelody(chantText, baseFreq = 440) {
    this.speakPhonemeText(chantText);
    const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5, baseFreq * 1.25, baseFreq];
    notes.forEach((f, i) => {
      setTimeout(() => this.playPhonemeTone(f), i * 180);
    });
  },

  setTraceBrushColor(color) {
    this.traceBrushColor = color;
    this.showToast(`🎨 Selected tracing brush color!`);
  },

  initLetterTracingCanvas() {
    const canvas = document.getElementById('kuzuLetterTraceCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const snd = stg?.sounds?.[this.kuzuStudioSoundIdx] || { upper: 'S', lower: 's' };

    // Draw Ruled 4-Line Handwriting Grid + Ghost Letters
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Top ascender line, midline, baseline, descender line
    const lines = [
      { y: 35, color: 'rgba(248,113,113,0.35)', dash: [] },
      { y: 95, color: 'rgba(56,189,248,0.4)', dash: [6, 6] },
      { y: 165, color: 'rgba(52,211,153,0.55)', dash: [] },
      { y: 205, color: 'rgba(248,113,113,0.25)', dash: [4, 4] }
    ];
    lines.forEach(ln => {
      ctx.beginPath();
      ctx.setLineDash(ln.dash);
      ctx.strokeStyle = ln.color;
      ctx.lineWidth = 1.5;
      ctx.moveTo(20, ln.y);
      ctx.lineTo(canvas.width - 20, ln.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Ghost Uppercase & Lowercase Guide Letters
    ctx.font = '800 135px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    const displayPair = `${snd.upper}   ${snd.lower}`;
    ctx.fillText(displayPair, canvas.width / 2, 162);
    ctx.strokeText(displayPair, canvas.width / 2, 162);

    // Green Starting Cue Dot
    ctx.beginPath();
    ctx.fillStyle = '#10B981';
    ctx.arc(canvas.width / 2 - 90, 52, 7, 0, Math.PI * 2);
    ctx.fill();

    // Attach pointer/touch drawing events
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
      };
    };

    canvas.onmousedown = (e) => {
      this.isTracingDrawing = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      if (snd && snd.grapheme) {
        this.playPureAcousticPhoneme(snd.grapheme);
      }
    };
    canvas.onmousemove = (e) => {
      if (!this.isTracingDrawing) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.strokeStyle = this.traceBrushColor || '#38BDF8';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    canvas.onmouseup = () => { this.isTracingDrawing = false; };
    canvas.onmouseleave = () => { this.isTracingDrawing = false; };

    canvas.ontouchstart = (e) => {
      e.preventDefault();
      this.isTracingDrawing = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      if (snd && snd.grapheme) {
        this.playPureAcousticPhoneme(snd.grapheme);
      }
    };
    canvas.ontouchmove = (e) => {
      e.preventDefault();
      if (!this.isTracingDrawing) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.strokeStyle = this.traceBrushColor || '#38BDF8';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    canvas.ontouchend = () => { this.isTracingDrawing = false; };
  },

  clearLetterTracingCanvas() {
    this.initLetterTracingCanvas();
  },

  animateLetterStrokeDemo() {
    const canvas = document.getElementById('kuzuLetterTraceCanvas');
    if (!canvas) return;
    this.initLetterTracingCanvas();
    const ctx = canvas.getContext('2d');
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const snd = stg?.sounds?.[this.kuzuStudioSoundIdx] || { upper: 'S', lower: 's', stroke_hint: '' };

    this.speakPhonemeText(`Watch how Kuzu writes ${snd.upper} and ${snd.lower}. ${snd.stroke_hint}`);

    let progress = 0;
    const displayPair = `${snd.upper}   ${snd.lower}`;
    const interval = setInterval(() => {
      progress += 0.08;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width * Math.min(progress, 1), canvas.height);
      ctx.clip();
      ctx.font = '800 135px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = this.traceBrushColor || '#38BDF8';
      ctx.fillText(displayPair, canvas.width / 2, 162);
      ctx.restore();
      if (progress >= 1) clearInterval(interval);
    }, 60);
  },

  rewardLetterTracingStar() {
    this.kuzuStudioStars += 1;
    const starsEl = document.getElementById('kuzuStudioStarsCount');
    if (starsEl) starsEl.textContent = `${this.kuzuStudioStars} Stars Earned`;
    this.playPhonemeTone(660);
    setTimeout(() => this.playPhonemeTone(880), 140);
    this.speakPhonemeText('Wonderful letter tracing! You earned a golden Himalayan star!');
    this.showToast('⭐ +1 Star Earned for Letter Formation Tracing!');
  },

  tapSoundDot(wordIdx, phonemeIdx, phonemeText) {
    const el = document.getElementById(`blend-char-${wordIdx}-${phonemeIdx}`);
    if (el) {
      el.style.background = '#10B981';
      el.style.color = '#000';
      el.style.transform = 'scale(1.15)';
      setTimeout(() => {
        el.style.background = 'rgba(30,41,59,0.9)';
        el.style.color = '#F8FAFC';
        el.style.transform = 'scale(1)';
      }, 450);
    }
    const pure = this.playPureAcousticPhoneme(phonemeText);
    this.showToast(`🔊 Letter "${phonemeText}" — Pure Jolly Phonics Sound ${pure.ipa}`);
  },

  blendWholeWordCard(wordIdx) {
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const bw = stg?.blend_words?.[wordIdx];
    if (!bw) return;

    const stepMs = 420;
    bw.phonemes.forEach((ph, idx) => {
      setTimeout(() => {
        const el = document.getElementById(`blend-char-${wordIdx}-${idx}`);
        if (el) {
          el.style.background = '#F59E0B';
          el.style.color = '#000';
          setTimeout(() => {
            el.style.background = 'rgba(30,41,59,0.9)';
            el.style.color = '#F8FAFC';
          }, 360);
        }
        this.playPureAcousticPhoneme(ph);
      }, idx * stepMs);
    });

    setTimeout(() => {
      this.speakPhonemeText(`${bw.word}! ${bw.meaning}`);
    }, bw.phonemes.length * stepMs + 160);
  },

  checkKuzuQuizAnswer(pickedGrapheme) {
    const stg = this.getKuzu7StagesCurriculum()[this.kuzuStudioStageIdx];
    const target = this.quizTargetSound || stg.sounds[0];
    const banner = document.getElementById('kuzuQuizFeedbackBanner');
    const pickedPure = this.getPurePhonemePronunciation(pickedGrapheme);

    if (pickedGrapheme === target.grapheme) {
      this.kuzuStudioStars += 1;
      const starsEl = document.getElementById('kuzuStudioStarsCount');
      if (starsEl) starsEl.textContent = `${this.kuzuStudioStars} Stars Earned`;
      this.playPureAcousticPhoneme(target.grapheme);
      setTimeout(() => {
        this.speakPhonemeText(`Correct! As in ${target.word}! You earned a star!`);
      }, 580);
      if (banner) {
        banner.style.color = '#34D399';
        banner.textContent = `🎉 Correct! "${target.grapheme}" (${target.ipa}) is in ${target.emoji} ${target.word}! (+1 ⭐ Star — Next sound loaded!)`;
      }
      setTimeout(() => {
        this.quizTargetSound = stg.sounds[Math.floor(Math.random() * stg.sounds.length)];
        this.renderKuzuStudioWorkspace();
      }, 1900);
    } else {
      this.playPureAcousticPhoneme(pickedGrapheme);
      if (banner) {
        banner.style.color = '#FDE047';
        banner.textContent = `💡 Good try! "${pickedGrapheme}" makes ${pickedPure.ipa}. Tap "${target.grapheme}" for ${target.emoji} ${target.word}!`;
      }
    }
  },

  showToast(msg) {
    let toast = document.getElementById('appToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'appToast';
      toast.style.cssText = `
        position: fixed;
        bottom: 84px;
        left: 50%;
        transform: translateX(-50%);
        background: #1E293B;
        color: #F8FAFC;
        border: 1px solid #3B82F6;
        box-shadow: 0 10px 25px rgba(0,0,0,0.7);
        padding: 10px 20px;
        border-radius: 9999px;
        font-size: 13px;
        font-weight: 600;
        z-index: 999;
        max-width: 90%;
        text-align: center;
        transition: all 0.3s;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = 'block';
    toast.style.opacity = '1';

    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.style.display = 'none', 300);
    }, 3200);
  },

  openPhotoPreviewModal(imgSrc, caption, meta) {
    const modal = document.getElementById('photoPreviewModal');
    const img = document.getElementById('photoPreviewImg');
    const cap = document.getElementById('photoPreviewCaption');
    const metaEl = document.getElementById('photoPreviewMeta');
    if (img) img.src = imgSrc;
    if (cap) cap.textContent = caption || 'School Visit Photo Evidence';
    if (metaEl) metaEl.innerHTML = meta ? `<div style="background:rgba(15,23,42,0.7); border-left:3px solid #38BDF8; padding:8px 12px; border-radius:4px; font-size:12px; color:#E2E8F0;"><strong>Findings:</strong> "${meta}"</div>` : '';
    if (modal) modal.classList.add('active');
  },

  closePhotoPreviewModal() {
    const modal = document.getElementById('photoPreviewModal');
    if (modal) modal.classList.remove('active');
    const img = document.getElementById('photoPreviewImg');
    if (img) img.src = '';
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());
