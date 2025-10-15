// Carbon footprint calculation utilities
import { db, NAMESPACES } from './storage.js';

// Emission factors (kg CO2e per unit) - based on EPA and other sources
export const FACTORS = {
  // Energy
  electricity_kwh: 0.417,        // US average grid electricity
  natural_gas_therm: 5.3,        // Natural gas per therm
  heating_oil_gal: 10.2,         // Heating oil per gallon
  propane_gal: 5.7,              // Propane per gallon
  
  // Transportation
  car_mile_gas: 0.404,           // Gasoline car per mile
  car_mile_hybrid: 0.28,         // Hybrid car per mile
  car_mile_ev: 0.1,              // Electric vehicle per mile (grid average)
  car_mile_ev_clean: 0.05,       // EV with clean energy
  
  // Flights (per passenger)
  flight_short: 150,             // < 3 hours
  flight_medium: 300,            // 3-6 hours
  flight_long: 1100,             // > 6 hours
  
  // Public transit
  transit_mile: 0.17,            // Bus/train per mile
  
  // Diet adjustments (kg CO2e per month)
  diet: {
    omnivore: 0,                 // Baseline
    mediterranean: -20,          // 20% reduction
    vegetarian: -35,             // 35% reduction
    vegan: -50                   // 50% reduction
  },
  
  // Recycling bonuses (kg CO2e per month)
  recycling_bonus: {
    paper: -5,
    plastic: -3,
    metal: -4,
    glass: -2
  }
};

/**
 * Calculate carbon footprint from user inputs
 * @param {object} inputs - User input data
 * @returns {object} Calculation results with breakdown and tips
 */
export function calculateFootprint(inputs) {
  const breakdown = {
    electricity: 0,
    heating: 0,
    transportation: 0,
    flights: 0,
    transit: 0,
    diet: 0,
    waste: 0
  };
  
  let total = 0;
  
  // Electricity
  if (inputs.electricity && inputs.electricity > 0) {
    breakdown.electricity = inputs.electricity * FACTORS.electricity_kwh;
    total += breakdown.electricity;
  }
  
  // Heating
  if (inputs.naturalGas && inputs.naturalGas > 0) {
    const heating = inputs.naturalGas * FACTORS.natural_gas_therm;
    breakdown.heating += heating;
    total += heating;
  }
  
  if (inputs.heatingOil && inputs.heatingOil > 0) {
    const heating = inputs.heatingOil * FACTORS.heating_oil_gal;
    breakdown.heating += heating;
    total += heating;
  }
  
  if (inputs.propane && inputs.propane > 0) {
    const heating = inputs.propane * FACTORS.propane_gal;
    breakdown.heating += heating;
    total += heating;
  }
  
  // Transportation
  if (inputs.carMiles && inputs.carMiles > 0) {
    let carFactor = FACTORS.car_mile_gas; // Default to gas
    
    if (inputs.carType === 'hybrid') {
      carFactor = FACTORS.car_mile_hybrid;
    } else if (inputs.carType === 'ev') {
      carFactor = inputs.cleanEnergy ? FACTORS.car_mile_ev_clean : FACTORS.car_mile_ev;
    }
    
    breakdown.transportation = inputs.carMiles * carFactor;
    total += breakdown.transportation;
  }
  
  // Flights
  if (inputs.flights) {
    if (inputs.flights.short) {
      breakdown.flights += inputs.flights.short * FACTORS.flight_short;
    }
    if (inputs.flights.medium) {
      breakdown.flights += inputs.flights.medium * FACTORS.flight_medium;
    }
    if (inputs.flights.long) {
      breakdown.flights += inputs.flights.long * FACTORS.flight_long;
    }
    total += breakdown.flights;
  }
  
  // Public transit
  if (inputs.transitMiles && inputs.transitMiles > 0) {
    breakdown.transit = inputs.transitMiles * FACTORS.transit_mile;
    total += breakdown.transit;
  }
  
  // Diet adjustments
  if (inputs.diet && inputs.diet !== 'omnivore') {
    breakdown.diet = FACTORS.diet[inputs.diet] || 0;
    total += breakdown.diet;
  }
  
  // Recycling bonuses
  if (inputs.recycling) {
    let wasteBonus = 0;
    if (inputs.recycling.paper) wasteBonus += FACTORS.recycling_bonus.paper;
    if (inputs.recycling.plastic) wasteBonus += FACTORS.recycling_bonus.plastic;
    if (inputs.recycling.metal) wasteBonus += FACTORS.recycling_bonus.metal;
    if (inputs.recycling.glass) wasteBonus += FACTORS.recycling_bonus.glass;
    
    breakdown.waste = wasteBonus;
    total += breakdown.waste; // This will be negative (reduction)
  }
  
  // If this looks like a monthly total (< 900kg), annualize it
  const monthlyTotal = total;
  const annualTotalRaw = monthlyTotal < 900 ? monthlyTotal * 12 : monthlyTotal;

  // Round to 2 decimals (do rounding AFTER annualizing)
  const totalAnnual = Math.round(annualTotalRaw * 100) / 100;

  Object.keys(breakdown).forEach(key => {
    breakdown[key] = Math.round(breakdown[key] * 100) / 100;
  });

  return {
    total: totalAnnual,          // <- single source of truth, always ANNUAL
    totals: {
      monthly: Math.round(monthlyTotal * 100) / 100,
      annual: totalAnnual
    },
    breakdown,
    tips: generateTips(breakdown, inputs)
  };
}

/**
 * Generate personalized tips based on footprint breakdown
 * @param {object} breakdown - Footprint breakdown by category
 * @param {object} inputs - Original user inputs
 * @returns {Array} Array of tip objects
 */
