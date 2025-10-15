// Watt-Wise Builder game
import { gamesManager } from './games.js';
import { showToast } from './main.js';

class BuilderGame {
  constructor() {
    this.rooms = [];
    this.upgrades = [];
    this.budget = 10000; // $10,000 budget
    this.currentBudget = 10000;
    this.totalCO2Saved = 0;
    this.totalCost = 0;
    this.gameStarted = false;
    
    this.initializeGameData();
  }
  
  initializeGameData() {
    this.rooms = [
      {
        id: 'living-room',
        name: 'Living Room',
        icon: 'bi-tv',
        currentCO2: 150,
        upgrades: []
      },
      {
        id: 'kitchen',
        name: 'Kitchen',
        icon: 'bi-house-door',
        currentCO2: 200,
        upgrades: []
      },
      {
        id: 'bedroom',
        name: 'Bedroom',
        icon: 'bi-moon-fill',
        currentCO2: 100,
        upgrades: []
      },
      {
        id: 'bathroom',
        name: 'Bathroom',
        icon: 'bi-droplet',
        currentCO2: 80,
        upgrades: []
      },
      {
        id: 'basement',
        name: 'Basement',
        icon: 'bi-box',
        currentCO2: 120,
        upgrades: []
      },
      {
        id: 'attic',
        name: 'Attic',
        icon: 'bi-house',
        currentCO2: 90,
        upgrades: []
      }
    ];
    
    this.upgrades = [
      {
        id: 'led-lighting',
        name: 'LED Lighting',
        cost: 500,
        co2Reduction: 30,
        description: 'Replace all incandescent bulbs with LED bulbs',
        category: 'Lighting',
        icon: 'bi-lightbulb'
      },
      {
        id: 'smart-thermostat',
        name: 'Smart Thermostat',
        cost: 300,
        co2Reduction: 25,
        description: 'Programmable thermostat for better temperature control',
        category: 'HVAC',
        icon: 'bi-thermometer'
      },
      {
        id: 'insulation',
        name: 'Wall Insulation',
        cost: 2000,
        co2Reduction: 60,
        description: 'Add insulation to exterior walls',
        category: 'Insulation',
        icon: 'bi-house-gear'
      },
      {
        id: 'energy-efficient-windows',
        name: 'Energy-Efficient Windows',
        cost: 3000,
        co2Reduction: 45,
        description: 'Replace old windows with double-pane windows',
        category: 'Windows',
        icon: 'bi-window'
      },
      {
        id: 'solar-panels',
        name: 'Solar Panels',
        cost: 8000,
        co2Reduction: 120,
        description: 'Install rooftop solar panels',
        category: 'Renewable',
        icon: 'bi-sun'
      },
      {
        id: 'heat-pump',
        name: 'Heat Pump',
        cost: 5000,
        co2Reduction: 80,
        description: 'Replace furnace with efficient heat pump',
        category: 'HVAC',
        icon: 'bi-snow'
      },
      {
        id: 'smart-power-strips',
        name: 'Smart Power Strips',
        cost: 200,
        co2Reduction: 15,
        description: 'Eliminate phantom loads from electronics',
        category: 'Electronics',
        icon: 'bi-plug'
      },
      {
        id: 'low-flow-fixtures',
        name: 'Low-Flow Fixtures',
        cost: 400,
        co2Reduction: 20,
        description: 'Install low-flow showerheads and faucets',
        category: 'Water',
        icon: 'bi-droplet'
      },
      {
        id: 'energy-efficient-appliances',
        name: 'Energy Star Appliances',
        cost: 1500,
        co2Reduction: 40,
        description: 'Replace old appliances with Energy Star models',
        category: 'Appliances',
        icon: 'bi-washer'
      },
      {
        id: 'attic-insulation',
        name: 'Attic Insulation',
        cost: 800,
        co2Reduction: 35,
        description: 'Add insulation to attic floor',
        category: 'Insulation',
        icon: 'bi-house'
      }
    ];
  }
  
