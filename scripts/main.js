// Main JavaScript module for EcoQuest
import { getCurrentUser, isSignedIn, updateSessionActivity } from './auth.js';
import { loadNews } from './news.js';

/**
 * Initialize the application
 */
function init() {
  console.log('Initializing EcoQuest...');
  updateNavigation();
  updateStats();
  setupEventListeners();
  updateSessionActivity();
  maybeShowDailyReminder();
  console.log('EcoQuest initialized successfully');
}

/**
 * Check authentication and navigate to games
 */
window.checkAuthAndNavigate = function(url) {
  if (!isSignedIn()) {
    showModal(
      'Sign In Required',
      '<p>Please sign in to play games and save your scores.</p><a href="auth.html" class="btn btn-primary">Sign In</a>',
      { footer: '' }
    );
    return false; // Prevent navigation
  }
  
  // User is signed in, allow navigation
  window.location.href = url;
  return true;
};

/**
 * Update navigation based on authentication status
 */
function updateNavigation() {
  const profileNav = document.getElementById('profileNav');
  const authNav = document.getElementById('authNav');
  const userDisplayName = document.getElementById('userDisplayName');
  
  if (isSignedIn()) {
    const user = getCurrentUser();
    if (user) {
      if (userDisplayName) {
        userDisplayName.textContent = user.displayName;
      }
      if (profileNav) profileNav.style.display = 'block';
      if (authNav) authNav.style.display = 'none';
    }
  } else {
    if (profileNav) profileNav.style.display = 'none';
    if (authNav) authNav.style.display = 'block';
  }
}

/**
 * Update hero stats with random numbers for demo
 */
function updateStats() {
  console.log('Updating stats...');
  const totalUsers = document.getElementById('totalUsers');
  const totalCO2 = document.getElementById('totalCO2');
  const totalGames = document.getElementById('totalGames');
  
  console.log('Found elements:', { totalUsers, totalCO2, totalGames });
  
  if (totalUsers) {
    // Generate realistic-looking numbers
    const users = Math.floor(Math.random() * 500) + 1000;
    totalUsers.textContent = users.toLocaleString();
    console.log('Updated users:', users);
  }
  
  if (totalCO2) {
    const co2 = Math.floor(Math.random() * 1000) + 2000;
    totalCO2.textContent = co2.toLocaleString();
    console.log('Updated CO2:', co2);
  }
  
  if (totalGames) {
    const games = Math.floor(Math.random() * 2000) + 7000;
    totalGames.textContent = games.toLocaleString();
    console.log('Updated games:', games);
  }
}

/**
 * Setup global event listeners
 */
function setupEventListeners() {
  // Update session activity on user interaction
  document.addEventListener('click', updateSessionActivity);
  document.addEventListener('keydown', updateSessionActivity);
  
  // Handle form submissions
  document.addEventListener('submit', handleFormSubmit);
  
  // Handle navigation clicks
  document.addEventListener('click', handleNavigationClick);
  
  // Handle theme toggle if present
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }
}

/**
 * In-app daily reminder toast driven by user setting (notifications)
 */
function maybeShowDailyReminder() {
  try {
    if (!isSignedIn()) return;
    const user = getCurrentUser();
    if (!user?.settings?.notifications) return; // respect user choice
    
    const key = `ecoquest.lastReminder.${user.id}`;
    const last = localStorage.getItem(key);
    const today = new Date();
    const todayKey = today.toISOString().slice(0,10);
    if (last === todayKey) return; // already shown today
    
    showToast('Daily tip: log a new calculation or play a game today!', 'info');
    localStorage.setItem(key, todayKey);
  } catch (e) {
    // noop
  }
}

/**
 * Handle form submissions
 * @param {Event} event - Form submit event
 */
function handleFormSubmit(event) {
  const form = event.target;
  
  // Add loading state to submit buttons
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';
    
    // Re-enable after 3 seconds as fallback
    setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitBtn.dataset.originalText || 'Submit';
    }, 3000);
  }
}

/**
 * Handle navigation clicks
 * @param {Event} event - Click event
 */
