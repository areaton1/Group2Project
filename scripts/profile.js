// Profile page functionality
import { getCurrentUser, updateUserSettings, signOut as authSignOut, hashPassword } from './auth.js';
import { getCalculationHistory } from './carbon.js';
import { db, NAMESPACES } from './storage.js';
import { showToast, showModal, formatCO2 } from './main.js';

class ProfileManager {
  constructor() {
    this.currentUser = getCurrentUser();
    
    if (!this.currentUser) {
      this.redirectToAuth();
      return;
    }
    
    this.init();
  }
  
  init() {
    this.loadProfileData();
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    // Settings form
    const saveBtn = document.querySelector('button[onclick="saveSettings()"]');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => this.saveSettings());
    }
    
    // Data management buttons
    const exportBtn = document.querySelector('button[onclick="exportData()"]');
    const importBtn = document.querySelector('button[onclick="importData()"]');
    const resetBtn = document.querySelector('button[onclick="resetProgress()"]');
    const deleteBtn = document.querySelector('button[onclick="deleteAccount()"]');
    
    if (exportBtn) exportBtn.addEventListener('click', () => this.exportData());
    if (importBtn) importBtn.addEventListener('click', () => this.importData());
    if (resetBtn) resetBtn.addEventListener('click', () => this.resetProgress());
    if (deleteBtn) deleteBtn.addEventListener('click', () => this.deleteAccount());
  }
  
  loadProfileData() {
    this.loadUserInfo();
    this.loadStats();
    this.loadBadges();
    this.loadRecentActivity();
  }
  
  loadUserInfo() {
    const displayNameEl = document.getElementById('profileDisplayName');
    const emailEl = document.getElementById('profileEmail');
    const displayNameInput = document.getElementById('displayName');
    const unitSystemSelect = document.getElementById('unitSystem');
    const privacyCheckbox = document.getElementById('privacyMode');
    const notificationsCheckbox = document.getElementById('notifications');
    
    if (displayNameEl) displayNameEl.textContent = this.currentUser.displayName;
    if (emailEl) emailEl.textContent = this.currentUser.email;
    if (displayNameInput) displayNameInput.value = this.currentUser.displayName;
    if (unitSystemSelect) unitSystemSelect.value = this.currentUser.settings.unitSystem || 'US';
    if (privacyCheckbox) privacyCheckbox.checked = this.currentUser.settings.privacy || false;
    if (notificationsCheckbox) notificationsCheckbox.checked = this.currentUser.settings.notifications !== false;
  }
  
  loadStats() {
    const totalCO2El = document.getElementById('totalCO2Saved');
    const streakEl = document.getElementById('currentStreak');
    const calculationsEl = document.getElementById('totalCalculations');
    const gamesEl = document.getElementById('gamesPlayed');
    
    if (totalCO2El) totalCO2El.textContent = formatCO2(this.currentUser.stats.totalCO2Saved || 0);
    if (streakEl) streakEl.textContent = `${this.currentUser.stats.streakDays || 0} days`;
    if (calculationsEl) calculationsEl.textContent = this.currentUser.stats.entriesCount || 0;
    if (gamesEl) gamesEl.textContent = this.currentUser.stats.gamesPlayed || 0;
  }
  
  loadBadges() {
    const container = document.getElementById('badgesContainer');
    if (!container) return;
    
    const badges = this.currentUser.stats.badges || [];
    const allBadges = this.getAllBadges();
    
    if (badges.length === 0) {
      container.innerHTML = `
        <div class="col-12 text-center py-4">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-award"></i>
            </div>
            <h6>No badges yet</h6>
            <p class="text-muted">Complete actions to earn your first badge!</p>
          </div>
        </div>
      `;
      return;
    }
    
    const badgesHTML = badges.map(badge => {
      const badgeInfo = allBadges.find(b => b.id === badge.id);
      return `
        <div class="col-md-4 col-lg-3 mb-3">
          <div class="card text-center">
            <div class="card-body">
              <div class="display-6 text-warning mb-2">
                <i class="bi ${badgeInfo?.icon || 'bi-award'}"></i>
              </div>
              <h6 class="card-title">${badge.name}</h6>
              <small class="text-muted">Earned ${new Date(badge.earnedAt).toLocaleDateString()}</small>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    container.innerHTML = badgesHTML;
  }
  
  getAllBadges() {
    return [
      { id: 'first_calculation', name: 'First Steps', icon: 'bi-calculator', description: 'Complete your first carbon footprint calculation' },
      { id: 'energy_saver', name: 'Energy Saver', icon: 'bi-lightning-charge', description: 'Save 100 kg of CO₂' },
      { id: 'game_master', name: 'Game Master', icon: 'bi-controller', description: 'Play 10 games' },
      { id: 'streak_keeper', name: 'Streak Keeper', icon: 'bi-calendar-check', description: 'Maintain a 7-day streak' },
      { id: 'eco_warrior', name: 'Eco Warrior', icon: 'bi-leaf', description: 'Save 500 kg of CO₂' },
      { id: 'quiz_champion', name: 'Quiz Champion', icon: 'bi-trophy', description: 'Score 90%+ in trivia game' }
    ];
  }
  
  loadRecentActivity() {
    const container = document.getElementById('recentActivityContainer');
    if (!container) return;
    
    const history = getCalculationHistory();
    const recentEntries = history.slice(0, 5);
    
    if (recentEntries.length === 0) {
      container.innerHTML = `
        <div class="text-center py-4">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-clock-history"></i>
            </div>
            <h6>No recent activity</h6>
            <p class="text-muted">Start by calculating your carbon footprint!</p>
            <a href="calculator.html" class="btn btn-primary">Calculate Now</a>
          </div>
        </div>
      `;
      return;
    }
    
    const activityHTML = recentEntries.map(entry => `
      <div class="d-flex align-items-center py-2 border-bottom">
        <div class="me-3">
          <i class="bi bi-calculator text-success"></i>
        </div>
        <div class="flex-grow-1">
          <div class="fw-bold">Carbon Footprint Calculation</div>
          <small class="text-muted">${formatCO2(entry.calculation.total)} • ${new Date(entry.createdAt).toLocaleDateString()}</small>
        </div>
        <div class="text-end">
          <span class="badge bg-success">${entry.period}</span>
        </div>
      </div>
    `).join('');
    
    container.innerHTML = activityHTML;
  }
  
  saveSettings() {
    const displayName = document.getElementById('displayName').value.trim();
    const unitSystem = document.getElementById('unitSystem').value;
    const privacy = document.getElementById('privacyMode').checked;
    const notifications = document.getElementById('notifications').checked;
    
    if (!displayName) {
      showToast('Display name is required', 'warning');
      return;
    }
    
    const success = updateUserSettings({
      unitSystem,
      privacy,
      notifications
    });
    
    if (success) {
      // Update local user object so UI reflects changes immediately
      this.currentUser.settings = {
        ...this.currentUser.settings,
        unitSystem,
        privacy,
        notifications
      };
      // Update display name separately
      const users = db.get(NAMESPACES.USERS, []);
      const userIndex = users.findIndex(u => u.id === this.currentUser.id);
      if (userIndex !== -1) {
        users[userIndex].displayName = displayName;
        db.set(NAMESPACES.USERS, users);
        
        // Update current user
        this.currentUser.displayName = displayName;
        this.loadUserInfo();
      }
      
      showToast('Settings saved successfully', 'success');
    } else {
      showToast('Failed to save settings', 'error');
    }
  }
  
  exportData() {
    const userData = {
      user: this.currentUser,
      calculations: getCalculationHistory(),
      scores: db.get(NAMESPACES.SCORES, {})[this.currentUser.id] || {},
      exportDate: new Date().toISOString(),
      version: '1.0.0'
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `ecoquest-data-${this.currentUser.id}-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showToast('Data exported successfully', 'success');
  }
  
  importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          this.processImportedData(data);
        } catch (error) {
          showToast('Invalid file format', 'error');
        }
      };
      reader.readAsText(file);
    };
    
    input.click();
  }
  
  processImportedData(data) {
    if (!data.user || !data.calculations) {
      showToast('Invalid data format', 'error');
      return;
    }
    
    showModal(
      'Import Data',
      `
        <p>This will import your data and may overwrite existing information. Are you sure?</p>
        <div class="alert alert-warning">
          <strong>Warning:</strong> This action cannot be undone.
        </div>
      `,
      {
        footer: `
          <button type="button" class="btn btn-danger" onclick="profileManager.confirmImport()">
            Import Data
          </button>
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            Cancel
          </button>
        `
      }
    );
    
    this.importDataToImport = data;
  }
  
  confirmImport() {
    if (!this.importDataToImport) return;
    
    const data = this.importDataToImport;
    
    // Import calculations
    const entries = db.get(NAMESPACES.ENTRIES, []);
    const newEntries = data.calculations.filter(entry => 
      !entries.some(e => e.id === entry.id)
    );
    entries.push(...newEntries);
    db.set(NAMESPACES.ENTRIES, entries);
    
    // Import scores
    const scores = db.get(NAMESPACES.SCORES, {});
    scores[this.currentUser.id] = { ...scores[this.currentUser.id], ...data.scores };
    db.set(NAMESPACES.SCORES, scores);
    
    showToast('Data imported successfully', 'success');
    this.loadProfileData();
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.querySelector('.modal'));
    if (modal) modal.hide();
  }
  
  resetProgress() {
    showModal(
      'Reset Progress',
      `
        <p>This will reset all your progress, including calculations, scores, and badges. Are you sure?</p>
        <div class="alert alert-danger">
          <strong>Warning:</strong> This action cannot be undone.
        </div>
      `,
      {
        footer: `
          <button type="button" class="btn btn-danger" onclick="profileManager.confirmReset()">
            Reset Progress
          </button>
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            Cancel
          </button>
        `
      }
    );
  }
  
  confirmReset() {
    // Reset user stats
    const users = db.get(NAMESPACES.USERS, []);
    const userIndex = users.findIndex(u => u.id === this.currentUser.id);
    if (userIndex !== -1) {
      users[userIndex].stats = {
        totalCO2Saved: 0,
        streakDays: 0,
        lastActive: db.now(),
        entriesCount: 0,
        gamesPlayed: 0,
        badges: []
      };
      db.set(NAMESPACES.USERS, users);
    }
    
    // Remove user's calculations
    const entries = db.get(NAMESPACES.ENTRIES, []);
    const filteredEntries = entries.filter(entry => entry.userId !== this.currentUser.id);
    db.set(NAMESPACES.ENTRIES, filteredEntries);
    
    // Remove user's scores
    const scores = db.get(NAMESPACES.SCORES, {});
    delete scores[this.currentUser.id];
    db.set(NAMESPACES.SCORES, scores);
    
    showToast('Progress reset successfully', 'success');
    this.loadProfileData();
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.querySelector('.modal'));
    if (modal) modal.hide();
  }
  
  deleteAccount() {
    showModal(
      'Delete Account',
      `
        <p>This will permanently delete your account and all associated data. Are you absolutely sure?</p>
        <div class="alert alert-danger">
          <strong>Warning:</strong> This action cannot be undone. All your data will be lost forever.
        </div>
        <div class="form-check">
          <input class="form-check-input" type="checkbox" id="confirmDelete">
          <label class="form-check-label" for="confirmDelete">
            I understand that this action cannot be undone
          </label>
        </div>
      `,
      {
        footer: `
          <button type="button" class="btn btn-danger" onclick="profileManager.confirmDelete()" id="deleteBtn" disabled>
            Delete Account
          </button>
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
            Cancel
          </button>
        `
      }
    );
    
    // Enable delete button when checkbox is checked
    setTimeout(() => {
      const checkbox = document.getElementById('confirmDelete');
      const deleteBtn = document.getElementById('deleteBtn');
      if (checkbox && deleteBtn) {
        checkbox.addEventListener('change', () => {
          deleteBtn.disabled = !checkbox.checked;
        });
      }
    }, 100);
  }
  
  confirmDelete() {
    // Remove user from users array
    const users = db.get(NAMESPACES.USERS, []);
    const filteredUsers = users.filter(u => u.id !== this.currentUser.id);
    db.set(NAMESPACES.USERS, filteredUsers);
    
    // Remove user's calculations
    const entries = db.get(NAMESPACES.ENTRIES, []);
    const filteredEntries = entries.filter(entry => entry.userId !== this.currentUser.id);
    db.set(NAMESPACES.ENTRIES, filteredEntries);
    
    // Remove user's scores
    const scores = db.get(NAMESPACES.SCORES, {});
    delete scores[this.currentUser.id];
    db.set(NAMESPACES.SCORES, scores);
    
    // Clear session
    authSignOut();
    
    showToast('Account deleted successfully', 'success');
    
    // Redirect to home page
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  }
  
  async changePasswordConfirm() {
    const currentPasswordInput = document.getElementById('currentPassword');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmNewPasswordInput = document.getElementById('confirmNewPassword');
    
    const currentPassword = currentPasswordInput ? currentPasswordInput.value : '';
    const newPassword = newPasswordInput ? newPasswordInput.value : '';
    const confirmPassword = confirmNewPasswordInput ? confirmNewPasswordInput.value : '';
    
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please fill in all password fields', 'warning');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    
    // Basic strength checks to match auth requirements
    if (newPassword.length < 8 ||
        !/(?=.*[a-z])/.test(newPassword) ||
        !(/(?=.*[A-Z])/.test(newPassword)) ||
        !(/(?=.*\d)/.test(newPassword))) {
      showToast('Password must be 8+ chars with upper, lower, and number', 'warning');
      return;
    }
    
    const currentHash = await hashPassword(currentPassword);
    if (currentHash !== this.currentUser.passHash) {
      showToast('Current password is incorrect', 'error');
      return;
    }
    
    const newHash = await hashPassword(newPassword);
    const users = db.get(NAMESPACES.USERS, []);
    const userIndex = users.findIndex(u => u.id === this.currentUser.id);
    if (userIndex === -1) {
      showToast('User not found', 'error');
      return;
    }
    
    users[userIndex].passHash = newHash;
    db.set(NAMESPACES.USERS, users);
    
    showToast('Password changed successfully', 'success');
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.querySelector('.modal'));
    if (modal) modal.hide();
  }
  
  redirectToAuth() {
    window.location.href = 'auth.html';
  }
}

