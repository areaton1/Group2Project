// Authentication page functionality
import { signUp, signIn, isSignedIn } from './auth.js';
import { showToast, showModal } from './main.js';

class AuthPage {
  constructor() {
    this.init();
  }
  
  init() {
    this.setupEventListeners();
    this.initializePasswordToggles();
    
    // Redirect if already signed in
    if (isSignedIn()) {
      this.redirectToHome();
    }
  }
  
  setupEventListeners() {
    // Sign in form
    const signinForm = document.getElementById('signinForm');
    if (signinForm) {
      signinForm.addEventListener('submit', (e) => this.handleSignIn(e));
    }
    
    // Sign up form
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => this.handleSignUp(e));
    }
    
    // Demo account button
    const demoBtn = document.getElementById('useDemoAccount');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => this.useDemoAccount());
    }
    
    // Real-time validation
    this.setupRealTimeValidation();
  }
  
  setupRealTimeValidation() {
    // Sign in form validation
    const signinEmail = document.getElementById('signinEmail');
    const signinPassword = document.getElementById('signinPassword');
    
    if (signinEmail) {
      signinEmail.addEventListener('blur', () => this.validateEmail(signinEmail));
    }
    
    if (signinPassword) {
      signinPassword.addEventListener('blur', () => this.validatePassword(signinPassword));
    }
    
    // Sign up form validation
    const signupDisplayName = document.getElementById('signupDisplayName');
    const signupEmail = document.getElementById('signupEmail');
    const signupPassword = document.getElementById('signupPassword');
    const confirmPassword = document.getElementById('confirmPassword');
    
    if (signupDisplayName) {
      signupDisplayName.addEventListener('blur', () => this.validateDisplayName(signupDisplayName));
    }
    
    if (signupEmail) {
      signupEmail.addEventListener('blur', () => this.validateEmail(signupEmail));
    }
    
    if (signupPassword) {
      signupPassword.addEventListener('blur', () => this.validatePassword(signupPassword));
      signupPassword.addEventListener('input', () => this.clearFieldError(signupPassword));
    }
    
    if (confirmPassword) {
      confirmPassword.addEventListener('blur', () => this.validateConfirmPassword(confirmPassword, signupPassword));
      confirmPassword.addEventListener('input', () => this.clearFieldError(confirmPassword));
    }
    
    // Terms checkbox validation
    const agreeTerms = document.getElementById('agreeTerms');
    if (agreeTerms) {
      agreeTerms.addEventListener('change', () => this.clearFieldError(agreeTerms));
    }
  }
  
  initializePasswordToggles() {
    // Sign in password toggle
    const toggleSigninPassword = document.getElementById('toggleSigninPassword');
    const signinPassword = document.getElementById('signinPassword');
    
    if (toggleSigninPassword && signinPassword) {
      toggleSigninPassword.addEventListener('click', () => {
        this.togglePasswordVisibility(signinPassword, toggleSigninPassword);
      });
    }
    
    // Sign up password toggle
    const toggleSignupPassword = document.getElementById('toggleSignupPassword');
    const signupPassword = document.getElementById('signupPassword');
    
    if (toggleSignupPassword && signupPassword) {
      toggleSignupPassword.addEventListener('click', () => {
        this.togglePasswordVisibility(signupPassword, toggleSignupPassword);
      });
    }
  }
  
  togglePasswordVisibility(passwordInput, toggleButton) {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    
    const icon = toggleButton.querySelector('i');
    if (icon) {
      icon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
    }
  }
  
  async handleSignIn(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    const email = formData.get('email');
    const password = formData.get('password');
    
    // Validate form
    if (!this.validateSignInForm(email, password)) {
      return;
    }
    
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing In...';
    
    try {
      const result = await signIn(email, password);
      
      if (result.success) {
        showToast(result.message, 'success');
        setTimeout(() => {
          this.redirectToHome();
        }, 1000);
      } else {
        showToast(result.message, 'error');
        this.resetSubmitButton(submitBtn, originalText);
      }
    } catch (error) {
      console.error('Sign in error:', error);
      showToast('An error occurred during sign in. Please try again.', 'error');
      this.resetSubmitButton(submitBtn, originalText);
    }
  }
  
  async handleSignUp(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    const displayName = formData.get('displayName');
    const email = formData.get('email');
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');
    const agreeTermsCheckbox = document.getElementById('agreeTerms');
    const agreeTerms = agreeTermsCheckbox ? agreeTermsCheckbox.checked : false;
    
    // Validate form
    if (!this.validateSignUpForm(displayName, email, password, confirmPassword, agreeTerms)) {
      return;
    }
    
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating Account...';
    
    try {
      const result = await signUp(email, password, displayName);
      
      if (result.success) {
        showToast(result.message, 'success');
        setTimeout(() => {
          this.redirectToHome();
        }, 1000);
      } else {
        showToast(result.message, 'error');
        this.resetSubmitButton(submitBtn, originalText);
      }
    } catch (error) {
      console.error('Sign up error:', error);
      showToast('An error occurred during sign up. Please try again.', 'error');
      this.resetSubmitButton(submitBtn, originalText);
    }
  }
  
  validateSignInForm(email, password) {
    let isValid = true;
    
    if (!email || !this.isValidEmail(email)) {
      this.showFieldError('signinEmail', 'Please enter a valid email address');
      isValid = false;
    }
    
    if (!password || password.length < 1) {
      this.showFieldError('signinPassword', 'Please enter your password');
      isValid = false;
    }
    
    return isValid;
  }
  
  validateSignUpForm(displayName, email, password, confirmPassword, agreeTerms) {
    let isValid = true;
    
    if (!displayName || displayName.length < 2) {
      this.showFieldError('signupDisplayName', 'Display name must be at least 2 characters long');
      isValid = false;
    }
    
    if (!email || !this.isValidEmail(email)) {
      this.showFieldError('signupEmail', 'Please enter a valid email address');
      isValid = false;
    }
    
    if (!password || password.length < 8) {
      this.showFieldError('signupPassword', 'Password must be at least 8 characters long');
      isValid = false;
    } else if (!this.isStrongPassword(password)) {
      this.showFieldError('signupPassword', 'Password must contain uppercase, lowercase, and numbers');
      isValid = false;
    }
    
    if (!confirmPassword || password !== confirmPassword) {
      this.showFieldError('confirmPassword', 'Passwords do not match');
      isValid = false;
    }
    
    if (!agreeTerms) {
      this.showFieldError('agreeTerms', 'You must agree to the terms and conditions');
      isValid = false;
    }
    
    return isValid;
  }
  
  validateEmail(input) {
    const email = input.value.trim();
    if (!email) {
      this.showFieldError(input.id, 'Email is required');
      return false;
    }
    if (!this.isValidEmail(email)) {
      this.showFieldError(input.id, 'Please enter a valid email address');
      return false;
    }
    this.clearFieldError(input);
    return true;
  }
  
  validatePassword(input) {
    const password = input.value;
    if (!password) {
      this.showFieldError(input.id, 'Password is required');
      return false;
    }
    if (password.length < 8) {
      this.showFieldError(input.id, 'Password must be at least 8 characters long');
      return false;
    }
    if (!this.isStrongPassword(password)) {
      this.showFieldError(input.id, 'Password must contain uppercase, lowercase, and numbers');
      return false;
    }
    this.clearFieldError(input);
    return true;
  }
  
  validateDisplayName(input) {
    const name = input.value.trim();
    if (!name) {
      this.showFieldError(input.id, 'Display name is required');
      return false;
    }
    if (name.length < 2) {
      this.showFieldError(input.id, 'Display name must be at least 2 characters long');
      return false;
    }
    this.clearFieldError(input);
    return true;
  }
  
  validateConfirmPassword(confirmInput, passwordInput) {
    const confirmPassword = confirmInput.value;
    const password = passwordInput.value;
    
    if (!confirmPassword) {
      this.showFieldError(confirmInput.id, 'Please confirm your password');
      return false;
    }
    if (password !== confirmPassword) {
      this.showFieldError(confirmInput.id, 'Passwords do not match');
      return false;
    }
    this.clearFieldError(confirmInput);
    return true;
  }
  
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
  
  isStrongPassword(password) {
    return /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password);
  }
  
  showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    
    // Handle checkbox differently
    if (field.type === 'checkbox') {
      const formCheck = field.closest('.form-check');
      if (formCheck) {
        formCheck.classList.add('is-invalid');
        
        let feedback = formCheck.querySelector('.invalid-feedback');
        if (!feedback) {
          feedback = document.createElement('div');
          feedback.className = 'invalid-feedback';
          formCheck.appendChild(feedback);
        }
        feedback.textContent = message;
      }
    } else {
      field.classList.add('is-invalid');
      
      let feedback = field.parentNode.querySelector('.invalid-feedback');
      if (!feedback) {
        feedback = document.createElement('div');
        feedback.className = 'invalid-feedback';
        field.parentNode.appendChild(feedback);
      }
      feedback.textContent = message;
    }
  }
  
  clearFieldError(input) {
    if (typeof input === 'string') {
      input = document.getElementById(input);
    }
    if (!input) return;
    
    // Handle checkbox differently
    if (input.type === 'checkbox') {
      const formCheck = input.closest('.form-check');
      if (formCheck) {
        formCheck.classList.remove('is-invalid');
        const feedback = formCheck.querySelector('.invalid-feedback');
        if (feedback) {
          feedback.remove();
        }
      }
    } else {
      input.classList.remove('is-invalid');
      const feedback = input.parentNode.querySelector('.invalid-feedback');
      if (feedback) {
        feedback.remove();
      }
    }
  }
  
  resetSubmitButton(button, originalText) {
    button.disabled = false;
    button.innerHTML = originalText;
  }
  
  useDemoAccount() {
    showModal(
      'Demo Account',
      `
        <div class="text-center">
          <div class="display-4 text-success mb-3">
            <i class="bi bi-play-circle-fill"></i>
          </div>
          <h5>Try EcoQuest Demo</h5>
          <p class="text-muted mb-4">
            Experience EcoQuest with a demo account. You can explore all features 
            without creating a real account, but your progress won't be saved.
          </p>
          <div class="d-grid gap-2">
            <button class="btn btn-success" onclick="window.location.href='index.html?demo=true'">
              <i class="bi bi-play me-2"></i>Start Demo
            </button>
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              <i class="bi bi-x me-2"></i>Cancel
            </button>
          </div>
        </div>
      `,
      { footer: '' }
    );
  }
  
  redirectToHome() {
    window.location.href = 'index.html';
  }
}

// Initialize auth page when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new AuthPage());
} else {
  new AuthPage();
}
