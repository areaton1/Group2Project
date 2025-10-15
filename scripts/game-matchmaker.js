// Appliance Matchmaker game
import { gamesManager } from './games.js';
import { showToast } from './main.js';

class MatchmakerGame {
  constructor() {
    this.matches = [];
    this.currentMatch = 0;
    this.score = 0;
    this.timeLeft = 0;
    this.timer = null;
    this.gameStarted = false;
    this.draggedItem = null;
    
    this.matches = this.loadMatches();
  }
  
  loadMatches() {
    return [
      {
        appliance: "Washing Machine",
        applianceIcon: "bi-washer",
        practices: [
          { text: "Use cold water", correct: true, explanation: "Cold water washing saves 90% of the energy used for heating water." },
          { text: "Wash full loads", correct: true, explanation: "Full loads maximize efficiency and reduce the number of wash cycles needed." },
          { text: "Use hot water always", correct: false, explanation: "Hot water uses significantly more energy than cold water." },
          { text: "Air dry when possible", correct: true, explanation: "Air drying eliminates the energy use of the dryer completely." }
        ]
      },
      {
        appliance: "Refrigerator",
        applianceIcon: "bi-thermometer",
        practices: [
          { text: "Keep temperature at 37-40°F", correct: true, explanation: "This temperature range is optimal for food safety and energy efficiency." },
          { text: "Keep door closed", correct: true, explanation: "Opening the door frequently causes the fridge to work harder to maintain temperature." },
          { text: "Set temperature as low as possible", correct: false, explanation: "Too low temperatures waste energy without improving food preservation." },
          { text: "Clean coils regularly", correct: true, explanation: "Dirty coils reduce efficiency and increase energy consumption." }
        ]
      },
      {
        appliance: "Air Conditioner",
        applianceIcon: "bi-snow",
        practices: [
          { text: "Set thermostat to 78°F", correct: true, explanation: "78°F provides comfort while minimizing energy use for cooling." },
          { text: "Use ceiling fans", correct: true, explanation: "Fans allow you to raise the thermostat 4°F while maintaining comfort." },
          { text: "Keep windows open", correct: false, explanation: "Open windows let cool air escape, making the AC work harder." },
          { text: "Close blinds during day", correct: true, explanation: "Blocking sunlight reduces heat gain and AC workload." }
        ]
      },
      {
        appliance: "Water Heater",
        applianceIcon: "bi-droplet",
        practices: [
          { text: "Set temperature to 120°F", correct: true, explanation: "120°F is hot enough for most uses while saving energy and preventing scalding." },
          { text: "Insulate hot water pipes", correct: true, explanation: "Pipe insulation reduces heat loss and saves energy." },
          { text: "Set temperature to 140°F", correct: false, explanation: "140°F wastes energy and increases scalding risk." },
          { text: "Take shorter showers", correct: true, explanation: "Shorter showers directly reduce hot water consumption." }
        ]
      },
      {
        appliance: "Lighting",
        applianceIcon: "bi-lightbulb",
        practices: [
          { text: "Use LED bulbs", correct: true, explanation: "LEDs use 80% less energy and last 25 times longer than incandescent bulbs." },
          { text: "Turn off when not needed", correct: true, explanation: "Turning off lights saves energy immediately." },
          { text: "Use incandescent bulbs", correct: false, explanation: "Incandescent bulbs are highly inefficient and waste energy." },
          { text: "Use natural light", correct: true, explanation: "Natural light is free and reduces the need for artificial lighting." }
        ]
      }
    ];
  }
  
  start() {
    this.currentMatch = 0;
    this.score = 0;
    this.timeLeft = 300; // 5 minutes
    this.gameStarted = true;
    
    this.renderGame();
    this.startTimer();
  }
  
