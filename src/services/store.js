import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, onSnapshot, getDocs, deleteDoc } from 'firebase/firestore';
import { getDatabase, ref, set, onValue } from 'firebase/database';
import { DEFAULT_ROUND1_QUESTIONS, DEFAULT_ROUND2_CARDS, DEFAULT_SETTINGS } from '../data/defaultData.js';

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAZLWjCw5kau7TDeStCD4DGU8PJwYiXC40",
  authDomain: "cuocdoidauvoibaonglon.firebaseapp.com",
  projectId: "cuocdoidauvoibaonglon",
  storageBucket: "cuocdoidauvoibaonglon.firebasestorage.app",
  messagingSenderId: "725167740196",
  appId: "1:725167740196:web:3bcfb5769592dd3cbc8fb1",
  databaseURL: "https://cuocdoidauvoibaonglon-default-rtdb.asia-southeast1.firebasedatabase.app"
};

// Storage keys
const STORAGE_KEYS = {
  ROUND1: 'cod_station_round1_v4',
  ROUND2: 'cod_station_round2_v2',
  SETTINGS: 'cod_station_settings_v4',
  ATTEMPTS: 'cod_station_attempts_v1',
  FIREBASE_CONFIG: 'cod_station_firebase_config_v2',
  CLOUDINARY_CONFIG: 'cod_station_cloudinary_config_v1'
};

// BroadcastChannel for instant multi-tab sync (Admin <-> TV Projector <-> Student devices)
const syncChannel = typeof window !== 'undefined' && window.BroadcastChannel
  ? new BroadcastChannel('station_realtime_sync')
  : null;

class StationStore {
  constructor() {
    this.firebaseApp = null;
    this.firestore = null;
    this.realtimeDb = null;
    this.listeners = new Set();
    this.unsubFirestore = null;
    this.unsubFirestoreConfig = null;
    this.unsubFirestoreBanks = null;
    this.unsubRealtime = null;
    this.unsubRealtimeConfig = null;
    this.unsubRealtimeR1 = null;
    this.unsubRealtimeR2 = null;

    // In-memory caches for O(1) reads when scaling >1000 attempts
    this._attemptsCache = null;
    this._settingsCache = null;
    this._round1Cache = null;
    this._round2Cache = null;

    this.firebaseStatus = {
      connected: false,
      firestore: false,
      realtimeDb: false,
      lastSyncTime: null
    };

    // Purge any sample/seed mock attempts immediately
    this.purgeMockAttempts();

    this.initFirebase();

    if (syncChannel) {
      syncChannel.onmessage = (event) => {
        if (event.data?.type === 'STATE_UPDATED') {
          if (event.data.payload?.type === 'ATTEMPTS') {
            this._attemptsCache = event.data.payload.data;
          }
          this.notifyListeners(event.data.payload);
        }
      };
    }
  }