  start() {
    this.currentBudget = this.budget;
    this.totalCO2Saved = 0;
    this.totalCost = 0;
    this.gameStarted = true;
    
    // Reset room upgrades
    this.rooms.forEach(room => {
      room.upgrades = [];
    });
    
    this.renderGame();
  }
  
  renderGame() {
    const container = document.getElementById('builderGameContainer');
    if (!container) return;
    
    container.innerHTML = `
      <div class="row mb-4">
        <div class="col-md-8">
          <div class="d-flex align-items-center">
            <span class="badge bg-primary me-2">Watt-Wise Builder</span>
            <span class="badge bg-success">Budget: $${this.currentBudget.toLocaleString()}</span>
          </div>
        </div>
        <div class="col-md-4 text-end">
          <div class="d-flex align-items-center justify-content-end">
            <span class="me-3">CO₂ Saved: <strong class="text-success">${this.totalCO2Saved} kg</strong></span>
            <span class="badge bg-info">ROI: ${this.calculateROI()}%</span>
          </div>
        </div>
      </div>
      
      <div class="row">
        <div class="col-lg-7">
          <div class="card">
            <div class="card-header">
              <h5 class="mb-0">
                <i class="bi bi-house me-2"></i>House Layout
              </h5>
            </div>
            <div class="card-body">
              <div class="row g-3" id="roomsContainer">
                ${this.rooms.map(room => this.renderRoom(room)).join('')}
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-lg-5">
          <div class="card">
            <div class="card-header">
              <h5 class="mb-0">
                <i class="bi bi-tools me-2"></i>Available Upgrades
              </h5>
            </div>
            <div class="card-body">
              <div class="upgrades-container" id="upgradesContainer" style="max-height: 400px; overflow-y: auto;">
                ${this.upgrades.map(upgrade => this.renderUpgrade(upgrade)).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="row mt-4">
        <div class="col-12">
          <div class="card">
            <div class="card-body">
              <div class="row text-center">
                <div class="col-md-3">
                  <div class="h4 text-success">${this.totalCO2Saved} kg</div>
                  <small class="text-muted">CO₂ Saved</small>
                </div>
                <div class="col-md-3">
                  <div class="h4 text-primary">$${this.totalCost.toLocaleString()}</div>
                  <small class="text-muted">Total Cost</small>
                </div>
                <div class="col-md-3">
                  <div class="h4 text-info">${this.calculateROI()}%</div>
                  <small class="text-muted">ROI</small>
                </div>
                <div class="col-md-3">
                  <div class="h4 text-warning">$${this.currentBudget.toLocaleString()}</div>
                  <small class="text-muted">Remaining Budget</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="text-center mt-3 mb-3">
        <button class="btn btn-success btn-lg" onclick="builderGame.finishGame()">
          <i class="bi bi-check-circle me-2"></i>Finish Building
        </button>
        <button class="btn btn-outline-secondary ms-2" onclick="builderGame.resetGame()">
          <i class="bi bi-arrow-clockwise me-2"></i>Reset
        </button>
      </div>
    `;
    
    this.setupDragAndDrop();
  }
  