// Global functions for onclick handlers
window.editProfile = function() {
  // Focus on display name input
  const displayNameInput = document.getElementById('displayName');
  if (displayNameInput) {
    displayNameInput.focus();
    displayNameInput.select();
  }
};

window.changePassword = function() {
  showModal(
    'Change Password',
    `
      <div class="mb-3">
        <label for="currentPassword" class="form-label">Current Password</label>
        <input type="password" class="form-control" id="currentPassword" required>
      </div>
      <div class="mb-3">
        <label for="newPassword" class="form-label">New Password</label>
        <input type="password" class="form-control" id="newPassword" required minlength="8">
      </div>
      <div class="mb-3">
        <label for="confirmNewPassword" class="form-label">Confirm New Password</label>
        <input type="password" class="form-control" id="confirmNewPassword" required>
      </div>
    `,
    {
      footer: `
        <button type="button" class="btn btn-success" onclick="profileManager.changePasswordConfirm()">
          Change Password
        </button>
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
          Cancel
        </button>
      `
    }
  );
};

window.signOut = function() {
  authSignOut();
  showToast('Signed out successfully', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
};

// Wrappers for inline onclick handlers used in profile.html
window.saveSettings = function() {
  if (profileManager) profileManager.saveSettings();
};

window.exportData = function() {
  if (profileManager) profileManager.exportData();
};

window.importData = function() {
  if (profileManager) profileManager.importData();
};

window.resetProgress = function() {
  if (profileManager) profileManager.resetProgress();
};

window.deleteAccount = function() {
  if (profileManager) profileManager.deleteAccount();
};

// Initialize profile manager
let profileManager;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    profileManager = new ProfileManager();
    window.profileManager = profileManager;
  });
} else {
  profileManager = new ProfileManager();
  window.profileManager = profileManager;
}
