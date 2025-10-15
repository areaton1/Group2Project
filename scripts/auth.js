// Authentication utilities for client-side user management
import { db, NAMESPACES } from './storage.js';

/**
 * Hash a password using Web Crypto API
 * @param {string} password - Plain text password
 * @returns {Promise<string>} Hex-encoded hash
 */
export async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a unique user ID
 * @returns {string} Unique user ID
 */
function generateUserId() {
  return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} Validation result with isValid and message
 */
function validatePassword(password) {
  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/(?=.*\d)/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number' };
  }
  
  return { isValid: true, message: 'Password is valid' };
}

/**
 * Sign up a new user
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {string} displayName - User display name
 * @returns {Promise<object>} Result with success status and message
 */
export async function signUp(email, password, displayName) {
  try {
    // Validate inputs
    if (!isValidEmail(email)) {
      return { success: false, message: 'Please enter a valid email address' };
    }
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return { success: false, message: passwordValidation.message };
    }
    
    if (!displayName || displayName.trim().length < 2) {
      return { success: false, message: 'Display name must be at least 2 characters long' };
    }
    
    // Check if user already exists
    const users = db.get(NAMESPACES.USERS, []);
    const existingUser = users.find(user => user.email === email.toLowerCase());
    
    if (existingUser) {
      return { success: false, message: 'An account with this email already exists' };
    }
    
    // Create new user
    const userId = generateUserId();
    const passHash = await hashPassword(password);
    
    const newUser = {
      id: userId,
      email: email.toLowerCase(),
      displayName: displayName.trim(),
      passHash,
      createdAt: db.now(),
      settings: {
        unitSystem: 'US',
        privacy: false,
        notifications: true
      },
      stats: {
        totalCO2Saved: 0,
        streakDays: 0,
        lastActive: db.now(),
        entriesCount: 0,
        gamesPlayed: 0,
        badges: []
      }
    };
    
    // Save user
    users.push(newUser);
    db.set(NAMESPACES.USERS, users);
    
    // Set session
    const session = {
      userId: newUser.id,
      loginAt: db.now(),
      lastActivity: db.now()
    };
    db.set(NAMESPACES.SESSION, session);
    
    return { 
      success: true, 
      message: 'Account created successfully!',
      user: {
        id: newUser.id,
        email: newUser.email,
        displayName: newUser.displayName
      }
    };
    
  } catch (error) {
    console.error('Sign up error:', error);
    return { success: false, message: 'An error occurred during sign up. Please try again.' };
  }
}

/**
 * Sign in an existing user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<object>} Result with success status and message
 */
export async function signIn(email, password) {
  try {
    // Validate inputs
    if (!isValidEmail(email)) {
      return { success: false, message: 'Please enter a valid email address' };
    }
    
    if (!password || password.length < 1) {
      return { success: false, message: 'Please enter your password' };
    }
    
    // Find user
    const users = db.get(NAMESPACES.USERS, []);
    const user = users.find(u => u.email === email.toLowerCase());
    
    if (!user) {
      return { success: false, message: 'Invalid email or password' };
    }
    
    // Verify password
    const passHash = await hashPassword(password);
    if (user.passHash !== passHash) {
      return { success: false, message: 'Invalid email or password' };
    }
    
    // Update last active
    user.stats.lastActive = db.now();
    const userIndex = users.findIndex(u => u.id === user.id);
    users[userIndex] = user;
    db.set(NAMESPACES.USERS, users);
    
    // Set session
    const session = {
      userId: user.id,
      loginAt: db.now(),
      lastActivity: db.now()
    };
    db.set(NAMESPACES.SESSION, session);
    
    return { 
      success: true, 
      message: 'Welcome back!',
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName
      }
    };
    
  } catch (error) {
    console.error('Sign in error:', error);
    return { success: false, message: 'An error occurred during sign in. Please try again.' };
  }
}

/**
 * Sign out current user
 */
export function signOut() {
  db.remove(NAMESPACES.SESSION);
}

/**
 * Get current user from session
 * @returns {object|null} Current user or null if not signed in
 */
export function getCurrentUser() {
  const session = db.get(NAMESPACES.SESSION);
  if (!session) {
    return null;
  }
  
  const users = db.get(NAMESPACES.USERS, []);
  const user = users.find(u => u.id === session.userId);
  
  if (!user) {
    // Session exists but user not found - clear session
    signOut();
    return null;
  }
  
  return user;
}

/**
 * Check if user is signed in
 * @returns {boolean} True if user is signed in
 */
export function isSignedIn() {
  return getCurrentUser() !== null;
}

/**
 * Update user settings
 * @param {object} settings - Settings to update
 * @returns {boolean} True if successful
 */
export function updateUserSettings(settings) {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }
  
  const users = db.get(NAMESPACES.USERS, []);
  const userIndex = users.findIndex(u => u.id === user.id);
  
  if (userIndex === -1) {
    return false;
  }
  
  // Merge settings
  users[userIndex].settings = { ...users[userIndex].settings, ...settings };
  db.set(NAMESPACES.USERS, users);
  
  return true;
}

/**
 * Update user stats
 * @param {object} stats - Stats to update
 * @returns {boolean} True if successful
 */
export function updateUserStats(stats) {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }
  
  const users = db.get(NAMESPACES.USERS, []);
  const userIndex = users.findIndex(u => u.id === user.id);
  
  if (userIndex === -1) {
    return false;
  }
  
  // Merge stats
  users[userIndex].stats = { ...users[userIndex].stats, ...stats };
  db.set(NAMESPACES.USERS, users);
  
  return true;
}

/**
 * Add badge to user
 * @param {string} badgeId - Badge identifier
 * @param {string} badgeName - Badge display name
 * @returns {boolean} True if successful
 */
export function addUserBadge(badgeId, badgeName) {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }
  
  const users = db.get(NAMESPACES.USERS, []);
  const userIndex = users.findIndex(u => u.id === user.id);
  
  if (userIndex === -1) {
    return false;
  }
  
  // Check if badge already exists
  const existingBadge = users[userIndex].stats.badges.find(b => b.id === badgeId);
  if (existingBadge) {
    return true; // Badge already exists
  }
  
  // Add badge
  users[userIndex].stats.badges.push({
    id: badgeId,
    name: badgeName,
    earnedAt: db.now()
  });
  
  db.set(NAMESPACES.USERS, users);
  return true;
}

/**
 * Update session activity
 */
export function updateSessionActivity() {
  const session = db.get(NAMESPACES.SESSION);
  if (session) {
    session.lastActivity = db.now();
    db.set(NAMESPACES.SESSION, session);
  }
}
