// Storage utility for localStorage management
export const db = {
  /**
   * Get data from localStorage with fallback
   * @param {string} key - Storage key
   * @param {*} fallback - Default value if key doesn't exist
   * @returns {*} Parsed data or fallback
   */
  get(key, fallback = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch (error) {
      console.warn(`Failed to parse localStorage key "${key}":`, error);
      return fallback;
    }
  },

  /**
   * Set data in localStorage
   * @param {string} key - Storage key
   * @param {*} value - Data to store
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Failed to save to localStorage key "${key}":`, error);
    }
  },

  /**
   * Remove data from localStorage
   * @param {string} key - Storage key
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove localStorage key "${key}":`, error);
    }
  },

  /**
   * Clear all EcoQuest data
   */
  clear() {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('ecoquest.')) {
        localStorage.removeItem(key);
      }
    });
  },

  /**
   * Get current timestamp
   * @returns {string} ISO timestamp
   */
  now() {
    return new Date().toISOString();
  },

  /**
   * Check if data exists for key
   * @param {string} key - Storage key
   * @returns {boolean} True if data exists
   */
  exists(key) {
    return localStorage.getItem(key) !== null;
  }
};

// Namespace constants
export const NAMESPACES = {
  USERS: 'ecoquest.users',
  ENTRIES: 'ecoquest.entries',
  SESSION: 'ecoquest.session',
  CHALLENGES: 'ecoquest.challenges',
  BADGES: 'ecoquest.badges',
  SCORES: 'ecoquest.scores',
  SETTINGS: 'ecoquest.settings'
};

// Data migration utilities
export const migrations = {
  /**
   * Run data migrations if needed
   */
  run() {
    const version = db.get('ecoquest.version', '0.0.0');
    const currentVersion = '1.0.0';
    
    if (version !== currentVersion) {
      console.log(`Migrating data from ${version} to ${currentVersion}`);
      
      // Initialize default data structures if they don't exist
      if (!db.exists(NAMESPACES.USERS)) {
        db.set(NAMESPACES.USERS, []);
      }
      
      if (!db.exists(NAMESPACES.ENTRIES)) {
        db.set(NAMESPACES.ENTRIES, []);
      }
      
      if (!db.exists(NAMESPACES.CHALLENGES)) {
        db.set(NAMESPACES.CHALLENGES, []);
      }
      
      if (!db.exists(NAMESPACES.BADGES)) {
        db.set(NAMESPACES.BADGES, []);
      }
      
      if (!db.exists(NAMESPACES.SCORES)) {
        db.set(NAMESPACES.SCORES, {});
      }
      
      if (!db.exists(NAMESPACES.SETTINGS)) {
        db.set(NAMESPACES.SETTINGS, {
          theme: 'light',
          units: 'US',
          privacy: false
        });
      }
      
      // Update version
      db.set('ecoquest.version', currentVersion);
    }
  }
};

// Initialize migrations on load
migrations.run();
