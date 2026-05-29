/**
 * History Store for ResumForge
 * Uses IndexedDB for persistent storage of generation runs.
 */

const HistoryStore = (() => {
  const DB_NAME = 'resumforge_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'generations';
  let db = null;

  // ==========================================
  // INITIALIZE DATABASE
  // ==========================================
  function init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        db = request.result;
        resolve(db);
      };

      request.onupgradeneeded = (event) => {
        const database = event.target.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('company', 'company', { unique: false });
          store.createIndex('jobTitle', 'jobTitle', { unique: false });
        }
      };
    });
  }

  // ==========================================
  // SAVE GENERATION
  // ==========================================

  /**
   * Save a generation run.
   * @param {Object} entry
   * @param {string} entry.company - Company name
   * @param {string} entry.jobTitle - Job title
   * @param {string} entry.jobDescription - Full JD text
   * @param {string} entry.originalResume - Original resume text
   * @param {string} entry.tailoredLatex - Generated LaTeX code
   * @param {string} entry.model - Model used
   * @param {number} entry.tokens - Token count
   * @param {number} entry.durationSecs - Generation time in seconds
   * @param {number} entry.validationScore - LaTeX validation score
   * @param {Array} entry.validationErrors - Validation errors
   */
  function save(entry) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const record = {
        id: generateId(),
        timestamp: Date.now(),
        company: entry.company || 'Unknown',
        jobTitle: entry.jobTitle || 'Unknown',
        jobDescription: entry.jobDescription || '',
        originalResume: entry.originalResume || '',
        tailoredLatex: entry.tailoredLatex || '',
        model: entry.model || 'unknown',
        tokens: entry.tokens || 0,
        durationSecs: entry.durationSecs || 0,
        validationScore: entry.validationScore || 0,
        validationErrors: entry.validationErrors || [],
      };

      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.add(record);

      request.onsuccess = () => resolve(record);
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // GET ALL GENERATIONS
  // ==========================================
  function getAll() {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev'); // newest first
      const results = [];

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // GET BY ID
  // ==========================================
  function getById(id) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // DELETE
  // ==========================================
  function deleteById(id) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // CLEAR ALL
  // ==========================================
  function clearAll() {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // COUNT
  // ==========================================
  function count() {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Database not initialized'));

      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.count();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // EXPORT ALL AS JSON
  // ==========================================
  async function exportAll() {
    const all = await getAll();
    return JSON.stringify(all, null, 2);
  }

  // ==========================================
  // UTILS
  // ==========================================
  function generateId() {
    return `gen_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  return { init, save, getAll, getById, deleteById, clearAll, count, exportAll };
})();

window.HistoryStore = HistoryStore;