function generateTips(breakdown, inputs) {
  const tips = [];
  
  // Electricity tips
  if (breakdown.electricity > 200) {
    tips.push({
      category: 'electricity',
      title: 'Switch to LED Bulbs',
      description: 'Replace incandescent bulbs with LEDs to reduce electricity use by up to 80%.',
      impact: 'Save ~50 kg CO₂/month',
      priority: 'high'
    });
  }
  
  if (breakdown.electricity > 300) {
    tips.push({
      category: 'electricity',
      title: 'Use Smart Power Strips',
      description: 'Eliminate phantom loads by automatically turning off electronics when not in use.',
      impact: 'Save ~30 kg CO₂/month',
      priority: 'medium'
    });
  }
  
  // Heating tips
  if (breakdown.heating > 150) {
    tips.push({
      category: 'heating',
      title: 'Lower Your Thermostat',
      description: 'Reduce heating by 2°F (1°C) to save energy and money.',
      impact: 'Save ~40 kg CO₂/month',
      priority: 'high'
    });
  }
  
  if (breakdown.heating > 200) {
    tips.push({
      category: 'heating',
      title: 'Improve Home Insulation',
      description: 'Add weatherstripping and insulation to reduce heating needs.',
      impact: 'Save ~60 kg CO₂/month',
      priority: 'medium'
    });
  }
  
  // Transportation tips
  if (breakdown.transportation > 100) {
    tips.push({
      category: 'transportation',
      title: 'Combine Errands',
      description: 'Plan trips to reduce driving and save fuel.',
      impact: 'Save ~20 kg CO₂/month',
      priority: 'medium'
    });
  }
  
  if (inputs.carType === 'gas' && breakdown.transportation > 150) {
    tips.push({
      category: 'transportation',
      title: 'Consider a Hybrid or EV',
      description: 'Electric and hybrid vehicles significantly reduce transportation emissions.',
      impact: 'Save ~100+ kg CO₂/month',
      priority: 'high'
    });
  }
  
  // Flight tips
  if (breakdown.flights > 200) {
    tips.push({
      category: 'flights',
      title: 'Offset Flight Emissions',
      description: 'Consider carbon offsets or video conferencing for business meetings.',
      impact: 'Neutralize flight emissions',
      priority: 'medium'
    });
  }
  
  // Diet tips
  if (inputs.diet === 'omnivore') {
    tips.push({
      category: 'diet',
      title: 'Reduce Meat Consumption',
      description: 'Try Meatless Mondays or switch to plant-based proteins.',
      impact: 'Save ~20 kg CO₂/month',
      priority: 'medium'
    });
  }
  
  // General tips
  tips.push({
    category: 'general',
    title: 'Unplug Unused Electronics',
    description: 'Many devices consume power even when turned off.',
    impact: 'Save ~15 kg CO₂/month',
    priority: 'low'
  });
  
  // Sort by priority and return top 5
  const priorityOrder = { high: 3, medium: 2, low: 1 };
  return tips
    .sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority])
    .slice(0, 5);
}

/**
 * Save calculation entry to storage
 * @param {object} calculation - Calculation results
 * @param {object} inputs - User inputs
 * @returns {string} Entry ID
 */
export function saveCalculation(calculation, inputs) {
  const entryId = 'entry_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('User must be signed in to save calculations');
  }
  
  const entry = {
    id: entryId,
    userId: currentUser.id,
    period: new Date().toISOString().substr(0, 7), // YYYY-MM
    inputs,
    calculation,
    createdAt: db.now()
  };
  
  const entries = db.get(NAMESPACES.ENTRIES, []);
  entries.push(entry);
  db.set(NAMESPACES.ENTRIES, entries);
  
  // Update user stats
  updateUserStats({
    entriesCount: currentUser.stats.entriesCount + 1,
    totalCO2Saved: Math.max(0, currentUser.stats.totalCO2Saved + Math.abs(calculation.total))
  });
  
  return entryId;
}

/**
 * Get user's calculation history
 * @param {string} userId - User ID (optional, defaults to current user)
 * @returns {Array} Array of calculation entries
 */
export function getCalculationHistory(userId = null) {
  const currentUser = getCurrentUser();
  const targetUserId = userId || (currentUser ? currentUser.id : null);
  
  if (!targetUserId) {
    return [];
  }
  
  const entries = db.get(NAMESPACES.ENTRIES, []);
  return entries
    .filter(entry => entry.userId === targetUserId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/**
 * Get average footprint for user
 * @param {string} userId - User ID (optional, defaults to current user)
 * @param {number} months - Number of months to average (default: 3)
 * @returns {number} Average CO2e in kg
 */
export function getAverageFootprint(userId = null, months = 3) {
  const history = getCalculationHistory(userId);
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - months);
  
  const recentEntries = history.filter(entry => 
    new Date(entry.createdAt) >= cutoffDate
  );
  
  if (recentEntries.length === 0) {
    return 0;
  }
  
  const total = recentEntries.reduce((sum, entry) => sum + entry.calculation.total, 0);
  return Math.round((total / recentEntries.length) * 100) / 100;
}

// Helper function to get current user (imported from auth.js)
function getCurrentUser() {
  const session = db.get(NAMESPACES.SESSION);
  if (!session) return null;
  
  const users = db.get(NAMESPACES.USERS, []);
  return users.find(u => u.id === session.userId) || null;
}

// Helper function to update user stats (imported from auth.js)
function updateUserStats(stats) {
  const user = getCurrentUser();
  if (!user) return false;
  
  const users = db.get(NAMESPACES.USERS, []);
  const userIndex = users.findIndex(u => u.id === user.id);
  
  if (userIndex === -1) return false;
  
  users[userIndex].stats = { ...users[userIndex].stats, ...stats };
  db.set(NAMESPACES.USERS, users);
  
  return true;
}