  // Safe localStorage writer with QuotaExceededError protection (>1000 records)
  safeSaveAttemptsToStorage(list) {
    try {
      localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(list));
    } catch (e) {
      // Fallback: keep newest 1500 records in localStorage if browser quota (~5MB) is tight
      try {
        localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(list.slice(0, 1500)));
      } catch (_) {}
    }
  }

  // Purge legacy mock attempts (att-1, att-2, att-3, att-4) from localStorage
  purgeMockAttempts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const realOnly = parsed.filter(item =>
            item &&
            item.id &&
            !['att-1', 'att-2', 'att-3', 'att-4'].includes(item.id) &&
            !['Nguyễn Hoàng Nam', 'Trần Mai Anh', 'Lê Gia Bảo', 'Phạm Quốc Tuấn'].includes(item.studentName)
          );
          this._attemptsCache = realOnly;
          this.safeSaveAttemptsToStorage(realOnly);
          return;
        }
      }
      this._attemptsCache = [];
      this.safeSaveAttemptsToStorage([]);
    } catch (e) {
      this._attemptsCache = [];
      this.safeSaveAttemptsToStorage([]);
    }
  }

  // Firebase initialization with fallback to DEFAULT_FIREBASE_CONFIG
  initFirebase() {
    try {
      const config = this.getFirebaseConfig();
      if (config && config.apiKey && config.projectId) {
        if (!getApps().length) {
          this.firebaseApp = initializeApp(config);
        } else {
          this.firebaseApp = getApp();
        }
        this.firebaseStatus.connected = true;

        // Initialize Firestore
        try {
          this.firestore = getFirestore(this.firebaseApp);
          this.setupFirestoreListeners();
          this.firebaseStatus.firestore = true;
        } catch (e) {
          console.warn('Firestore init notice:', e);
        }

        // Initialize Realtime Database
        try {
          this.realtimeDb = getDatabase(this.firebaseApp);
          this.setupRealtimeDbListeners();
          this.firebaseStatus.realtimeDb = true;
        } catch (e) {
          console.warn('Realtime Database init notice:', e);
        }

        console.log('Firebase (Firestore & Realtime DB) initialized successfully for project:', config.projectId);
      }
    } catch (e) {
      console.warn('Firebase init error:', e);
    }
  }

  setupFirestoreListeners() {
    if (!this.firestore) return;
    try {
      if (this.unsubFirestore) this.unsubFirestore();
      const colRef = collection(this.firestore, 'station_attempts');
      this.unsubFirestore = onSnapshot(colRef, (snapshot) => {
        this.firebaseStatus.firestore = true;
        this.firebaseStatus.lastSyncTime = new Date().toISOString();
        if (snapshot) {
          const cloudAttempts = [];
          snapshot.forEach(docSnap => {
            const data = docSnap.data();
            cloudAttempts.push({ ...data, id: data.id || docSnap.id });
          });
          this.mergeAttemptsFromCloud(cloudAttempts);
        }
      }, (err) => {
        this.firebaseStatus.firestore = false;
        this.firebaseStatus.firestoreError = err.code || err.message;
        console.warn('Firestore listener notice:', err.message);
      });

      // Listen to station_config/main
      if (this.unsubFirestoreConfig) this.unsubFirestoreConfig();
      this.unsubFirestoreConfig = onSnapshot(doc(this.firestore, 'station_config', 'main'), (docSnap) => {
        if (docSnap.exists()) {
          const merged = { ...DEFAULT_SETTINGS, ...docSnap.data() };
          this._settingsCache = merged;
          try { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged)); } catch (_) {}
          this.notifyListeners({ type: 'SETTINGS', data: merged });
        }
      }, () => {});

      // Listen to question_banks/round1 & round2
      if (this.unsubFirestoreBanks) this.unsubFirestoreBanks();
      const unsubR1 = onSnapshot(doc(this.firestore, 'question_banks', 'round1'), (docSnap) => {
        if (docSnap.exists() && Array.isArray(docSnap.data()?.items) && docSnap.data().items.length > 0) {
          this._round1Cache = docSnap.data().items;
          try { localStorage.setItem(STORAGE_KEYS.ROUND1, JSON.stringify(this._round1Cache)); } catch (_) {}
          this.notifyListeners({ type: 'ROUND1', data: this._round1Cache });
        }
      }, () => {});
      const unsubR2 = onSnapshot(doc(this.firestore, 'question_banks', 'round2'), (docSnap) => {
        if (docSnap.exists() && Array.isArray(docSnap.data()?.items) && docSnap.data().items.length > 0) {
          this._round2Cache = docSnap.data().items;
          try { localStorage.setItem(STORAGE_KEYS.ROUND2, JSON.stringify(this._round2Cache)); } catch (_) {}
          this.notifyListeners({ type: 'ROUND2', data: this._round2Cache });
        }
      }, () => {});
      this.unsubFirestoreBanks = () => { unsubR1(); unsubR2(); };
    } catch (e) {
      console.warn('Setup Firestore listener notice:', e);
    }
  }

  setupRealtimeDbListeners() {
    if (!this.realtimeDb) return;
    try {
      if (this.unsubRealtime) this.unsubRealtime();
      const attemptsRef = ref(this.realtimeDb, 'station_attempts');
      this.unsubRealtime = onValue(attemptsRef, (snapshot) => {
        this.firebaseStatus.realtimeDb = true;
        this.firebaseStatus.lastSyncTime = new Date().toISOString();
        const val = snapshot.val();
        if (val) {
          const cloudAttempts = Object.keys(val).map(k => ({
            ...val[k],
            id: val[k]?.id || k
          }));
          this.mergeAttemptsFromCloud(cloudAttempts);
        }
      }, (err) => {
        this.firebaseStatus.realtimeDb = false;
        this.firebaseStatus.realtimeError = err.message;
        console.warn('Realtime DB listener notice:', err.message);
      });

      // Listen to station_config/main
      if (this.unsubRealtimeConfig) this.unsubRealtimeConfig();
      this.unsubRealtimeConfig = onValue(ref(this.realtimeDb, 'station_config/main'), (snapshot) => {
        const val = snapshot.val();
        if (val) {
          const merged = { ...DEFAULT_SETTINGS, ...val };
          this._settingsCache = merged;
          try { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged)); } catch (_) {}
          this.notifyListeners({ type: 'SETTINGS', data: merged });
        }
      }, () => {});

      // Listen to question_banks/round1
      if (this.unsubRealtimeR1) this.unsubRealtimeR1();
      this.unsubRealtimeR1 = onValue(ref(this.realtimeDb, 'question_banks/round1'), (snapshot) => {
        const val = snapshot.val();
        if (val && Array.isArray(val.items) && val.items.length > 0) {
          this._round1Cache = val.items;
          try { localStorage.setItem(STORAGE_KEYS.ROUND1, JSON.stringify(val.items)); } catch (_) {}
          this.notifyListeners({ type: 'ROUND1', data: val.items });
        }
      }, () => {});

      // Listen to question_banks/round2
      if (this.unsubRealtimeR2) this.unsubRealtimeR2();
      this.unsubRealtimeR2 = onValue(ref(this.realtimeDb, 'question_banks/round2'), (snapshot) => {
        const val = snapshot.val();
        if (val && Array.isArray(val.items) && val.items.length > 0) {
          this._round2Cache = val.items;
          try { localStorage.setItem(STORAGE_KEYS.ROUND2, JSON.stringify(val.items)); } catch (_) {}
          this.notifyListeners({ type: 'ROUND2', data: val.items });
        }
      }, () => {});
    } catch (e) {
      console.warn('Setup Realtime DB listener notice:', e);
    }
  }

  mergeAttemptsFromCloud(cloudItems) {
    if (!Array.isArray(cloudItems) || cloudItems.length === 0) return;
    
    // Filter out any mock entries completely
    const realCloudItems = cloudItems.filter(item =>
      item &&
      item.id &&
      !['att-1', 'att-2', 'att-3', 'att-4'].includes(item.id) &&
      !['Nguyễn Hoàng Nam', 'Trần Mai Anh', 'Lê Gia Bảo', 'Phạm Quốc Tuấn'].includes(item.studentName)
    );

    if (realCloudItems.length === 0) return;

    const local = this.getAllAttempts();
    const map = new Map();

    // Add local first
    for (let i = 0; i < local.length; i++) {
      const item = local[i];
      const key = item.id || (item.studentName + '_' + item.completedAt);
      map.set(key, item);
    }

    // Merge cloud items (deduplicated by deterministic id)
    let hasChanges = false;
    for (let i = 0; i < realCloudItems.length; i++) {
      const item = realCloudItems[i];
      const key = item.id || (item.studentName + '_' + item.completedAt);
      if (!map.has(key)) {
        hasChanges = true;
      }
      map.set(key, { ...map.get(key), ...item });
    }

    if (!hasChanges && map.size === local.length) {
      return;
    }

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0)
    );

    this._attemptsCache = merged;
    this.safeSaveAttemptsToStorage(merged);
    this.broadcastUpdate('ATTEMPTS', merged);
  }

  getFirebaseStatus() {
    return {
      ...this.firebaseStatus,
      projectId: this.getFirebaseConfig()?.projectId || 'cuocdoidauvoibaonglon'
    };
  }

  saveFirebaseConfig(config) {
    localStorage.setItem(STORAGE_KEYS.FIREBASE_CONFIG, JSON.stringify(config));
    this.initFirebase();
    this.broadcastUpdate('FIREBASE_CONFIG', config);
    return true;
  }

  getFirebaseConfig() {
    try {
      const s = localStorage.getItem(STORAGE_KEYS.FIREBASE_CONFIG);
      return s ? JSON.parse(s) : DEFAULT_FIREBASE_CONFIG;
    } catch (e) {
      return DEFAULT_FIREBASE_CONFIG;
    }
  }

  // Cloudinary config
  saveCloudinaryConfig(config) {
    localStorage.setItem(STORAGE_KEYS.CLOUDINARY_CONFIG, JSON.stringify(config));
    return true;
  }

  getCloudinaryConfig() {
    try {
      const s = localStorage.getItem(STORAGE_KEYS.CLOUDINARY_CONFIG);
      return s ? JSON.parse(s) : { cloudName: 'de1osc5cg', uploadPreset: 'my-first-lens' };
    } catch (e) {
      return { cloudName: 'de1osc5cg', uploadPreset: 'my-first-lens' };
    }
  }

  // Settings
  getSettings() {
    try {
      const s = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  }

  saveSettings(newSettings) {
    const current = this.getSettings();
    const updated = { ...current, ...newSettings };
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    this.broadcastUpdate('SETTINGS', updated);

    if (this.firestore) {
      try {
        setDoc(doc(this.firestore, 'station_config', 'main'), updated);
      } catch (e) {}
    }
    if (this.realtimeDb) {
      try {
        set(ref(this.realtimeDb, 'station_config/main'), updated);
      } catch (e) {}
    }
    return updated;
  }

  // Question Banks: Round 1
  getRound1Questions() {
    try {
      const q = localStorage.getItem(STORAGE_KEYS.ROUND1);
      return q ? JSON.parse(q) : DEFAULT_ROUND1_QUESTIONS;
    } catch (e) {
      return DEFAULT_ROUND1_QUESTIONS;
    }
  }

  saveRound1Questions(questions) {
    localStorage.setItem(STORAGE_KEYS.ROUND1, JSON.stringify(questions));
    this.broadcastUpdate('ROUND1', questions);
    if (this.firestore) {
      try {
        setDoc(doc(this.firestore, 'question_banks', 'round1'), { items: questions });
      } catch (e) {}
    }
    if (this.realtimeDb) {
      try {
        set(ref(this.realtimeDb, 'question_banks/round1'), { items: questions });
      } catch (e) {}
    }
    return questions;
  }

  resetRound1Questions() {
    return this.saveRound1Questions(DEFAULT_ROUND1_QUESTIONS);
  }

  // Question Banks: Round 2
  getRound2Cards() {
    try {
      const q = localStorage.getItem(STORAGE_KEYS.ROUND2);
      return q ? JSON.parse(q) : DEFAULT_ROUND2_CARDS;
    } catch (e) {
      return DEFAULT_ROUND2_CARDS;
    }
  }

  saveRound2Cards(cards) {
    localStorage.setItem(STORAGE_KEYS.ROUND2, JSON.stringify(cards));
    this.broadcastUpdate('ROUND2', cards);
    if (this.firestore) {
      try {
        setDoc(doc(this.firestore, 'question_banks', 'round2'), { items: cards });
      } catch (e) {}
    }
    if (this.realtimeDb) {
      try {
        set(ref(this.realtimeDb, 'question_banks/round2'), { items: cards });
      } catch (e) {}
    }
    return cards;
  }

  resetRound2Cards() {
    return this.saveRound2Cards(DEFAULT_ROUND2_CARDS);
  }

  // =========================================================================
  // ATTEMPTS & LEADERBOARD (THEO DÕI TỔNG LƯỢT LÀM & PASS TRẠM - HÀNG THẬT)
  // =========================================================================
  getAllAttempts() {
    if (Array.isArray(this._attemptsCache)) {
      return this._attemptsCache;
    }
    try {
      const a = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
      if (!a) {
        this._attemptsCache = [];
        return [];
      }
      const parsed = JSON.parse(a);
      if (!Array.isArray(parsed)) {
        this._attemptsCache = [];
        return [];
      }
      // Clean and return only real student attempts
      const clean = parsed.filter(item =>
        item &&
        item.id &&
        !['att-1', 'att-2', 'att-3', 'att-4'].includes(item.id) &&
        !['Nguyễn Hoàng Nam', 'Trần Mai Anh', 'Lê Gia Bảo', 'Phạm Quốc Tuấn'].includes(item.studentName)
      );
      this._attemptsCache = clean;
      return clean;
    } catch (e) {
      this._attemptsCache = [];
      return [];
    }
  }

  getSeedAttempts() {
    // Không dùng dữ liệu mẫu - dùng 100% dữ liệu thật từ học sinh
    return [];
  }

  recordAttempt(result) {
    const list = [...this.getAllAttempts()];
    const uniqueSuffix = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).substring(2, 10);

    const entry = {
      id: 'att_' + Date.now() + '_' + uniqueSuffix,
      studentName: result.studentName || result.teamName || 'Thí Sinh FPT',
      school: result.school || 'THCS Cần Thơ',
      round1Score: result.round1Score || 0,
      round1Time: result.round1Time || 0,
      round2Score: result.round2Score || 0,
      round2Time: result.round2Time || 0,
      totalScore: result.totalScore || 0,
      totalTime: result.totalTime || 0,
      isPassed: Boolean(result.isPassed),
      completedAt: new Date().toISOString()
    };

    list.unshift(entry);
    this._attemptsCache = list;
    this.safeSaveAttemptsToStorage(list);
    this.broadcastUpdate('ATTEMPTS', list);

    // Sync to Firestore & Realtime Database using deterministic entry.id (prevents duplicates!)
    if (this.firestore) {
      try {
        setDoc(doc(this.firestore, 'station_attempts', entry.id), entry)
          .then(() => {
            this.firebaseStatus.firestore = true;
            this.firebaseStatus.lastSyncTime = new Date().toISOString();
          })
          .catch(e => console.warn('Firestore write warning:', e.message));
      } catch (e) {
        console.warn('Firestore attempt error:', e);
      }
    }
    if (this.realtimeDb) {
      try {
        set(ref(this.realtimeDb, 'station_attempts/' + entry.id), entry)
          .then(() => {
            this.firebaseStatus.realtimeDb = true;
            this.firebaseStatus.lastSyncTime = new Date().toISOString();
          })
          .catch(e => console.warn('RealtimeDB write warning:', e.message));
      } catch (e) {
        console.warn('RealtimeDB attempt error:', e);
      }
    }

    return entry;
  }

  // Get Leaderboard (only those who passed, ranked by fastest time asc, then score desc)
  getLeaderboard() {
    const attempts = this.getAllAttempts();
    return attempts
      .filter(a => a.isPassed)
      .sort((a, b) => (a.totalTime || 0) - (b.totalTime || 0) || (b.totalScore || 0) - (a.totalScore || 0));
  }

  // Get Stats for Teacher
  getStats() {
    const attempts = this.getAllAttempts();
    const totalAttempts = attempts.length;
    let totalPassed = 0;
    let totalPassedTime = 0;

    for (let i = 0; i < totalAttempts; i++) {
      if (attempts[i].isPassed) {
        totalPassed++;
        totalPassedTime += (attempts[i].totalTime || 0);
      }
    }

    const passRate = totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0;
    const avgTime = totalPassed > 0 ? Math.round(totalPassedTime / totalPassed) : 0;

    return {
      totalAttempts,
      totalPassed,
      passRate,
      avgTime
    };
  }

  // Delete a single attempt from local cache, Realtime DB, and Cloud Firestore
  async deleteAttempt(attemptId) {
    if (!attemptId) return;
    const updated = this.getAllAttempts().filter(item => item.id !== attemptId);
    this._attemptsCache = updated;
    this.safeSaveAttemptsToStorage(updated);
    this.broadcastUpdate('ATTEMPTS', updated);

    if (this.realtimeDb) {
      try {
        await set(ref(this.realtimeDb, 'station_attempts/' + attemptId), null);
      } catch (e) {
        console.warn('Delete RealtimeDB attempt error:', e);
      }
    }

    if (this.firestore) {
      try {
        await deleteDoc(doc(this.firestore, 'station_attempts', attemptId));
      } catch (e) {
        console.warn('Delete Firestore attempt error:', e);
      }
    }

    return updated;
  }

  // Clear all attempts on both local machine and Cloud (Firestore + Realtime DB)
  async clearAllAttempts() {
    this._attemptsCache = [];
    this.safeSaveAttemptsToStorage([]);
    this.broadcastUpdate('ATTEMPTS', []);

    // 1. Clear Realtime DB
    if (this.realtimeDb) {
      try {
        await set(ref(this.realtimeDb, 'station_attempts'), null);
      } catch (e) {
        console.warn('Clear RealtimeDB error:', e);
      }
    }

    // 2. Clear Firestore collection
    if (this.firestore) {
      try {
        const snapshot = await getDocs(collection(this.firestore, 'station_attempts'));
        const deletePromises = [];
        snapshot.forEach((docSnap) => {
          deletePromises.push(deleteDoc(docSnap.ref));
        });
        await Promise.all(deletePromises);
      } catch (e) {
        console.warn('Clear Firestore error:', e);
      }
    }

    return [];
  }

  // Sync official question banks and settings to Cloud Firebase
  async syncBanksToFirebase() {
    const r1 = this.getRound1Questions();
    const r2 = this.getRound2Cards();
    const settings = this.getSettings();

    let firestoreOk = false;
    let realtimeOk = false;
    let firestoreErr = null;

    if (this.firestore) {
      try {
        await setDoc(doc(this.firestore, 'question_banks', 'round1'), { items: r1 });
        await setDoc(doc(this.firestore, 'question_banks', 'round2'), { items: r2 });
        await setDoc(doc(this.firestore, 'station_config', 'main'), settings);
        firestoreOk = true;
        this.firebaseStatus.firestore = true;
        this.firebaseStatus.firestoreError = null;
      } catch (e) {
        firestoreErr = e;
        this.firebaseStatus.firestore = false;
        this.firebaseStatus.firestoreError = e.code || e.message;
        console.warn('Firestore syncBanks error:', e);
      }
    }

    if (this.realtimeDb) {
      try {
        await set(ref(this.realtimeDb, 'question_banks/round1'), { items: r1 });
        await set(ref(this.realtimeDb, 'question_banks/round2'), { items: r2 });
        await set(ref(this.realtimeDb, 'station_config/main'), settings);
        realtimeOk = true;
        this.firebaseStatus.realtimeDb = true;
      } catch (e) {
        this.firebaseStatus.realtimeDb = false;
        console.warn('RealtimeDB syncBanks error:', e);
      }
    }

    if (!firestoreOk) {
      throw new Error(
        `Firestore bị từ chối quyền ghi (${firestoreErr?.code || 'permission-denied'}). Vui lòng mở Rules trong Firebase Console cho project "${this.getFirebaseConfig()?.projectId}"!`
      );
    }

    return { firestoreOk, realtimeOk };
  }

  // Pub/Sub Broadcast
  broadcastUpdate(type, payload) {
    if (syncChannel) {
      syncChannel.postMessage({ type: 'STATE_UPDATED', payload: { type, data: payload } });
    }
    this.notifyListeners({ type, data: payload });
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(data) {
    this.listeners.forEach((cb) => {
      try { cb(data); } catch (e) {}
    });
  }
}

export const stationStore = new StationStore();
