// Carbon footprint calculator functionality
import { calculateFootprint, saveCalculation } from './carbon.js';
import { showToast, showModal, formatCO2 } from './main.js';
import { isSignedIn } from './auth.js';

class Calculator {
  constructor() {
    this.currentStep = 1;
    this.totalSteps = 4;
    this.formData = {};
    this.calculation = null;
    
    this.init();
  }
  
  formatAnnual(kg) {
    const n = Number(kg || 0);
    const rounded = Math.round(n); // use 0 decimals; change if you want
    return `${rounded.toLocaleString('en-US')} kg CO₂/year`;
  }

  renderScore(total) {
    const txt = this.formatAnnual(total);
    document.querySelectorAll('[data-bind="score"]').forEach(el => { el.textContent = txt; });
  }
  
  init() {
    this.setupEventListeners();
    this.updateStepDisplay();
    this.initializeTooltips();
    // Ensure nav buttons match initial step state
    this.updateNavigationButtons();
  }
  
  setupEventListeners() {
    // Navigation buttons
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');
    const calculateBtn = document.getElementById('calculateBtn');
    const saveResultsBtn = document.getElementById('saveResults');
    const startOverBtn = document.getElementById('startOver');
    
    if (nextBtn) nextBtn.addEventListener('click', () => this.nextStep());
    if (prevBtn) prevBtn.addEventListener('click', () => this.prevStep());
    if (calculateBtn) calculateBtn.addEventListener('click', () => this.calculate());
    if (saveResultsBtn) saveResultsBtn.addEventListener('click', () => this.saveResults());
    if (startOverBtn) startOverBtn.addEventListener('click', () => this.startOver());
    
    // Form validation
    const form = document.getElementById('calculatorForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentStep === this.totalSteps) {
          this.calculate();
        } else {
          this.nextStep();
        }
      });
    }
    
    // Real-time validation
    const inputs = document.querySelectorAll('input, select');
    inputs.forEach(input => {
      input.addEventListener('blur', () => this.validateField(input));
      input.addEventListener('input', () => this.clearFieldError(input));
    });
  }
  
  initializeTooltips() {
    // Initialize Bootstrap tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
      return new bootstrap.Tooltip(tooltipTriggerEl);
    });
  }
  
  nextStep() {
    if (this.validateCurrentStep()) {
      this.collectStepData();
      this.currentStep++;
      this.updateStepDisplay();
      this.updateNavigationButtons();
      // Auto-calc when arriving on the results step to avoid missed clicks
      if (this.currentStep === this.totalSteps) {
        this.calculate();
      }
    }
  }
  
  prevStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.updateStepDisplay();
      this.updateNavigationButtons();
    }
  }
  
  validateCurrentStep() {
    const currentStepElement = document.getElementById(`step${this.currentStep}`);
    if (!currentStepElement) return false;
    
    const inputs = currentStepElement.querySelectorAll('input[required], select[required]');
    let isValid = true;
    
    inputs.forEach(input => {
      if (!this.validateField(input)) {
        isValid = false;
      }
    });
    
    // Custom validation for current step
    if (this.currentStep === 1) {
      // At least one energy input should be provided
      const energyInputs = ['electricity', 'naturalGas', 'heatingOil', 'propane'];
      const hasEnergyInput = energyInputs.some(id => {
        const input = document.getElementById(id);
        return input && input.value && parseFloat(input.value) > 0;
      });
      
      if (!hasEnergyInput) {
        showToast('Please enter at least one energy consumption value', 'warning');
        isValid = false;
      }
    }
    
    return isValid;
  }
  
  validateField(input) {
    const value = input.value.trim();
    const isRequired = input.hasAttribute('required');
    const min = parseFloat(input.getAttribute('min'));
    const max = parseFloat(input.getAttribute('max'));
    
    // Clear previous errors
    this.clearFieldError(input);
    
    if (isRequired && !value) {
      this.showFieldError(input, 'This field is required');
      return false;
    }
    
    if (value && !isNaN(parseFloat(value))) {
      const numValue = parseFloat(value);
      if (min !== null && numValue < min) {
        this.showFieldError(input, `Value must be at least ${min}`);
        return false;
      }
      if (max !== null && numValue > max) {
        this.showFieldError(input, `Value must be at most ${max}`);
        return false;
      }
    }
    
    return true;
  }
  
  showFieldError(input, message) {
    input.classList.add('is-invalid');
    
    let feedback = input.parentNode.querySelector('.invalid-feedback');
    if (!feedback) {
      feedback = document.createElement('div');
      feedback.className = 'invalid-feedback';
      input.parentNode.appendChild(feedback);
    }
    feedback.textContent = message;
  }
  
  clearFieldError(input) {
    input.classList.remove('is-invalid');
    const feedback = input.parentNode.querySelector('.invalid-feedback');
    if (feedback) {
      feedback.remove();
    }
  }
  
  collectStepData() {
    const currentStepElement = document.getElementById(`step${this.currentStep}`);
    if (!currentStepElement) return;
    
    const inputs = currentStepElement.querySelectorAll('input, select');
    inputs.forEach(input => {
      if (input.type === 'checkbox') {
        this.formData[input.name] = input.checked;
      } else if (input.type === 'number') {
        this.formData[input.name] = input.value ? parseFloat(input.value) : 0;
      } else {
        this.formData[input.name] = input.value;
      }
    });
  }

  // Collect inputs from the entire form, across all steps
  collectAllData() {
    const form = document.getElementById('calculatorForm');
    if (!form) return;
    const inputs = form.querySelectorAll('input, select');
    inputs.forEach(input => {
      if (input.type === 'checkbox') {
        this.formData[input.name] = input.checked;
      } else if (input.type === 'number') {
        const val = input.value.trim();
        this.formData[input.name] = val !== '' ? parseFloat(val) : 0;
      } else {
        this.formData[input.name] = input.value;
      }
    });
  }
  
  updateStepDisplay() {
    // Update step indicators
    for (let i = 1; i <= this.totalSteps; i++) {
      const stepElement = document.querySelector(`[data-step="${i}"]`);
      const stepContent = document.getElementById(`step${i}`);
      
      if (stepElement) {
        stepElement.classList.remove('active', 'completed');
        if (i === this.currentStep) {
          stepElement.classList.add('active');
        } else if (i < this.currentStep) {
          stepElement.classList.add('completed');
        }
      }
      
      if (stepContent) {
        stepContent.classList.toggle('d-none', i !== this.currentStep);
      }
    }
  }
  
  updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const calculateBtn = document.getElementById('calculateBtn');
    
    const isFirstStep = this.currentStep === 1;
    const isLastStep = this.currentStep === this.totalSteps;

    if (prevBtn) {
      prevBtn.classList.toggle('d-none', isFirstStep);
      prevBtn.style.display = isFirstStep ? 'none' : '';
    }

    if (nextBtn) {
      nextBtn.classList.toggle('d-none', isLastStep);
      nextBtn.style.display = isLastStep ? 'none' : '';
    }

    if (calculateBtn) {
      // Calculate button starts with d-none in HTML; remove it on last step
      calculateBtn.classList.toggle('d-none', !isLastStep);
      calculateBtn.style.display = isLastStep ? '' : 'none';
    }
  }
  
  async calculate() {
    try {
      // Collect all form data from every step to avoid missing values
      this.collectAllData();
      
      // Prepare inputs for calculation
      const inputs = {
        electricity: this.formData.electricity || 0,
        naturalGas: this.formData.naturalGas || 0,
        heatingOil: this.formData.heatingOil || 0,
        propane: this.formData.propane || 0,
        carMiles: this.formData.carMiles || 0,
        carType: this.formData.carType || 'gas',
        cleanEnergy: this.formData.cleanEnergy || false,
        transitMiles: this.formData.transitMiles || 0,
        flights: {
          short: this.formData.flightsShort || 0,
          medium: this.formData.flightsMedium || 0,
          long: this.formData.flightsLong || 0
        },
        diet: this.formData.diet || 'omnivore',
        recycling: {
          paper: this.formData.recyclePaper || false,
          plastic: this.formData.recyclePlastic || false,
          metal: this.formData.recycleMetal || false,
          glass: this.formData.recycleGlass || false
        }
      };
      
      // Calculate footprint
      this.calculation = calculateFootprint(inputs);
      
      // ✅ Render actual score value from calculation
      this.renderScore(this.calculation.total);
      
      // Display results (pre-render)
      this.displayResults();
      
      // Move to results step so DOM is visible
      this.currentStep = this.totalSteps;
      this.updateStepDisplay();
      this.updateNavigationButtons();
      
      // Ensure tips render after the step is visible
      this.displayTips();
      
    } catch (error) {
      console.error('Calculation error:', error);
      showToast('An error occurred during calculation. Please try again.', 'error');
    }
  }
  
  displayResults() {
    if (!this.calculation) return;
    
    // Update total in BOTH places from a single call
    this.renderScore(this.calculation.total);
    
    // Update ranges display
    this.updateRangesDisplay();
    // Conditionally render tips if available and container exists
    this.displayTips();
  }
  
  updateRangesDisplay() {
    if (!this.calculation) return;
    const annualTotal = Number(this.calculation.total || 0);


    // Define ranges
    const BUCKETS = [
      { min: 0,    max: 2000,  label: 'Excellent', color: 'success',  icon: 'bi-check-circle-fill' },
      { min: 2000, max: 4000,  label: 'Good',      color: 'info',     icon: 'bi-check-circle' },
      { min: 4000, max: 6000,  label: 'Average',   color: 'warning',  icon: 'bi-exclamation-triangle' },
      { min: 6000, max: 8000,  label: 'High',      color: 'danger',   icon: 'bi-exclamation-circle' },
      { min: 8000, max: Infinity, label: 'Very High', color: 'dark',  icon: 'bi-x-circle' },
    ];
    // Heatmap helpers (green → yellow → red)
    const CAP_MAX = 12000; // clamp for very high values
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const hexToRgb = (hex) => {
      const h = hex.replace('#', '');
      const full = h.length === 3 ? h.split('').map(ch => ch + ch).join('') : h;
      const num = parseInt(full, 16);
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    };
    const rgbToHex = (r, g, b) => {
      const toHex = (x) => x.toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    };
    const mixRgb = (a, b, t) => ({
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t)
    });
    const mixHex = (h1, h2, t) => {
      const m = mixRgb(hexToRgb(h1), hexToRgb(h2), clamp(t, 0, 1));
      return rgbToHex(m.r, m.g, m.b);
    };
    const heatColor = (t) => {
      const k = clamp(t, 0, 1);
      return k < 0.5
        ? mixHex('#22c55e', '#f59e0b', k * 2)  // green → yellow
        : mixHex('#f59e0b', '#ef4444', (k - 0.5) * 2); // yellow → red
    };
    const lightenHex = (hex, amount) => mixHex(hex, '#ffffff', clamp(amount, 0, 1));
    const toRgba = (hex, alpha) => {
      const c = hexToRgb(hex);
      return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
    };

    const idx = BUCKETS.findIndex(b => annualTotal >= b.min && annualTotal < b.max);
    const bucket = BUCKETS[Math.max(0, idx)];

    // Update score badge
    const scoreBadge = document.getElementById('scoreBadge');
    const rangeLabel = document.getElementById('rangeLabel');
    if (scoreBadge) {
      const icon = scoreBadge.querySelector('i');
      if (icon) {
        icon.className = `bi ${bucket.icon} text-${bucket.color} fs-2 me-3`;
      }
    }
    if (rangeLabel) {
      rangeLabel.textContent = bucket.label;
    }

    // Update range items
    const rangeItems = document.querySelectorAll('.range-item');
    rangeItems.forEach((item, i) => {
      const bucket = BUCKETS[i];
      if (!bucket) return;
      
      const state = i < idx ? 'completed' : i === idx ? 'active' : 'upcoming';
      const label = bucket.max === Infinity
        ? `${bucket.min.toLocaleString()}+ kg CO₂/year`
        : `${bucket.min.toLocaleString()} – ${bucket.max.toLocaleString()} kg CO₂/year`;
      
      // Update classes and styles
      item.className = `range-item ${state} mb-3 p-3 rounded-3 shadow-sm`;

      const itemRatio = (BUCKETS.length > 1) ? (i / (BUCKETS.length - 1)) : 0;
      const activeRatio = clamp(annualTotal / CAP_MAX, 0, 1);
      const baseColor = state === 'active' ? heatColor(activeRatio) : heatColor(itemRatio);

      if (state === 'completed') {
        const g1 = lightenHex(baseColor, 0.85);
        const g2 = lightenHex(baseColor, 0.70);
        item.style.cssText = `background: linear-gradient(135deg, ${g1} 0%, ${g2} 100%); border: 2px solid ${baseColor};`;
      } else if (state === 'active') {
        const g1 = lightenHex(baseColor, 0.80);
        const g2 = lightenHex(baseColor, 0.60);
        item.style.cssText = `background: linear-gradient(135deg, ${g1} 0%, ${g2} 100%); border: 2px solid ${baseColor}; box-shadow: 0 8px 25px ${toRgba(baseColor, 0.35)};`;
      } else {
        const g1 = lightenHex(baseColor, 0.95);
        const g2 = lightenHex(baseColor, 0.90);
        const border = lightenHex(baseColor, 0.75);
        item.style.cssText = `background: linear-gradient(135deg, ${g1} 0%, ${g2} 100%); border: 2px solid ${border};`;
      }
      
      // Update icon
      const indicator = item.querySelector('.me-3');
      if (indicator) {
        const bgColor = state === 'upcoming' ? lightenHex(baseColor, 0.35) : baseColor;
        indicator.style.cssText = `width: 40px; height: 40px; background: ${bgColor};`;
        indicator.innerHTML = `<i class="bi ${bucket.icon} text-white"></i>`;
      }
      
      // Update content
      const content = item.querySelector('.flex-grow-1');
      if (content) {
        const description = bucket.label === 'Excellent' ? 'Very low carbon footprint' :
                          bucket.label === 'Good' ? 'Below average footprint' :
                          bucket.label === 'Average' ? 'Typical footprint' :
                          bucket.label === 'High' ? 'Above average footprint' : 'Very high footprint';
        
        const badgeClass = state === 'completed' ? 'success' : state === 'active' ? 'info' : 'secondary';
        
        // Clear any existing content first
        content.innerHTML = '';
        
        // Create the content elements
        const title = document.createElement('div');
        title.className = 'fw-bold text-dark fs-5';
        title.textContent = bucket.label;
        
        const desc = document.createElement('div');
        desc.className = 'text-muted mb-1';
        desc.textContent = description;
        
        const badge = document.createElement('div');
        badge.className = `badge text-white px-3 py-2`;
        badge.style.backgroundColor = state === 'upcoming' ? lightenHex(baseColor, 0.35) : baseColor;
        badge.textContent = label;
        
        content.appendChild(title);
        content.appendChild(desc);
        content.appendChild(badge);
      }
    });
  }
  
  displayTips() {
    const tipsContainer = document.getElementById('tipsContainer');
    if (!tipsContainer) return;
    try {
      const tips = (this.calculation && Array.isArray(this.calculation.tips)) ? this.calculation.tips : [];
      console.debug('[Calculator] tips count:', tips.length, tips);
      if (!tips.length) {
        tipsContainer.classList.add('d-none');
        tipsContainer.style.display = 'none';
        tipsContainer.innerHTML = '';
        return;
      }
      
      const tipsHTML = tips.map((tip) => `
      <div class="col-md-6 mb-3">
        <div class="card h-100 border-${this.getPriorityColor(tip.priority)}">
          <div class="card-body">
            <div class="d-flex align-items-start">
              <div class="badge bg-${this.getPriorityColor(tip.priority)} me-3 mt-1">
                ${tip.priority.toUpperCase()}
              </div>
              <div class="flex-grow-1">
                <h6 class="card-title text-body-emphasis">${tip.title}</h6>
                <p class="card-text small text-body">${tip.description}</p>
                <small class="text-success fw-bold">${tip.impact}</small>
              </div>
            </div>
          </div>
        </div>
      </div>
      `).join('');
      
      tipsContainer.innerHTML = `
      <div class="col-12 mb-3">
        <h6 class="text-success">
          <i class="bi bi-lightbulb me-2"></i>Recommended Energy-Saving Tips
        </h6>
      </div>
      ${tipsHTML}
    `;
      tipsContainer.classList.remove('d-none');
      tipsContainer.style.display = '';

      // Ensure dynamically added cards become visible despite global card fade-in
      tipsContainer.querySelectorAll('.card').forEach(card => {
        card.classList.add('animate-in');
        card.style.opacity = '1';
        card.style.transform = 'none';
      });
    } catch (err) {
      console.error('[Calculator] displayTips error:', err);
      tipsContainer.classList.remove('d-none');
      tipsContainer.style.display = '';
      tipsContainer.innerHTML = `
        <div class="col-12">
          <div class="alert alert-warning">Could not render tips.</div>
        </div>`;
    }
  }
  
  getPriorityColor(priority) {
    const colors = {
      high: 'danger',
      medium: 'warning',
      low: 'success'
    };
    return colors[priority] || 'secondary';
  }
  
  async saveResults() {
    if (!this.calculation) {
      showToast('No results to save. Please complete the calculation first.', 'warning');
      return;
    }
    
    if (!isSignedIn()) {
      showModal(
        'Sign In Required',
        '<p>You need to sign in to save your calculation results and track your progress.</p><a href="auth.html" class="btn btn-primary">Sign In</a>',
        { footer: '' }
      );
      return;
    }
    
    try {
      // Collect all form data for saving
      this.collectAllData();
      
      const inputs = {
        electricity: this.formData.electricity || 0,
        naturalGas: this.formData.naturalGas || 0,
        heatingOil: this.formData.heatingOil || 0,
        propane: this.formData.propane || 0,
        carMiles: this.formData.carMiles || 0,
        carType: this.formData.carType || 'gas',
        cleanEnergy: this.formData.cleanEnergy || false,
        transitMiles: this.formData.transitMiles || 0,
        flights: {
          short: this.formData.flightsShort || 0,
          medium: this.formData.flightsMedium || 0,
          long: this.formData.flightsLong || 0
        },
        diet: this.formData.diet || 'omnivore',
        recycling: {
          paper: this.formData.recyclePaper || false,
          plastic: this.formData.recyclePlastic || false,
          metal: this.formData.recycleMetal || false,
          glass: this.formData.recycleGlass || false
        }
      };
      
      const entryId = saveCalculation(this.calculation, inputs);
      
      showToast('Results saved successfully! View your progress on the leaderboard.', 'success');
      
      // Update save button
      const saveBtn = document.getElementById('saveResults');
      if (saveBtn) {
        saveBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Saved';
        saveBtn.disabled = true;
      }
      
    } catch (error) {
      console.error('Save error:', error);
      showToast('Failed to save results. Please try again.', 'error');
    }
  }
  
  startOver() {
    // Reset form
    const form = document.getElementById('calculatorForm');
    if (form) {
      form.reset();
    }
    
    // Reset data
    this.formData = {};
    this.calculation = null;
    
    // Reset to first step
    this.currentStep = 1;
    this.updateStepDisplay();
    this.updateNavigationButtons();
    
    // Clear results
    this.renderScore(0);
    
    const rangesContainer = document.getElementById('carbonRanges');
    if (rangesContainer) {
      rangesContainer.innerHTML = '';
    }
    
    const tipsContainer = document.getElementById('tipsContainer');
    if (tipsContainer) {
      tipsContainer.innerHTML = '';
      tipsContainer.classList.add('d-none');
      tipsContainer.style.display = 'none';
    }
    
    // Reset save button
    const saveBtn = document.getElementById('saveResults');
    if (saveBtn) {
      saveBtn.innerHTML = '<i class="bi bi-save me-2"></i>Save Results';
      saveBtn.disabled = false;
    }
    
    showToast('Calculator reset. Start fresh!', 'info');
  }
}

// Initialize calculator when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new Calculator());
} else {
  new Calculator();
}
