// Energy Trivia Blitz game
import { gamesManager } from './games.js';
import { showToast } from './main.js';

class TriviaGame {
  constructor() {
    this.questions = [];
    this.currentQuestion = 0;
    this.score = 0;
    this.timeLeft = 0;
    this.timer = null;
    this.gameStarted = false;
    
    this.questions = this.loadQuestions();
  }
  
  loadQuestions() {
    return [
      {
        question: "What percentage of global electricity comes from renewable sources?",
        options: ["15%", "25%", "35%", "45%"],
        correct: 1,
        explanation: "As of 2023, renewable energy sources account for about 25% of global electricity generation, with solar and wind leading the growth.",
        category: "Renewable Energy"
      },
      {
        question: "Which appliance typically uses the most electricity in a home?",
        options: ["Refrigerator", "Air Conditioner", "Water Heater", "Lighting"],
        correct: 2,
        explanation: "Water heaters typically account for 18-20% of home energy use, making them one of the largest energy consumers.",
        category: "Home Energy"
      },
      {
        question: "How much energy can LED bulbs save compared to incandescent bulbs?",
        options: ["50%", "70%", "80%", "90%"],
        correct: 2,
        explanation: "LED bulbs use about 80% less energy than incandescent bulbs and last 25 times longer.",
        category: "Energy Efficiency"
      },
      {
        question: "What is the primary source of renewable energy in the United States?",
        options: ["Solar", "Wind", "Hydroelectric", "Geothermal"],
        correct: 1,
        explanation: "Wind energy is the largest source of renewable electricity in the US, followed by hydroelectric power.",
        category: "Renewable Energy"
      },
      {
        question: "Which temperature setting saves the most energy on a thermostat?",
        options: ["68°F in winter", "72°F in winter", "76°F in summer", "78°F in summer"],
        correct: 2,
        explanation: "Setting your thermostat to 76°F in summer can save 6-8% on cooling costs for every degree raised.",
        category: "Energy Efficiency"
      },
      {
        question: "What is the average lifespan of a solar panel?",
        options: ["10-15 years", "15-20 years", "20-25 years", "25-30 years"],
        correct: 3,
        explanation: "Most solar panels are guaranteed for 25 years and can last 30+ years with minimal maintenance.",
        category: "Solar Energy"
      },
      {
        question: "Which type of window is most energy efficient?",
        options: ["Single-pane", "Double-pane", "Triple-pane", "Quad-pane"],
        correct: 2,
        explanation: "Triple-pane windows provide the best insulation, reducing heat transfer by up to 50% compared to single-pane.",
        category: "Home Energy"
      },
      {
        question: "How much CO₂ does the average American household produce annually?",
        options: ["10-15 tons", "15-20 tons", "20-25 tons", "25-30 tons"],
        correct: 1,
        explanation: "The average US household produces about 16 tons of CO₂ annually, with transportation and electricity being the largest sources.",
        category: "Carbon Footprint"
      },
      {
        question: "What is the most efficient way to heat water?",
        options: ["Electric water heater", "Gas water heater", "Heat pump water heater", "Solar water heater"],
        correct: 2,
        explanation: "Heat pump water heaters are 2-3 times more efficient than conventional electric water heaters.",
        category: "Energy Efficiency"
      },
      {
        question: "Which renewable energy source has the highest capacity factor?",
        options: ["Solar PV", "Wind", "Hydroelectric", "Geothermal"],
        correct: 2,
        explanation: "Hydroelectric power has the highest capacity factor (40-60%), meaning it produces electricity more consistently than other renewables.",
        category: "Renewable Energy"
      }
    ];
  }
  
  start() {
    this.currentQuestion = 0;
    this.score = 0;
    this.timeLeft = 60; // 60 seconds
    this.gameStarted = true;
    
    this.renderGame();
    this.startTimer();
  }
  