function handleNavigationClick(event) {
  const link = event.target.closest('a');
  if (!link) return;
  
  // Check if it's an internal link
  const href = link.getAttribute('href');
  if (href && !href.startsWith('http') && !href.startsWith('#')) {
    // Add loading state for internal navigation
    link.classList.add('loading');
    
    // Remove loading state after navigation
    setTimeout(() => {
      link.classList.remove('loading');
    }, 1000);
  }
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
  const body = document.body;
  const currentTheme = body.getAttribute('data-bs-theme') || 'light';
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  
  body.setAttribute('data-bs-theme', newTheme);
  localStorage.setItem('ecoquest-theme', newTheme);
  
  // Update theme toggle button if present
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    const icon = themeToggle.querySelector('i');
    if (icon) {
      icon.className = newTheme === 'light' ? 'bi bi-moon-fill' : 'bi bi-sun-fill';
    }
  }
}

/**
 * Show toast notification
 * @param {string} message - Toast message
 * @param {string} type - Toast type (success, error, warning, info)
 */
export function showToast(message, type = 'info') {
  // Create toast container if it doesn't exist
  let toastContainer = document.getElementById('toastContainer');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toastContainer';
    toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
    toastContainer.style.zIndex = '9999';
    document.body.appendChild(toastContainer);
  }
  
  // Create toast element
  const toastId = 'toast_' + Date.now();
  const toastHTML = `
    <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="toast-header">
        <i class="bi bi-${getToastIcon(type)} text-${type} me-2"></i>
        <strong class="me-auto">EcoQuest</strong>
        <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
      <div class="toast-body">
        ${message}
      </div>
    </div>
  `;
  
  toastContainer.insertAdjacentHTML('beforeend', toastHTML);
  
  // Show toast
  const toastElement = document.getElementById(toastId);
  const toast = new bootstrap.Toast(toastElement, {
    autohide: true,
    delay: 5000
  });
  
  toast.show();
  
  // Remove toast element after it's hidden
  toastElement.addEventListener('hidden.bs.toast', () => {
    toastElement.remove();
  });
}

/**
 * Get icon for toast type
 * @param {string} type - Toast type
 * @returns {string} Icon class
 */
function getToastIcon(type) {
  const icons = {
    success: 'check-circle-fill',
    error: 'exclamation-triangle-fill',
    warning: 'exclamation-triangle-fill',
    info: 'info-circle-fill'
  };
  return icons[type] || 'info-circle-fill';
}

/**
 * Show modal with content
 * @param {string} title - Modal title
 * @param {string} content - Modal content HTML
 * @param {object} options - Modal options
 */
export function showModal(title, content, options = {}) {
  // Create modal container if it doesn't exist
  let modalContainer = document.getElementById('modalContainer');
  if (!modalContainer) {
    modalContainer = document.createElement('div');
    modalContainer.id = 'modalContainer';
    document.body.appendChild(modalContainer);
  }
  
  // Create modal element
  const modalId = 'modal_' + Date.now();
  const modalHTML = `
    <div id="${modalId}" class="modal fade" tabindex="-1" aria-labelledby="${modalId}Label" aria-hidden="true">
      <div class="modal-dialog ${options.size || ''}">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="${modalId}Label">${title}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            ${content}
          </div>
          <div class="modal-footer">
            ${options.footer || '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>'}
          </div>
        </div>
      </div>
    </div>
  `;
  
  modalContainer.insertAdjacentHTML('beforeend', modalHTML);
  
  // Show modal
  const modalElement = document.getElementById(modalId);
  const modal = new bootstrap.Modal(modalElement, {
    backdrop: options.backdrop !== false ? true : 'static',
    keyboard: options.keyboard !== false
  });
  
  modal.show();
  
  // Remove modal element after it's hidden
  modalElement.addEventListener('hidden.bs.modal', () => {
    modalElement.remove();
  });
  
  return modal;
}

/**
 * Format number with commas
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
export function formatNumber(num) {
  return num.toLocaleString();
}

/**
 * Format CO2 value with units
 * @param {number} co2 - CO2 value in kg
 * @returns {string} Formatted CO2 string
 */
export function formatCO2(co2) {
  if (co2 >= 1000) {
    return `${(co2 / 1000).toFixed(1)}t CO₂`;
  }
  return `${co2.toFixed(1)} kg CO₂`;
}

/**
 * Debounce function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Load theme from localStorage
const savedTheme = localStorage.getItem('ecoquest-theme');
if (savedTheme) {
  document.body.setAttribute('data-bs-theme', savedTheme);
}
