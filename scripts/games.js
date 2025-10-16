// Games launcher and shared utilities
import { db, NAMESPACES } from './storage.js';
import { getCurrentUser, isSignedIn } from './auth.js';
import { showToast, showModal } from './main.js';

// Global game launcher function - make it available immediately
window.startGame = function(gameId) {
  console.log('Starting game:', gameId);

  // Optional: let guests play but don't save scores
  // if (!isSignedIn()) { /* showModal(...) or just warn */ }

  const modalId = `${gameId}Modal`;
  const modalElement = document.getElementById(modalId);
  if (!modalElement) {
    console.error('Modal not found:', modalId);
    showToast('Game modal not found', 'error');
    return;
  }

  // Close any other open modal to avoid stacked backdrops
  hideAnyOpenModals();

  // Use one instance per element
  const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement);

  // Wire one-time cleanup (idempotent)
  if (!modalElement._ecoCleaned) {
    modalElement.addEventListener('hidden.bs.modal', () => {
      // Clear hash to avoid re-open loops
      if (['#trivia', '#matchmaker', '#builder'].includes(location.hash)) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      // Call game-specific disposers to clear timers/listeners
      try {
        if (gameId === 'trivia' && typeof window.disposeTriviaGame === 'function') window.disposeTriviaGame();
        if (gameId === 'matchmaker' && typeof window.disposeMatchmakerGame === 'function') window.disposeMatchmakerGame();
        if (gameId === 'builder' && typeof window.disposeBuilderGame === 'function') window.disposeBuilderGame();
      } catch (e) { console.warn('Dispose error:', e); }

      // Hard cleanup just in case anything lingered
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('padding-right');
      document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
    });
    modalElement._ecoCleaned = true;
  }

  // Load content for the selected game
  switch (gameId) {
    case 'trivia':
      console.log('Loading trivia game, function available:', typeof window.loadTriviaGame);
      if (typeof window.loadTriviaGame === 'function') {
        window.loadTriviaGame();
      } else {
        console.error('loadTriviaGame not available, retrying...');
        setTimeout(() => {
          if (typeof window.loadTriviaGame === 'function') {
            window.loadTriviaGame();
          } else {
            showToast('Game loading error - trivia function not found', 'error');
          }
        }, 100);
      }
      break;
    case 'matchmaker':
      console.log('Loading matchmaker game, function available:', typeof window.loadMatchmakerGame);
      if (typeof window.loadMatchmakerGame === 'function') {
        window.loadMatchmakerGame();
      } else {
        console.error('loadMatchmakerGame not available, retrying...');
        setTimeout(() => {
          if (typeof window.loadMatchmakerGame === 'function') {
            window.loadMatchmakerGame();
          } else {
            showToast('Game loading error - matchmaker function not found', 'error');
          }
        }, 100);
      }
      break;
    case 'builder':
      console.log('Loading builder game, function available:', typeof window.loadBuilderGame);
      if (typeof window.loadBuilderGame === 'function') {
        window.loadBuilderGame();
      } else {
        console.error('loadBuilderGame not available, retrying...');
        setTimeout(() => {
          if (typeof window.loadBuilderGame === 'function') {
            window.loadBuilderGame();
          } else {
            showToast('Game loading error - builder function not found', 'error');
          }
        }, 100);
      }
      break;
    default:
      showToast('Game not found', 'error'); return;
  }

  modal.show();
};

class GamesManager {
  constructor() {
    this.currentUser = getCurrentUser();
    this.highScores = this.loadHighScores();
    
    this.init();
  }
  
  init() {
    this.setupEventListeners();
    this.loadHighScoresDisplay();
  }
  
  setupEventListeners() {
    // Game start buttons are handled by individual game modules
    // This manager handles shared functionality
  }
  
  loadHighScores() {
    if (!isSignedIn()) {
      return {};
    }
    
    const scores = db.get(NAMESPACES.SCORES, {});
    return scores[this.currentUser?.id] || {};
  }
  
  saveHighScore(gameId, score, details = {}) {
    if (!isSignedIn()) {
      showToast('Please sign in to save your scores', 'warning');
      return false;
    }
    
    const userId = this.currentUser.id;
    const scores = db.get(NAMESPACES.SCORES, {});
    
    if (!scores[userId]) {
      scores[userId] = {};
    }
    
    const currentHigh = scores[userId][gameId]?.score || 0;
    if (score > currentHigh) {
      scores[userId][gameId] = {
        score,
        details,
        achievedAt: db.now()
      };
      
      db.set(NAMESPACES.SCORES, scores);
      this.highScores = scores[userId];
      
      showToast(`New high score! ${score} points`, 'success');
      this.loadHighScoresDisplay();
      return true;
    }
    
    return false;
  }
  
  loadHighScoresDisplay() {
    const container = document.getElementById('highScoresContainer');
    const section = document.getElementById('highScoresSection');
    
    if (!container || !section) {
      return;
    }
    
    const games = [
      { id: 'trivia', name: 'Energy Trivia Blitz', icon: 'bi-question-circle-fill' },
      { id: 'matchmaker', name: 'Appliance Matchmaker', icon: 'bi-arrow-left-right' },
      { id: 'builder', name: 'Watt-Wise Builder', icon: 'bi-house-gear-fill' }
    ];
    
    const showCta = !isSignedIn();
    const ctaHtml = showCta ? `
        <div class="col-12">
          <div class="alert alert-info d-flex align-items-center justify-content-between">
            <div><i class="bi bi-info-circle me-2"></i>Sign in to save your scores and appear on the leaderboard.</div>
            <a href="auth.html" class="btn btn-primary btn-sm">Sign In</a>
          </div>
        </div>
      ` : '';

    const scoresHTML = games.map(game => {
      const scoreData = this.highScores[game.id];
      const score = scoreData?.score || 0;
      const achievedAt = scoreData?.achievedAt;
      
      return `
        <div class="col-md-4 mb-3">
          <div class="card h-100">
            <div class="card-body text-center">
              <div class="display-6 text-success mb-2">
                <i class="bi ${game.icon}"></i>
              </div>
              <h6 class="card-title">${game.name}</h6>
              <div class="h4 text-success mb-2">${score}</div>
              <small class="text-muted">
                ${achievedAt ? `Achieved ${new Date(achievedAt).toLocaleDateString()}` : 'No score yet'}
              </small>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    container.innerHTML = ctaHtml + scoresHTML;
    section.style.display = 'block';
  }
  
  getGameStats(gameId) {
    return this.highScores[gameId] || null;
  }
  
  getAllStats() {
    return this.highScores;
  }
}

function hideAnyOpenModals() {
  document.querySelectorAll('.modal.show').forEach(m => {
    const inst = window.bootstrap.Modal.getInstance(m) || window.bootstrap.Modal.getOrCreateInstance(m);
    inst.hide();
  });
}

// Ensure startGame is available globally
console.log('startGame function attached to window:', typeof window.startGame);

// Game loading functions (implemented in individual game modules)
// These will be overridden by the actual game modules when they load

// Initialize games manager
let gamesManager;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    gamesManager = new GamesManager();
  });
} else {
  gamesManager = new GamesManager();
}

// Export for use by game modules
export { gamesManager };