  renderRoom(room) {
    const roomUpgrades = room.upgrades.map(upgradeId => 
      this.upgrades.find(u => u.id === upgradeId)
    ).filter(Boolean);
    
    const roomCO2Reduction = roomUpgrades.reduce((sum, upgrade) => sum + upgrade.co2Reduction, 0);
    const roomCost = roomUpgrades.reduce((sum, upgrade) => sum + upgrade.cost, 0);
    
    return `
      <div class="col-md-6 col-lg-4 col-xl-4">
        <div class="card room-card" data-room-id="${room.id}">
          <div class="card-body text-center p-3">
            <div class="display-6 text-primary mb-3">
              <i class="bi ${room.icon}"></i>
            </div>
            <h6 class="card-title mb-3 text-truncate" title="${room.name}">${room.name}</h6>

            <div class="row align-items-center mb-2 text-nowrap">
              <div class="col-6 pe-1 text-start">
                <small class="text-muted d-block text-truncate">CO₂ Reduction</small>
                <span class="text-success fw-bold">${roomCO2Reduction}&nbsp;kg</span>
              </div>
              <div class="col-6 ps-1 text-end">
                <small class="text-muted d-block text-truncate">Cost</small>
                <span class="text-primary fw-bold">$${roomCost.toLocaleString()}</span>
              </div>
            </div>

            <div class="upgrades-list mt-auto">
              ${roomUpgrades.map(upgrade => `
                <span class="badge bg-success me-1 mb-1 text-truncate" title="${upgrade.name}" style="max-width: 100%;">
                  ${upgrade.name}
                </span>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  renderUpgrade(upgrade) {
    const canAfford = upgrade.cost <= this.currentBudget;
    const isUsed = this.rooms.some(room => room.upgrades.includes(upgrade.id));
    
    return `
      <div class="upgrade-item mb-2 ${!canAfford ? 'opacity-50' : ''} ${isUsed ? 'used' : ''}" 
           data-upgrade-id="${upgrade.id}"
           draggable="${canAfford && !isUsed}">
        <div class="card">
          <div class="card-body p-2">
            <div class="d-flex align-items-center">
              <i class="bi ${upgrade.icon} text-primary me-2"></i>
              <div class="flex-grow-1">
                <h6 class="mb-1" style="font-size: 0.9rem;">${upgrade.name}</h6>
                <small class="text-muted" style="font-size: 0.75rem;">${upgrade.description}</small>
                <div class="d-flex justify-content-between mt-1">
                  <small class="text-success" style="font-size: 0.7rem;">-${upgrade.co2Reduction}kg CO₂</small>
                  <small class="text-primary" style="font-size: 0.7rem;">$${upgrade.cost.toLocaleString()}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  setupDragAndDrop() {
    const upgradeItems = document.querySelectorAll('.upgrade-item');
    const roomCards = document.querySelectorAll('.room-card');
    
    upgradeItems.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.dataset.upgradeId);
        item.style.opacity = '0.5';
      });
      
      item.addEventListener('dragend', (e) => {
        item.style.opacity = '1';
      });
    });
    
    roomCards.forEach(room => {
      room.addEventListener('dragover', (e) => {
        e.preventDefault();
        room.classList.add('drag-over');
      });
      
      room.addEventListener('dragleave', (e) => {
        room.classList.remove('drag-over');
      });
      
      room.addEventListener('drop', (e) => {
        e.preventDefault();
        room.classList.remove('drag-over');
        
        const upgradeId = e.dataTransfer.getData('text/plain');
        const roomId = room.dataset.roomId;
        
        this.addUpgradeToRoom(upgradeId, roomId);
      });
    });
  }
  
  addUpgradeToRoom(upgradeId, roomId) {
    const upgrade = this.upgrades.find(u => u.id === upgradeId);
    const room = this.rooms.find(r => r.id === roomId);
    
    if (!upgrade || !room) return;
    
    if (upgrade.cost > this.currentBudget) {
      showToast('Not enough budget for this upgrade', 'warning');
      return;
    }
    
    if (room.upgrades.includes(upgradeId)) {
      showToast('This upgrade is already applied to this room', 'info');
      return;
    }
    
    room.upgrades.push(upgradeId);
    this.currentBudget -= upgrade.cost;
    this.totalCost += upgrade.cost;
    this.totalCO2Saved += upgrade.co2Reduction;
    
    showToast(`Added ${upgrade.name} to ${room.name}`, 'success');
    this.renderGame();
  }
  
  calculateROI() {
    if (this.totalCost === 0) return 0;
    const annualSavings = this.totalCO2Saved * 0.1; // $0.10 per kg CO2 saved annually
    return Math.round((annualSavings / this.totalCost) * 100);
  }
  
  finishGame() {
    const container = document.getElementById('builderGameContainer');
    if (!container) return;
    
    const efficiency = this.calculateEfficiency();
    const roi = this.calculateROI();
    
    let performance = '';
    if (efficiency >= 90) performance = 'Outstanding efficiency! 🌟';
    else if (efficiency >= 70) performance = 'Great job! 👍';
    else if (efficiency >= 50) performance = 'Good effort! 👏';
    else performance = 'Keep optimizing! 📚';
    
    container.innerHTML = `
      <div class="text-center">
        <div class="display-1 text-success mb-3">
          <i class="bi bi-house-check-fill"></i>
        </div>
        <h3 class="text-success mb-3">Building Complete!</h3>
        
        <div class="row mb-4">
          <div class="col-md-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">CO₂ Saved</h6>
                <div class="h4 text-success">${this.totalCO2Saved} kg</div>
              </div>
            </div>
          </div>
          <div class="col-md-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Total Cost</h6>
                <div class="h4 text-primary">$${this.totalCost.toLocaleString()}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">ROI</h6>
                <div class="h4 text-info">${roi}%</div>
              </div>
            </div>
          </div>
          <div class="col-md-3">
            <div class="card">
              <div class="card-body">
                <h6 class="card-title">Efficiency</h6>
                <div class="h4 text-warning">${efficiency}%</div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="alert alert-success mt-3 mb-3">
          <h5>${performance}</h5>
          <p class="mb-0">
            You saved ${this.totalCO2Saved} kg of CO₂ with an efficiency rating of ${efficiency}% 
            and a return on investment of ${roi}%
          </p>
        </div>
        
        <div class="d-flex gap-3 justify-content-center mt-3">
          <button class="btn btn-success btn-lg" onclick="builderGame.playAgain()">
            <i class="bi bi-arrow-clockwise me-2"></i>Build Again
          </button>
          <button class="btn btn-outline-primary btn-lg" data-bs-dismiss="modal">
            <i class="bi bi-check me-2"></i>Done
          </button>
        </div>
      </div>
    `;
    
    // Save high score
    gamesManager.saveHighScore('builder', this.totalCO2Saved, {
      totalCost: this.totalCost,
      roi: roi,
      efficiency: efficiency,
      upgradesUsed: this.rooms.reduce((sum, room) => sum + room.upgrades.length, 0)
    });
  }
  
  calculateEfficiency() {
    const maxPossibleCO2 = this.upgrades.reduce((sum, upgrade) => sum + upgrade.co2Reduction, 0);
    return Math.round((this.totalCO2Saved / maxPossibleCO2) * 100);
  }
  
  resetGame() {
    this.start();
  }
  
  playAgain() {
    this.start();
  }
}

// Global builder game instance
let builderGame;

window.disposeBuilderGame = function() {
  // Builder has no interval, but clear drag/drop listeners by nuking DOM
  const c = document.getElementById('builderGameContainer');
  if (c) c.innerHTML = '';
  builderGame = null;
};

// Load builder game function
window.loadBuilderGame = function() {
  const container = document.getElementById('builderGameContainer');
  if (!container) return;
  
  container.innerHTML = `
    <div class="text-center">
      <div class="display-4 text-success mb-4">
        <i class="bi bi-house-gear-fill"></i>
      </div>
      <h3 class="text-success mb-3">Watt-Wise Builder</h3>
      <p class="text-muted mb-4">
        Design an energy-efficient home within your budget. Drag upgrades to rooms 
        to maximize CO₂ savings and return on investment!
      </p>
      <div class="row mb-4">
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Budget</h6>
              <div class="h4 text-primary">$10,000</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Rooms</h6>
              <div class="h4 text-info">6</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card">
            <div class="card-body">
              <h6 class="card-title">Upgrades</h6>
              <div class="h4 text-success">10</div>
            </div>
          </div>
        </div>
      </div>
      <button class="btn btn-success btn-lg" onclick="builderGame.start()">
        <i class="bi bi-play-fill me-2"></i>Start Building
      </button>
    </div>
  `;
  
  // Create global game instance
  builderGame = new BuilderGame();
  window.builderGame = builderGame; // Make it globally accessible
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    // Builder game will be initialized when modal is opened
  });
}