  renderGame() {
    const container = document.getElementById('matchmakerGameContainer');
    if (!container) return;
    
    if (this.currentMatch >= this.matches.length) {
      this.endGame();
      return;
    }
    
    const match = this.matches[this.currentMatch];
    
    container.innerHTML = `
      <div class="row mb-4">
        <div class="col-6">
          <div class="d-flex align-items-center">
            <span class="badge bg-primary me-2">Match ${this.currentMatch + 1}/${this.matches.length}</span>
            <span class="badge bg-success">Drag & Drop</span>
          </div>
        </div>
        <div class="col-6 text-end">
          <div class="d-flex align-items-center justify-content-end">
            <span class="me-3">Score: <strong class="text-success">${this.score}</strong></span>
            <span class="badge bg-warning">Time: <span id="timeDisplay">${Math.floor(this.timeLeft / 60)}:${(this.timeLeft % 60).toString().padStart(2, '0')}</span></span>
          </div>
        </div>
      </div>
      
      <div class="progress mb-4" style="height: 8px;">
        <div class="progress-bar bg-success" style="width: ${((this.currentMatch + 1) / this.matches.length) * 100}%"></div>
      </div>
      
      <div class="row">
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header text-center">
              <h5 class="mb-0">
                <i class="bi ${match.applianceIcon} me-2"></i>${match.appliance}
              </h5>
              <p class="text-muted mb-0">Drag the correct practices here</p>
            </div>
            <div class="card-body">
              <div class="drop-zone" id="dropZone" style="min-height: 300px;">
                <div class="text-center text-muted py-5">
                  <i class="bi bi-arrow-down-circle display-4"></i>
                  <p class="mt-2">Drop correct practices here</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header text-center">
              <h5 class="mb-0">Energy-Saving Practices</h5>
              <p class="text-muted mb-0">Drag the correct ones to the appliance</p>
            </div>
            <div class="card-body">
              <div class="practices-container" style="max-height: 300px; overflow-y: auto;">
                ${match.practices.map((practice, index) => `
                  <div class="practice-item" 
                       draggable="true" 
                       data-index="${index}"
                       data-correct="${practice.correct}">
                    <div class="card mb-2">
                      <div class="card-body py-2">
                        <div class="d-flex align-items-center">
                          <i class="bi bi-grip-vertical text-muted me-2"></i>
                          <span>${practice.text}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="text-center mt-3 mb-3">
        <button class="btn btn-primary btn-lg" onclick="matchmakerGame.checkMatch()">
          <i class="bi bi-check-circle me-2"></i>Check Match
        </button>
        <button class="btn btn-outline-secondary ms-2" onclick="matchmakerGame.skipMatch()">
          <i class="bi bi-skip-forward me-2"></i>Skip
        </button>
      </div>
    `;
    
    this.setupDragAndDrop();
  }
  
  setupDragAndDrop() {
    const practiceItems = document.querySelectorAll('.practice-item');
    const dropZone = document.getElementById('dropZone');
    
    practiceItems.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        this.draggedItem = item;
        item.style.opacity = '0.5';
        e.dataTransfer.effectAllowed = 'move';
      });
      
      item.addEventListener('dragend', (e) => {
        item.style.opacity = '1';
        this.draggedItem = null;
      });
    });
    
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      dropZone.classList.add('drag-over');
    });
    
    dropZone.addEventListener('dragleave', (e) => {
      dropZone.classList.remove('drag-over');
    });
    
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      
      if (this.draggedItem) {
        // Check if item is already in drop zone
        if (this.draggedItem.parentNode === dropZone) {
          return;
        }
        
        // Move item to drop zone
        this.draggedItem.style.opacity = '1';
        dropZone.appendChild(this.draggedItem);
        
        // Remove the placeholder text if it exists
        const placeholder = dropZone.querySelector('.text-center.text-muted');
        if (placeholder) {
          placeholder.remove();
        }
      }
    });
  }
  
  checkMatch() {
    const dropZone = document.getElementById('dropZone');
    const droppedItems = dropZone.querySelectorAll('.practice-item');
    const match = this.matches[this.currentMatch];
    
    let correctCount = 0;
    let totalCorrect = match.practices.filter(p => p.correct).length;
    let wrongCount = 0;
    
    // Check each dropped item
    droppedItems.forEach(item => {
      const index = parseInt(item.dataset.index);
      const isCorrect = match.practices[index].correct;
      
      if (isCorrect) {
        correctCount++;
        item.classList.add('border-success', 'bg-success', 'bg-opacity-10');
      } else {
        wrongCount++;
        item.classList.add('border-danger', 'bg-danger', 'bg-opacity-10');
      }
    });
    
    // Check if user got everything right
    const isPerfect = correctCount === totalCorrect && wrongCount === 0;
    
    if (isPerfect) {
      // Show success popup for perfect match
      this.showSuccessPopup(correctCount, totalCorrect);
    } else {
      // Show wrong answer feedback with correct answers
      this.showWrongAnswerFeedback(correctCount, totalCorrect, wrongCount, match);
    }
  }
  
  showSuccessPopup(correctCount, totalCorrect) {
    const container = document.getElementById('matchmakerGameContainer');
    const score = Math.round((correctCount / totalCorrect) * 100);
    this.score += score;
    
    // Show success popup with smooth animation
    const successHTML = `
      <div class="position-fixed top-50 start-50 translate-middle" style="z-index: 9999; animation: fadeInScale 0.3s ease-out;">
        <div class="card shadow-lg border-0" style="min-width: 400px; transform: scale(0.9); animation: popIn 0.4s ease-out forwards;">
          <div class="card-body text-center p-4">
            <div class="display-1 text-success mb-3" style="animation: bounceIn 0.6s ease-out 0.2s both;">
              <i class="bi bi-check-circle-fill"></i>
            </div>
            <h3 class="text-success mb-3" style="animation: slideInUp 0.5s ease-out 0.3s both;">Perfect Match!</h3>
            <p class="lead mb-3" style="animation: slideInUp 0.5s ease-out 0.4s both;">You got all ${correctCount} correct practices!</p>
            <div class="badge bg-success fs-6 mb-3" style="animation: slideInUp 0.5s ease-out 0.5s both;">+${score} points</div>
            <div class="progress mt-3" style="height: 4px; animation: slideInUp 0.5s ease-out 0.6s both;">
              <div class="progress-bar bg-success" style="width: 0%; animation: progressFill 2s ease-out 0.8s forwards;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    
    container.insertAdjacentHTML('beforeend', successHTML);
    
    showToast(`Perfect! +${score} points`, 'success');
    
    // Auto-advance after 2.5 seconds
    setTimeout(() => {
      this.nextMatch();
    }, 2500);
  }
  
