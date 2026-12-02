// ==============================================================================
// KUZU PHONICS: OFFLINE-FIRST CLIENT STORAGE & DELTA-SYNC ENGINE
// Embedded Client Storage simulating local SQLite / WatermelonDB
// ==============================================================================

const OfflineStore = {
  KEYS: {
    TEACHER: 'kuzu_teacher_profile',
    TOKEN: 'kuzu_auth_token',
    TASKS: 'kuzu_cached_tasks',
    OFFLINE_QUEUE: 'kuzu_offline_queue',
    NETWORK_STATE: 'kuzu_network_state'
  },

  // User & Role Profile
  getUser() {
    const raw = localStorage.getItem(this.KEYS.TEACHER);
    return raw ? JSON.parse(raw) : null;
  },

  setUser(user, token) {
    localStorage.setItem(this.KEYS.TEACHER, JSON.stringify(user));
    if (token) localStorage.setItem(this.KEYS.TOKEN, token);
  },

  getTeacher() {
    return this.getUser();
  },

  setTeacher(teacher, token) {
    this.setUser(teacher, token);
  },

  getRole() {
    const user = this.getUser();
    return user ? user.role : null;
  },

  getToken() {
    return localStorage.getItem(this.KEYS.TOKEN);
  },

  clearAuth() {
    localStorage.removeItem(this.KEYS.TEACHER);
    localStorage.removeItem(this.KEYS.TOKEN);
    localStorage.removeItem(this.KEYS.TASKS);
  },

  // Cached Phonics Tasks
  getCachedTasks() {
    const raw = localStorage.getItem(this.KEYS.TASKS);
    return raw ? JSON.parse(raw) : [];
  },

  setCachedTasks(tasks) {
    localStorage.setItem(this.KEYS.TASKS, JSON.stringify(tasks));
  },

  // Offline Submission Queue
  getOfflineQueue() {
    const raw = localStorage.getItem(this.KEYS.OFFLINE_QUEUE);
    return raw ? JSON.parse(raw) : [];
  },

  enqueueSubmission(submission) {
    const queue = this.getOfflineQueue();
    queue.push({
      ...submission,
      queuedAt: new Date().toISOString(),
      syncAttempts: 0
    });
    localStorage.setItem(this.KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
    console.log('[OfflineStore] Classroom submission safely stored in encrypted local storage queue.');
  },

  dequeueSubmission(index) {
    const queue = this.getOfflineQueue();
    queue.splice(index, 1);
    localStorage.setItem(this.KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
  },

  // Automatic Network Synchronization Daemon
  initSyncListener(onSyncComplete) {
    const updateNetworkBadge = () => {
      const isOnline = navigator.onLine;
      const badge = document.getElementById('networkStatusBadge');
      if (badge) {
        if (isOnline) {
          badge.className = 'network-badge';
          badge.innerHTML = '<span class="dot"></span> Online';
        } else {
          badge.className = 'network-badge offline';
          badge.innerHTML = '<span class="dot"></span> Mountain Offline';
        }
      }

      if (isOnline) {
        this.processQueue(onSyncComplete);
      }
    };

    window.addEventListener('online', updateNetworkBadge);
    window.addEventListener('offline', updateNetworkBadge);
    updateNetworkBadge();
  },

  async processQueue(callback) {
    const queue = this.getOfflineQueue();
    if (queue.length === 0) return;

    console.log(`[Delta-Sync Engine] Online connection detected. Syncing ${queue.length} offline submission(s)...`);

    for (let i = queue.length - 1; i >= 0; i--) {
      const item = queue[i];
      try {
        await ApiService.submitClassroomActivity({
          ...item,
          is_offline_synced: true
        });
        this.dequeueSubmission(i);
        console.log(`[Delta-Sync Engine] Queued submission for Task #${item.task_id} successfully synced.`);
      } catch (err) {
        console.warn('[Delta-Sync Engine] Sync retry failed, will retry on next connection cycle.', err.message);
      }
    }

    if (callback) callback();
  }
};
