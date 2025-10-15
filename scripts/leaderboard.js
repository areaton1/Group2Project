// Leaderboard functionality for EcoQuest
import { db, NAMESPACES } from './storage.js';
import { getCurrentUser, isSignedIn } from './auth.js';
import { getAverageFootprint } from './carbon.js';
import { renderBars, renderLine, renderSparkline } from './charts.js';
import { formatCO2, formatNumber } from './main.js';
import { API_CONFIG, isApiEnabled, getApiUrl } from './api-config.js';

class Leaderboard {
  constructor() {
    this.currentFilter = '30d'; // 7d, 30d, all
    this.currentUser = getCurrentUser();
    this.rankings = [];
    this.insights = {};
    
    this.init();
  }
  
  init() {
    this.setupEventListeners();
    this.loadRankings();
    this.generateInsights();
    this.renderLeaderboard();
    this.renderInsights();
    this.loadExternalData();
  }
  
  setupEventListeners() {
    // Filter buttons
    const filterButtons = document.querySelectorAll('[data-filter]');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const filter = e.target.dataset.filter;
        this.setFilter(filter);
      });
    });
    
    // Refresh button
    const refreshBtn = document.getElementById('refreshLeaderboard');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.loadRankings();
        this.generateInsights();
        this.renderLeaderboard();
        this.renderInsights();
      });
    }
  }
  
  setFilter(filter) {
    this.currentFilter = filter;
    
    // Update active button
    document.querySelectorAll('[data-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    
    // Reload data
    this.loadRankings();
    this.generateInsights();
    this.renderLeaderboard();
    this.renderInsights();
  }
  
  loadRankings() {
    console.log('Loading rankings...');
    const users = db.get(NAMESPACES.USERS, []);
    const entries = db.get(NAMESPACES.ENTRIES, []);
    
    console.log('Found users:', users.length, 'Found entries:', entries.length);
    
    // If no data exists, create demo data
    if (users.length === 0 || entries.length === 0) {
      console.log('No data found, creating demo data...');
      this.createDemoData();
      return this.loadRankings(); // Recursive call after creating demo data
    }
    
    // Filter entries based on current filter
    const cutoffDate = this.getCutoffDate();
    const filteredEntries = entries.filter(entry => {
      if (this.currentFilter === 'all') return true;
      return new Date(entry.createdAt) >= cutoffDate;
    });
    
    console.log('Filtered entries:', filteredEntries.length);
    
    // Group entries by user
    const userEntries = {};
    filteredEntries.forEach(entry => {
      if (!userEntries[entry.userId]) {
        userEntries[entry.userId] = [];
      }
      userEntries[entry.userId].push(entry);
    });
    
    // Calculate rankings
    this.rankings = users
      .filter(user => userEntries[user.id] && userEntries[user.id].length > 0)
      .map(user => {
        const userEntryList = userEntries[user.id];
        const avgCO2 = this.calculateAverageCO2(userEntryList);
        const totalEntries = userEntryList.length;
        const lastEntry = userEntryList[userEntryList.length - 1];
        const firstEntry = userEntryList[0];
        
        // Calculate improvement
        const improvement = this.calculateImprovement(userEntryList);
        
        // Calculate streak
        const streak = this.calculateStreak(userEntryList);
        
        return {
          user,
          avgCO2,
          totalEntries,
          lastEntry,
          firstEntry,
          improvement,
          streak,
          entries: userEntryList
        };
      })
      .sort((a, b) => a.avgCO2 - b.avgCO2); // Lower CO2 is better
    
    // Add ranks
    this.rankings.forEach((ranking, index) => {
      ranking.rank = index + 1;
    });
    
    // If we have few users, add demo data
    if (this.rankings.length < 3) {
      this.addDemoData();
    }
  }
  
  getCutoffDate() {
    const now = new Date();
    switch (this.currentFilter) {
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      default:
        return new Date(0);
    }
  }
  
  calculateAverageCO2(entries) {
    if (entries.length === 0) return 0;
    const total = entries.reduce((sum, entry) => sum + entry.calculation.total, 0);
    return Math.round((total / entries.length) * 100) / 100;
  }
  
  calculateImprovement(entries) {
    if (entries.length < 2) return 0;
    
    const sortedEntries = entries.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const firstHalf = sortedEntries.slice(0, Math.ceil(sortedEntries.length / 2));
    const secondHalf = sortedEntries.slice(Math.ceil(sortedEntries.length / 2));
    
    const firstAvg = this.calculateAverageCO2(firstHalf);
    const secondAvg = this.calculateAverageCO2(secondHalf);
    
    if (firstAvg === 0) return 0;
    return Math.round(((firstAvg - secondAvg) / firstAvg) * 100);
  }
  
  calculateStreak(entries) {
    if (entries.length === 0) return 0;
    
    const sortedEntries = entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < sortedEntries.length; i++) {
      const entryDate = new Date(sortedEntries[i].createdAt);
      entryDate.setHours(0, 0, 0, 0);
      
      const daysDiff = Math.floor((today - entryDate) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === streak) {
        streak++;
      } else {
        break;
      }
    }
    
    return streak;
  }
  
  addDemoData() {
    const demoUsers = [
      { id: 'demo1', displayName: 'EcoWarrior', email: 'demo1@example.com' },
      { id: 'demo2', displayName: 'GreenGuru', email: 'demo2@example.com' },
      { id: 'demo3', displayName: 'ClimateChamp', email: 'demo3@example.com' },
      { id: 'demo4', displayName: 'EnergySaver', email: 'demo4@example.com' },
      { id: 'demo5', displayName: 'CarbonCrusher', email: 'demo5@example.com' }
    ];
    
    const demoRankings = demoUsers.map((user, index) => ({
      user,
      avgCO2: 150 + Math.random() * 200, // 150-350 kg CO2
      totalEntries: Math.floor(Math.random() * 10) + 1,
      improvement: Math.floor(Math.random() * 40) - 10, // -10% to +30%
      streak: Math.floor(Math.random() * 15),
      rank: this.rankings.length + index + 1,
      isDemo: true
    }));
    
    this.rankings.push(...demoRankings);
    this.rankings.sort((a, b) => a.avgCO2 - b.avgCO2);
    
    // Update ranks
    this.rankings.forEach((ranking, index) => {
      ranking.rank = index + 1;
    });
  }
  
  generateInsights() {
    console.log('Generating insights...');
    if (this.rankings.length === 0) {
      console.log('No rankings available for insights');
      this.insights = {
        totalUsers: 0,
        avgCO2: 0,
        totalCO2Saved: 0,
        topCategory: 'N/A',
        distribution: [],
        trends: []
      };
      return;
    }
    console.log('Generating insights for', this.rankings.length, 'rankings');
    
    // Basic stats
    this.insights.totalUsers = this.rankings.length;
    this.insights.avgCO2 = Math.round(
      this.rankings.reduce((sum, r) => sum + r.avgCO2, 0) / this.rankings.length
    );
    
    // Calculate total CO2 saved (assuming baseline of 500 kg/month)
    const baseline = 500;
    this.insights.totalCO2Saved = Math.round(
      this.rankings.reduce((sum, r) => sum + Math.max(0, baseline - r.avgCO2), 0)
    );
    
    // Category analysis (simplified)
    this.insights.topCategory = 'Electricity';
    
    // Distribution data for chart
    const ranges = [
      { min: 0, max: 100, label: '0-100 kg' },
      { min: 100, max: 200, label: '100-200 kg' },
      { min: 200, max: 300, label: '200-300 kg' },
      { min: 300, max: 400, label: '300-400 kg' },
      { min: 400, max: 500, label: '400+ kg' }
    ];
    
    this.insights.distribution = ranges.map(range => ({
      label: range.label,
      value: this.rankings.filter(r => r.avgCO2 >= range.min && r.avgCO2 < range.max).length,
      color: this.getRangeColor(range.min)
    }));
    
    // Trends data (simplified)
    this.insights.trends = this.rankings.slice(0, 10).map((ranking, index) => ({
      x: index + 1,
      y: ranking.avgCO2
    }));
  }
  
  getRangeColor(min) {
    const colors = ['#28a745', '#20c997', '#17a2b8', '#ffc107', '#dc3545'];
    const index = Math.min(Math.floor(min / 100), colors.length - 1);
    return colors[index];
  }
  
  renderLeaderboard() {
    console.log('Rendering leaderboard...');
    const container = document.getElementById('leaderboardTable');
    if (!container) {
      console.error('Leaderboard table container not found');
      return;
    }
    console.log('Found leaderboard table, rankings count:', this.rankings.length);
    
    if (this.rankings.length === 0) {
      container.innerHTML = `
        <div class="text-center py-5">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-trophy"></i>
            </div>
            <h5>No rankings yet</h5>
            <p class="text-muted">Complete your first carbon footprint calculation to appear on the leaderboard!</p>
            <a href="calculator.html" class="btn btn-primary">Calculate Now</a>
          </div>
        </div>
      `;
      return;
    }
    
    const tableHTML = `
      <div class="table-responsive">
        <table class="table table-hover leaderboard-table">
          <thead>
            <tr>
              <th width="60">Rank</th>
              <th>User</th>
              <th>Avg CO₂</th>
              <th>Improvement</th>
              <th>Streak</th>
              <th>Entries</th>
            </tr>
          </thead>
          <tbody>
            ${this.rankings.map(ranking => this.renderRankingRow(ranking)).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    container.innerHTML = tableHTML;
  }
  
  renderRankingRow(ranking) {
    const isCurrentUser = this.currentUser && ranking.user.id === this.currentUser.id;
    const rowClass = isCurrentUser ? 'table-success' : '';
    const rankClass = this.getRankClass(ranking.rank);
    
    return `
      <tr class="leaderboard-row ${rowClass}">
        <td>
          <div class="rank-badge ${rankClass}">
            ${ranking.rank}
          </div>
        </td>
        <td>
          <div class="d-flex align-items-center">
            <div class="user-avatar" style="background: ${this.getUserAvatarColor(ranking.user.id)}">
              ${ranking.user.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div class="fw-bold">${ranking.user.displayName}</div>
              ${ranking.isDemo ? '<small class="text-muted">Demo User</small>' : ''}
            </div>
          </div>
        </td>
        <td>
          <span class="co2-value ${this.getCO2Class(ranking.avgCO2)}">${formatCO2(ranking.avgCO2)}</span>
        </td>
        <td>
          <span class="improvement-value ${ranking.improvement > 0 ? 'improvement-positive' : 'improvement-negative'}">
            ${ranking.improvement > 0 ? '+' : ''}${ranking.improvement}%
          </span>
        </td>
        <td>
          <span class="streak-badge" style="background: ${this.getStreakColor(ranking.streak)}; color: white;">
            ${ranking.streak} days
          </span>
        </td>
        <td>
          <span class="text-muted">${ranking.totalEntries}</span>
        </td>
      </tr>
    `;
  }
  
  getRankClass(rank) {
    if (rank === 1) return 'rank-1';
    if (rank === 2) return 'rank-2';
    if (rank === 3) return 'rank-3';
    return 'rank-other';
  }
  
  getUserAvatarColor(userId) {
    const colors = [
      'linear-gradient(135deg, #28a745, #20c997)',
      'linear-gradient(135deg, #17a2b8, #20c997)',
      'linear-gradient(135deg, #6f42c1, #e83e8c)',
      'linear-gradient(135deg, #fd7e14, #ffc107)',
      'linear-gradient(135deg, #dc3545, #fd7e14)',
      'linear-gradient(135deg, #6c757d, #495057)',
      'linear-gradient(135deg, #20c997, #28a745)',
      'linear-gradient(135deg, #ffc107, #fd7e14)'
    ];
    
    // Use userId to consistently assign colors
    const hash = userId.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  }
  
  getCO2Class(co2Value) {
    if (co2Value <= 150) return 'co2-excellent';
    if (co2Value <= 250) return 'co2-good';
    if (co2Value <= 400) return 'co2-moderate';
    return 'co2-poor';
  }
  
  getStreakColor(streak) {
    if (streak >= 30) return 'linear-gradient(135deg, #28a745, #20c997)';
    if (streak >= 14) return 'linear-gradient(135deg, #17a2b8, #20c997)';
    if (streak >= 7) return 'linear-gradient(135deg, #ffc107, #fd7e14)';
    if (streak >= 3) return 'linear-gradient(135deg, #fd7e14, #dc3545)';
    return 'linear-gradient(135deg, #6c757d, #495057)';
  }
  
  renderInsights() {
    console.log('Rendering insights...');
    this.renderDistributionChart();
    this.renderTrendsChart();
    this.renderStatsCards();
  }
  
  renderDistributionChart() {
    console.log('Rendering distribution chart...');
    const container = document.getElementById('distributionChart');
    if (!container) {
      console.error('Distribution chart container not found');
      return;
    }
    if (this.insights.distribution.length === 0) {
      console.log('No distribution data available');
      return;
    }
    console.log('Distribution data:', this.insights.distribution);
    
    renderBars(container, this.insights.distribution, {
      width: 400,
      height: 250,
      margin: { top: 20, right: 20, bottom: 60, left: 40 }
    });
  }
  
  renderTrendsChart() {
    console.log('Rendering trends chart...');
    const container = document.getElementById('trendsChart');
    if (!container) {
      console.error('Trends chart container not found');
      return;
    }
    if (this.insights.trends.length === 0) {
      console.log('No trends data available');
      return;
    }
    console.log('Trends data:', this.insights.trends);
    
    renderLine(container, this.insights.trends, {
      width: 400,
      height: 200,
      margin: { top: 20, right: 20, bottom: 40, left: 40 }
    });
  }
  
  renderStatsCards() {
    const totalUsersEl = document.getElementById('totalUsers');
    const avgCO2El = document.getElementById('avgCO2');
    const totalSavedEl = document.getElementById('totalCO2Saved');
    const topCategoryEl = document.getElementById('topCategory');
    
    if (totalUsersEl) totalUsersEl.textContent = formatNumber(this.insights.totalUsers);
    if (avgCO2El) avgCO2El.textContent = formatCO2(this.insights.avgCO2);
    if (totalSavedEl) totalSavedEl.textContent = formatCO2(this.insights.totalCO2Saved);
    if (topCategoryEl) topCategoryEl.textContent = this.insights.topCategory;
  }
  
  /**
   * Create demo data for testing
   */
  createDemoData() {
    console.log('Creating demo data...');
    
    // Create demo users
    const demoUsers = [
      {
        id: 'demo_user_1',
        email: 'alex@example.com',
        displayName: 'Alex Green',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_2',
        email: 'sarah@example.com',
        displayName: 'Sarah Eco',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_3',
        email: 'mike@example.com',
        displayName: 'Mike Solar',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_4',
        email: 'lisa@example.com',
        displayName: 'Lisa Wind',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_5',
        email: 'tom@example.com',
        displayName: 'Tom Clean',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      }
    ];
    
    // Create demo entries
    const demoEntries = [];
    const now = new Date();
    
    demoUsers.forEach((user, userIndex) => {
      // Create 3-5 entries per user over the last 30 days
      const entryCount = 3 + Math.floor(Math.random() * 3);
      
      for (let i = 0; i < entryCount; i++) {
        const daysAgo = Math.floor(Math.random() * 30);
        const entryDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
        
        // Vary CO2 values based on user (some users are better than others)
        const baseCO2 = 200 + (userIndex * 50) + Math.random() * 100;
        
        demoEntries.push({
          id: `demo_entry_${user.id}_${i}`,
          userId: user.id,
          period: entryDate.toISOString().substring(0, 7), // YYYY-MM
          totals: {
            electricity: Math.random() * 500,
            gas: Math.random() * 200,
            fuel: Math.random() * 100,
            flights: Math.random() * 50,
            transit: Math.random() * 300,
            diet: Math.random() * 100,
            waste: Math.random() * 50
          },
          co2eKg: baseCO2,
          createdAt: entryDate.toISOString()
        });
      }
    });
    
    // Save demo data
    db.set(NAMESPACES.USERS, demoUsers);
    db.set(NAMESPACES.ENTRIES, demoEntries);
    
    console.log('Demo data created:', demoUsers.length, 'users,', demoEntries.length, 'entries');
  }
  
  /**
   * Load external data from APIs for enhanced insights
   */
  async loadExternalData() {
    console.log('Loading external data...');
    
    // Load UK Carbon Intensity data for context
    this.loadGBCarbonContext();
    
    // Load air quality data if geolocation is available
    this.loadAirQualityData();
    
    // Load latest energy headline
    this.loadGreenHeadline();
  }
  
  /**
   * Load UK Carbon Intensity data for generation mix context
   */
  async loadGBCarbonContext() {
    try {
      if (!isApiEnabled('CARBON_INTENSITY')) {
        console.log('Carbon Intensity API not enabled');
        return;
      }
      
      console.log('Loading UK Carbon Intensity data...');
      const [intensityRes, mixRes] = await Promise.all([
        fetch(`${API_CONFIG.CARBON_INTENSITY.baseUrl}/intensity`),
        fetch(`${API_CONFIG.CARBON_INTENSITY.baseUrl}/generation`)
      ]);
      
      if (!intensityRes.ok || !mixRes.ok) {
        throw new Error('Failed to fetch carbon intensity data');
      }
      
      const intensity = (await intensityRes.json()).data?.[0]?.intensity;
      const gen = (await mixRes.json()).data?.generationmix || [];
      
      // Find top category by % share
      const top = gen.reduce((a, b) => b.perc > (a?.perc || 0) ? b : a, null);
      
      // Update top category display
      const topCategoryEl = document.getElementById('topCategory');
      if (topCategoryEl && top) {
        const originalText = topCategoryEl.textContent;
        topCategoryEl.innerHTML = `${top.fuel} (${Math.round(top.perc)}%) <small class="text-muted">- UK Grid</small>`;
        console.log('Updated top category with UK grid data:', top.fuel);
      }
      
      // Add current grid intensity to avg CO2 display
      const avgCO2El = document.getElementById('avgCO2');
      if (avgCO2El && intensity?.actual) {
        const originalValue = avgCO2El.textContent;
        avgCO2El.innerHTML = `${originalValue} <small class="text-muted">(UK: ${intensity.actual} gCO₂/kWh)</small>`;
        console.log('Updated avg CO2 with UK grid intensity:', intensity.actual);
      }
      
      // Add a contextual banner if we have data
      this.addGridContextBanner(intensity, top);
      
    } catch (error) {
      console.warn('Failed to load UK Carbon Intensity data:', error);
    }
  }
  
  /**
   * Add a contextual banner showing current UK grid status
   */
  addGridContextBanner(intensity, topGeneration) {
    const bannerContainer = document.querySelector('.container.py-4');
    if (!bannerContainer || !intensity || !topGeneration) return;
    
    // Check if banner already exists
    if (document.getElementById('gridContextBanner')) return;
    
    const banner = document.createElement('div');
    banner.id = 'gridContextBanner';
    banner.className = 'alert alert-info alert-dismissible fade show mb-4';
    banner.innerHTML = `
      <div class="d-flex align-items-center">
        <i class="bi bi-lightning-charge-fill me-2"></i>
        <div class="flex-grow-1">
          <strong>UK Grid Right Now:</strong> ${topGeneration.fuel} leading at ${Math.round(topGeneration.perc)}% 
          • Current intensity: <strong>${intensity.actual} gCO₂/kWh</strong>
          ${intensity.forecast ? `• Forecast: ${intensity.forecast} gCO₂/kWh` : ''}
        </div>
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>
    `;
    
    // Insert after the header section
    const headerSection = bannerContainer.querySelector('.row.mb-5');
    if (headerSection) {
      headerSection.insertAdjacentElement('afterend', banner);
    }
  }
  
  /**
   * Load air quality data using Open-Meteo API
   */
  async loadAirQualityData() {
    try {
      if (!isApiEnabled('AIR_QUALITY')) {
        console.log('Air Quality API not enabled');
        return;
      }
      
      console.log('Loading air quality data...');
      
      // Try to get user's location
      if (!navigator.geolocation) {
        console.log('Geolocation not available for air quality data');
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const aqi = await this.fetchAQI(latitude, longitude);
          
          if (aqi !== null) {
            this.updateAirQualityDisplay(aqi);
          }
        },
        (error) => {
          console.log('Geolocation denied or failed:', error.message);
          // Fallback to a default location (London)
          this.fetchAQI(51.5074, -0.1278).then(aqi => {
            if (aqi !== null) {
              this.updateAirQualityDisplay(aqi, 'London');
            }
          });
        }
      );
      
    } catch (error) {
      console.warn('Failed to load air quality data:', error);
    }
  }
  
  /**
   * Fetch AQI data from Open-Meteo API
   */
  async fetchAQI(lat, lon) {
    try {
      const url = `${API_CONFIG.AIR_QUALITY.baseUrl}?latitude=${lat}&longitude=${lon}&hourly=us_aqi&past_days=0&forecast_days=1`;
      const res = await fetch(url);
      
      if (!res.ok) {
        throw new Error('Failed to fetch AQI data');
      }
      
      const json = await res.json();
      const latestIdx = json.hourly?.us_aqi?.length - 1;
      const aqi = latestIdx >= 0 ? json.hourly.us_aqi[latestIdx] : null;
      
      return aqi;
    } catch (error) {
      console.warn('AQI fetch failed:', error);
      return null;
    }
  }
  
  /**
   * Update air quality display in the stats cards
   */
  updateAirQualityDisplay(aqi, location = '') {
    const totalUsersEl = document.getElementById('totalUsers');
    if (!totalUsersEl) return;
    
    // Get AQI category and color
    const { category, color, bgColor } = this.getAQICategory(aqi);
    
    // Create air quality badge
    const aqiBadge = document.createElement('div');
    aqiBadge.className = 'mt-2';
    aqiBadge.innerHTML = `
      <span class="badge ${bgColor} text-${color}">
        <i class="bi bi-wind me-1"></i>Air Quality: ${aqi} (${category})
        ${location ? ` - ${location}` : ''}
      </span>
    `;
    
    // Add to the stats card
    const statsCard = totalUsersEl.closest('.card');
    if (statsCard) {
      const cardBody = statsCard.querySelector('.card-body');
      if (cardBody) {
        cardBody.appendChild(aqiBadge);
      }
    }
    
    console.log('Updated air quality display:', aqi, category);
  }
  
  /**
   * Get AQI category, color, and background color
   */
  getAQICategory(aqi) {
    if (aqi <= 50) return { category: 'Good', color: 'success', bgColor: 'bg-success' };
    if (aqi <= 100) return { category: 'Moderate', color: 'warning', bgColor: 'bg-warning' };
    if (aqi <= 150) return { category: 'Unhealthy for Sensitive', color: 'warning', bgColor: 'bg-warning' };
    if (aqi <= 200) return { category: 'Unhealthy', color: 'danger', bgColor: 'bg-danger' };
    if (aqi <= 300) return { category: 'Very Unhealthy', color: 'danger', bgColor: 'bg-danger' };
    return { category: 'Hazardous', color: 'danger', bgColor: 'bg-danger' };
  }
  
  /**
   * Load latest green energy headline from The Guardian
   */
  async loadGreenHeadline() {
    try {
      if (!isApiEnabled('GUARDIAN')) {
        console.log('Guardian API not enabled');
        return;
      }
      
      console.log('Loading green headline...');
      
      const url = getApiUrl('GUARDIAN', '?section=environment&q=renewable%20energy|energy%20efficiency&order-by=newest&show-fields=trailText');
      const res = await fetch(url);
      
      if (!res.ok) {
        throw new Error('Failed to fetch Guardian headline');
      }
      
      const json = await res.json();
      const headline = json?.response?.results?.[0]?.webTitle;
      
      if (headline) {
        this.addHeadlineToHeader(headline);
        console.log('Added green headline:', headline);
      }
      
    } catch (error) {
      console.warn('Failed to load green headline:', error);
    }
  }
  
  /**
   * Add headline to the leaderboard header
   */
  addHeadlineToHeader(headline) {
    const headerTitle = document.querySelector('.display-4.fw-bold.text-success');
    if (!headerTitle) return;
    
    // Check if headline already exists
    if (headerTitle.querySelector('.headline-badge')) return;
    
    const headlineBadge = document.createElement('span');
    headlineBadge.className = 'headline-badge ms-3 badge bg-success-subtle text-success';
    headlineBadge.style.fontSize = '0.6em';
    headlineBadge.innerHTML = `
      <i class="bi bi-newspaper me-1"></i>${headline}
    `;
    
    headerTitle.appendChild(headlineBadge);
  }
}

// Initialize leaderboard when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new Leaderboard());
} else {
  new Leaderboard();
}