  showWrongAnswerFeedback(correctCount, totalCorrect, wrongCount, match) {
    const container = document.getElementById('matchmakerGameContainer');
    const score = Math.round((correctCount / totalCorrect) * 100);
    this.score += score;
    
    // Show wrong answer popup with smooth animation
    const wrongHTML = `
      <div class="position-fixed top-50 start-50 translate-middle" style="z-index: 9999; animation: fadeInScale 0.3s ease-out;">
        <div class="card shadow-lg border-0" style="min-width: 500px; transform: scale(0.9); animation: popIn 0.4s ease-out forwards;">
          <div class="card-body text-center p-4">
            <div class="display-1 text-warning mb-3" style="animation: shakeIn 0.6s ease-out 0.2s both;">
              <i class="bi bi-exclamation-triangle-fill"></i>
            </div>
            <h3 class="text-warning mb-3" style="animation: slideInUp 0.5s ease-out 0.3s both;">Not Quite Right</h3>
            <p class="lead mb-3" style="animation: slideInUp 0.5s ease-out 0.4s both;">You got ${correctCount} out of ${totalCorrect} correct</p>
            <div class="badge bg-warning fs-6 mb-3" style="animation: slideInUp 0.5s ease-out 0.5s both;">+${score} points</div>
            <div class="progress mt-3" style="height: 4px; animation: slideInUp 0.5s ease-out 0.6s both;">
              <div class="progress-bar bg-warning" style="width: 0%; animation: progressFill 1.5s ease-out 0.8s forwards;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    
    container.insertAdjacentHTML('beforeend', wrongHTML);
    
    showToast(`Got ${correctCount}/${totalCorrect} correct (+${score} points)`, 'warning');
    
    // Show correct answers after 2 seconds
    setTimeout(() => {
      this.showCorrectAnswers(match);
    }, 2000);
  }
  
  showCorrectAnswers(match) {
    const container = document.getElementById('matchmakerGameContainer');
    
    // Clear the popup with fade out
    const popup = container.querySelector('.position-fixed');
    if (popup) {
      popup.style.animation = 'fadeOut 0.3s ease-out forwards';
      setTimeout(() => popup.remove(), 300);
    }
    
    // Show correct answers with smooth animation
    const correctAnswers = match.practices.filter(p => p.correct);
    const explanations = correctAnswers.map((practice, index) => `
      <div class="alert alert-success" style="animation: slideInLeft 0.5s ease-out ${index * 0.1}s both;">
        <strong>${practice.text}:</strong> ${practice.explanation}
      </div>
    `).join('');
    
    const answersHTML = `
      <div class="alert alert-info mt-3 mb-3" style="animation: slideInDown 0.5s ease-out 0.2s both;">
        <h6><i class="bi bi-lightbulb me-2"></i>Correct Answers for ${match.appliance}</h6>
        <p class="mb-0">Here are the energy-saving practices that match this appliance:</p>
      </div>
      <div class="mb-4">
        ${explanations}
      </div>
      <div class="text-center mt-3" style="animation: slideInUp 0.5s ease-out 0.8s both;">
        <div class="progress" style="height: 6px; width: 200px; margin: 0 auto;">
          <div class="progress-bar bg-primary" style="width: 0%; animation: progressFill 2s ease-out 1s forwards;"></div>
        </div>
        <p class="mt-2 text-muted">Moving to next question...</p>
      </div>
    `;
    
    container.insertAdjacentHTML('beforeend', answersHTML);
    
    // Auto-advance after 3.5 seconds
    setTimeout(() => {
      this.nextMatch();
    }, 3500);
  }
  
  
  skipMatch() {
    this.nextMatch();
  }
  
  nextMatch() {
    this.currentMatch++;
    this.renderGame();
  }
  
  startTimer() {
    this.timer = setInterval(() => {
      this.timeLeft--;
      const timeDisplay = document.getElementById('timeDisplay');
      if (timeDisplay) {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        timeDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
      
      if (this.timeLeft <= 0) {
        this.endGame();
      }
    }, 1000);
  }
  
  endGame() {
    if (this.timer) {
      clearInterval(this.timer);
    }
    
    const container = document.getElementById('matchmakerGameContainer');
    if (!container) return;
    
    const percentage = Math.round((this.score / (this.matches.length * 100)) * 100);
    
    let performance = '';
    if (percentage >= 90) performance = 'Perfect matching! 🌟';
    else if (percentage >= 70) performance = 'Great job! 👍';
    else if (percentage >= 50) performance = 'Good effort! 👏';
    else performance = 'Keep learning! 📚';
    
    container.innerHTML = `
      <div class="text-center">
        <div class="display-1 text-success mb-3">
          <i class="bi bi-check-circle-fill"></i>
        </div>
        <h3 class="text-success mb-3">Game Complete!</h3>
        <div class="row mb-4">
          <div class="col-md-6">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Total Score</h6>
                <div class="h4 text-success">${this.score}</div>
              </div>
            </div>
          </div>
          <div class="col-md-6">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Accuracy</h6>
                <div class="h4 text-success">${percentage}%</div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="alert alert-success mt-3 mb-3">
          <h5>${performance}</h5>
          <p class="mb-0">You completed ${this.matches.length} appliance matches with an average accuracy of ${percentage}%</p>
        </div>
        
        <div class="d-flex gap-3 justify-content-center mt-4">
          <button class="btn btn-success btn-lg" onclick="matchmakerGame.playAgain()">
            <i class="bi bi-arrow-clockwise me-2"></i>Play Again
          </button>
          <button class="btn btn-outline-primary btn-lg" data-bs-dismiss="modal">
            <i class="bi bi-check me-2"></i>Done
          </button>
        </div>
      </div>
    `;
    
    // Save high score
    gamesManager.saveHighScore('matchmaker', this.score, {
      accuracy: percentage,
      matchesCompleted: this.matches.length,
      averageScore: Math.round(this.score / this.matches.length)
    });
  }
  
  playAgain() {
    this.start();
  }
}

// Global matchmaker game instance
let matchmakerGame;

window.disposeMatchmakerGame = function() {
  try {
    if (matchmakerGame?.timer) clearInterval(matchmakerGame.timer);
  } catch {}
  const c = document.getElementById('matchmakerGameContainer');
  if (c) c.innerHTML = '';
  matchmakerGame = null;
};

// Load matchmaker game function
window.loadMatchmakerGame = function() {
  const container = document.getElementById('matchmakerGameContainer');
  if (!container) return;
  
  container.innerHTML = `
    <div class="text-center">
      <div class="display-4 text-success mb-4">
        <i class="bi bi-arrow-left-right"></i>
      </div>
      <h3 class="text-success mb-3">Appliance Matchmaker</h3>
      <p class="text-muted mb-4">
        Match energy-saving practices with the right appliances. 
        Drag the correct practices to each appliance to earn points!
      </p>
      <div class="row mb-4">
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Appliances</h6>
              <div class="h4 text-success">5</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Time Limit</h6>
              <div class="h4 text-warning">5 min</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Max Score</h6>
              <div class="h4 text-success">500</div>
            </div>
          </div>
        </div>
      </div>
      <button class="btn btn-success btn-lg" onclick="matchmakerGame.start()">
        <i class="bi bi-play-fill me-2"></i>Start Game
      </button>
    </div>
  `;
  
  // Create global game instance
  matchmakerGame = new MatchmakerGame();
  window.matchmakerGame = matchmakerGame; // Make it globally accessible
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    // Matchmaker game will be initialized when modal is opened
  });
}