  renderGame() {
    const container = document.getElementById('triviaGameContainer');
    if (!container) return;
    
    if (this.currentQuestion >= this.questions.length) {
      this.endGame();
      return;
    }
    
    const question = this.questions[this.currentQuestion];
    
    container.innerHTML = `
      <div class="row mb-4">
        <div class="col-6">
          <div class="d-flex align-items-center">
            <span class="badge bg-primary me-2">Question ${this.currentQuestion + 1}/${this.questions.length}</span>
            <span class="badge bg-success">${question.category}</span>
          </div>
        </div>
        <div class="col-6 text-end">
          <div class="d-flex align-items-center justify-content-end">
            <span class="me-3">Score: <strong class="text-success">${this.score}</strong></span>
            <span class="badge bg-warning">Time: <span id="timeDisplay">${this.timeLeft}</span>s</span>
          </div>
        </div>
      </div>
      
      <div class="progress mb-4" style="height: 8px;">
        <div class="progress-bar bg-success" style="width: ${((this.currentQuestion + 1) / this.questions.length) * 100}%"></div>
      </div>
      
      <div class="card">
        <div class="card-body">
          <h5 class="card-title text-center mb-4">${question.question}</h5>
          <div class="row g-3 mb-3">
            ${question.options.map((option, index) => `
              <div class="col-md-6">
                <button class="btn btn-outline-primary w-100 p-2 answer-btn" 
                        data-answer="${index}" 
                        style="min-height: 55px;">
                  ${option}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      
      <div class="text-center mt-3 mb-3">
        <button class="btn btn-secondary" onclick="triviaGame.skipQuestion()">
          <i class="bi bi-skip-forward me-2"></i>Skip Question
        </button>
      </div>
    `;
    
    // Add event listeners to answer buttons
    container.querySelectorAll('.answer-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const answer = parseInt(e.target.dataset.answer);
        this.checkAnswer(answer);
      });
    });
    
    // Debug: check button visibility after rendering
    setTimeout(() => {
      const buttons = container.querySelectorAll('.answer-btn');
      console.log('Trivia game rendered, found', buttons.length, 'answer buttons');
      if (buttons.length > 0) {
        const cs = getComputedStyle(buttons[0]);
        console.log('First answer button visibility:', {
          opacity: cs.opacity,
          visibility: cs.visibility,
          display: cs.display,
          transform: cs.transform
        });
      }
    }, 100);
  }
  
  checkAnswer(selectedAnswer) {
    const question = this.questions[this.currentQuestion];
    const isCorrect = selectedAnswer === question.correct;
    
    // Disable all buttons
    document.querySelectorAll('.answer-btn').forEach(btn => {
      btn.disabled = true;
      const answerIndex = parseInt(btn.dataset.answer);
      
      if (answerIndex === question.correct) {
        btn.classList.remove('btn-outline-primary');
        btn.classList.add('btn-success');
      } else if (answerIndex === selectedAnswer && !isCorrect) {
        btn.classList.remove('btn-outline-primary');
        btn.classList.add('btn-danger');
      }
    });
    
    if (isCorrect) {
      this.score += 10;
      showToast('Correct! +10 points', 'success');
    } else {
      showToast(`Incorrect. The answer was: ${question.options[question.correct]}`, 'error');
    }
    
    // Show explanation
    setTimeout(() => {
      this.showExplanation(question);
    }, 1500);
  }
  
  showExplanation(question) {
    const container = document.getElementById('triviaGameContainer');
    const explanationHTML = `
      <div class="alert alert-info mt-3 mb-3">
        <h6><i class="bi bi-lightbulb me-2"></i>Explanation</h6>
        <p class="mb-0">${question.explanation}</p>
      </div>
      <div class="text-center mt-3">
        <button class="btn btn-primary btn-lg" onclick="triviaGame.nextQuestion()">
          <i class="bi bi-arrow-right me-2"></i>Next Question
        </button>
      </div>
    `;
    
    container.insertAdjacentHTML('beforeend', explanationHTML);
  }
  
  skipQuestion() {
    this.nextQuestion();
  }
  
  nextQuestion() {
    this.currentQuestion++;
    this.renderGame();
  }
  
  startTimer() {
    this.timer = setInterval(() => {
      this.timeLeft--;
      const timeDisplay = document.getElementById('timeDisplay');
      if (timeDisplay) {
        timeDisplay.textContent = this.timeLeft;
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
    
    const container = document.getElementById('triviaGameContainer');
    if (!container) return;
    
    const percentage = Math.round((this.score / (this.questions.length * 10)) * 100);
    const timeBonus = Math.max(0, this.timeLeft * 2);
    const totalScore = this.score + timeBonus;
    
    let performance = '';
    if (percentage >= 90) performance = 'Excellent! 🌟';
    else if (percentage >= 70) performance = 'Great job! 👍';
    else if (percentage >= 50) performance = 'Good effort! 👏';
    else performance = 'Keep learning! 📚';
    
    container.innerHTML = `
      <div class="text-center">
        <div class="display-1 text-success mb-3">
          <i class="bi bi-trophy-fill"></i>
        </div>
        <h3 class="text-success mb-3">Game Complete!</h3>
        <div class="row mb-4">
          <div class="col-md-4">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Score</h6>
                <div class="h4 text-success">${this.score}</div>
              </div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Time Bonus</h6>
                <div class="h4 text-warning">+${timeBonus}</div>
              </div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Total</h6>
                <div class="h4 text-primary">${totalScore}</div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="alert alert-success mt-3 mb-3">
          <h5>${performance}</h5>
          <p class="mb-0">You answered ${Math.round(this.score / 10)} out of ${this.questions.length} questions correctly (${percentage}%)</p>
        </div>
        
        <div class="d-flex gap-3 justify-content-center mt-3">
          <button class="btn btn-success btn-lg" onclick="triviaGame.playAgain()">
            <i class="bi bi-arrow-clockwise me-2"></i>Play Again
          </button>
          <button class="btn btn-outline-primary btn-lg" data-bs-dismiss="modal">
            <i class="bi bi-check me-2"></i>Done
          </button>
        </div>
      </div>
    `;
    
    // Save high score
    gamesManager.saveHighScore('trivia', totalScore, {
      correctAnswers: Math.round(this.score / 10),
      totalQuestions: this.questions.length,
      percentage: percentage,
      timeBonus: timeBonus
    });
  }
  
  playAgain() {
    this.start();
  }
}

// Global trivia game instance
let triviaGame;

// Add a disposer on window:
window.disposeTriviaGame = function() {
  try {
    if (triviaGame?.timer) clearInterval(triviaGame.timer);
  } catch {}
  // Optional: clear container to reduce retained DOM
  const c = document.getElementById('triviaGameContainer');
  if (c) c.innerHTML = '';
  triviaGame = null;
};

// Load trivia game function
window.loadTriviaGame = function() {
  console.log('loadTriviaGame called');
  const container = document.getElementById('triviaGameContainer');
  if (!container) {
    console.error('triviaGameContainer not found');
    return;
  }
  console.log('triviaGameContainer found, loading game...');
  
  container.innerHTML = `
    <div class="text-center">
      <div class="display-4 text-success mb-4">
        <i class="bi bi-question-circle-fill"></i>
      </div>
      <h3 class="text-success mb-3">Energy Trivia Blitz</h3>
      <p class="text-muted mb-4">
        Test your knowledge about renewable energy, efficiency, and sustainability. 
        You have 60 seconds to answer as many questions as possible!
      </p>
      <div class="row mb-4">
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Questions</h6>
              <div class="h4 text-primary">10</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Time Limit</h6>
              <div class="h4 text-warning">60s</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Points per Question</h6>
              <div class="h4 text-success">10</div>
            </div>
          </div>
        </div>
      </div>
      <button class="btn btn-success btn-lg" onclick="triviaGame.start()">
        <i class="bi bi-play-fill me-2"></i>Start Game
      </button>
    </div>
  `;
  
  // Create global game instance
  triviaGame = new TriviaGame();
  window.triviaGame = triviaGame; // Make it globally accessible
  console.log('Trivia game instance created:', triviaGame);
  
  // Debug: confirm the buttons exist and are visible
  setTimeout(() => {
    const btn = document.querySelector('#triviaGameContainer .answer-btn');
    if (!btn) console.warn('Trivia UI mounted but no answer buttons yet (waiting for start).');
    else {
      const cs = getComputedStyle(btn);
      console.log('Answer button visible?', cs.opacity, cs.visibility, cs.display);
    }
  }, 0);
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    // Trivia game will be initialized when modal is opened
  });
}
