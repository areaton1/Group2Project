// Games launcher and shared utilities
import { db, NAMESPACES } from './storage.js';
import { getCurrentUser, isSignedIn } from './auth.js';
import { showToast, showModal } from './main.js';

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
    
    if (!container || !isSignedIn()) {
      if (section) section.style.display = 'none';
      return;
    }
    
    const games = [
      { id: 'trivia', name: 'Energy Trivia Blitz', icon: 'bi-question-circle-fill' },
      { id: 'matchmaker', name: 'Appliance Matchmaker', icon: 'bi-arrow-left-right' },
      { id: 'builder', name: 'Watt-Wise Builder', icon: 'bi-house-gear-fill' }
    ];
    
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
    
    container.innerHTML = scoresHTML;
    if (section) section.style.display = 'block';
  }
  
  getGameStats(gameId) {
    return this.highScores[gameId] || null;
  }
  
  getAllStats() {
    return this.highScores;
  }
}

// Global game launcher function
window.startGame = function(gameId) {
  if (!isSignedIn()) {
    showModal(
      'Sign In Required',
      '<p>Please sign in to play games and save your scores.</p><a href="auth.html" class="btn btn-primary">Sign In</a>',
      { footer: '' }
    );
    return;
  }
  
  const modalId = `${gameId}Modal`;
  const modal = new bootstrap.Modal(document.getElementById(modalId));
  
  // Load game content based on game ID
  switch (gameId) {
    case 'trivia':
      loadTriviaGame();
      break;
    case 'matchmaker':
      loadMatchmakerGame();
      break;
    case 'builder':
      loadBuilderGame();
      break;
    default:
      showToast('Game not found', 'error');
      return;
  }
  
  modal.show();
};

// Game loading functions (implemented in individual game modules)
window.loadTriviaGame = function() {
  // This will be implemented in game-trivia.js
  console.log('Loading trivia game...');
};

window.loadMatchmakerGame = function() {
  // This will be implemented in game-matchmaker.js
  console.log('Loading matchmaker game...');
};

window.loadBuilderGame = function() {
  // This will be implemented in game-builder.js
  console.log('Loading builder game...');
};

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
