// Leaderboard functionality for EcoQuest
import { db, NAMESPACES } from './storage.js';
import { getCurrentUser, isSignedIn } from './auth.js';
import { getAverageFootprint, FACTORS } from './carbon.js';
import { renderBars, renderLine, renderSparkline, renderDonut } from './charts.js';
import { formatCO2, formatNumber } from './main.js';
import { API_CONFIG, isApiEnabled, getApiUrl } from './api-config.js';

class Leaderboard {
  constructor() {
    this.currentFilter = '30d'; // 7d, 30d, all (default to 30d)
    this.currentUser = getCurrentUser();
    this.rankings = [];
    this.insights = {};
    
    this.init();
  }
  
  init() {
    this.setupEventListeners();
    // Ensure UI active state matches current filter on first load
    this.syncFilterUI();
    this.loadRankings();
    this.generateInsights();
    this.renderLeaderboard();
    this.renderInsights();
    this.renderCategoryMix();
    this.renderImprovements();
    this.renderRankProgress();
    this.renderTopCards();
    this.loadExternalData();
  }
  
  setupEventListeners() {
    // Filter buttons
    const filterButtons = document.querySelectorAll('[data-filter]');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const target = e.currentTarget || e.target;
        const filter = target?.dataset?.filter || target?.closest?.('[data-filter]')?.dataset?.filter;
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
    this.syncFilterUI();
    
    // Reload data
    this.loadRankings();
    this.generateInsights();
    this.renderLeaderboard();
    this.renderInsights();
    this.renderCategoryMix();
    this.renderImprovements();
    this.renderRankProgress();
    this.renderTopCards();
  }

  syncFilterUI() {
    document.querySelectorAll('[data-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === this.currentFilter);
    });
    const labelEl = document.getElementById('rangeLabelStatic');
    if (labelEl) {
      const map = { '7d': 'Last 7 Days', '30d': 'Last 30 Days', 'all': 'All Time' };
      const txt = map[this.currentFilter] || 'Last 30 Days';
      labelEl.textContent = `Showing: ${txt}`;
    }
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
      // Respect privacy mode: hide users with settings.privacy === true
      .filter(user => !(user?.settings?.privacy))
      .map(user => {
        // Sort entries by createdAt ascending for first/last and calculations
        const userEntryList = [...userEntries[user.id]].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const avgCO2 = this.calculateAverageCO2(userEntryList);
        const totalEntries = userEntryList.length;
        const lastEntry = userEntryList[userEntryList.length - 1];
        const firstEntry = userEntryList[0];
        
        // Calculate improvement
        const improvement = this.calculateImprovement(userEntryList);
        
        // Calculate streak
        const calculatedStreak = this.calculateStreak(userEntryList);
        // Detect demo users created by demo seeding
        const isDemo = ((user?.id || '').startsWith('demo') || /@example\.com$/.test(user?.email || ''));
        // Randomize demo streaks to make the ranking list look more lively
        const streak = isDemo ? Math.floor(Math.random() * 16) : calculatedStreak;
        
        return {
          user,
          avgCO2,
          totalEntries,
          lastEntry,
          firstEntry,
          improvement,
          streak,
          isDemo,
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
  
  // Normalize any entry shape to a monthly CO2e number (kg/month)
  getEntryMonthlyCO2(entry) {
    // Saved entries from calculator.js
    const calc = entry.calculation;
    if (calc) {
      if (typeof calc?.totals?.monthly === 'number') return calc.totals.monthly;
      if (typeof calc?.total === 'number') {
        const v = calc.total;
        return v >= 900 ? v / 12 : v; // heuristic: >=900 looks annual → convert to monthly
      }
    }
    // Demo shapes
    if (typeof entry?.totals?.monthly === 'number') return entry.totals.monthly;
    if (typeof entry?.totals?.annual === 'number') return entry.totals.annual / 12;
    if (typeof entry?.co2eKg === 'number') return entry.co2eKg; // assume monthly
    if (typeof entry?.total === 'number') return entry.total;
    return 0;
  }

  calculateAverageCO2(entries) {
    if (entries.length === 0) return 0;
    const total = entries.reduce((sum, entry) => sum + this.getEntryMonthlyCO2(entry), 0);
    return Math.round((total / entries.length) * 100) / 100;
  }
  
  calculateImprovement(entries) {
    if (entries.length < 2) return 0;
    
    const sortedEntries = [...entries].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const firstHalf = sortedEntries.slice(0, Math.ceil(sortedEntries.length / 2));
    const secondHalf = sortedEntries.slice(Math.ceil(sortedEntries.length / 2));
    
    const firstAvg = this.calculateAverageCO2(firstHalf);
    const secondAvg = this.calculateAverageCO2(secondHalf);
    
    if (firstAvg === 0) return 0;
    return Math.round(((firstAvg - secondAvg) / firstAvg) * 100);
  }
  
  calculateStreak(entries) {
    if (entries.length === 0) return 0;
    
    const sortedEntries = [...entries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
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
      { id: 'demo1', displayName: 'Alex Green', email: 'alex@example.com' },
      { id: 'demo2', displayName: 'Priya Patel', email: 'priya@example.com' },
      { id: 'demo3', displayName: 'Diego Ramirez', email: 'diego@example.com' },
      { id: 'demo4', displayName: 'Liu Wei', email: 'wei@example.com' },
      { id: 'demo5', displayName: 'Fatima Zahra', email: 'fatima@example.com' },
      { id: 'demo6', displayName: 'Noah Johnson', email: 'noah@example.com' },
      { id: 'demo7', displayName: 'Sofia Rossi', email: 'sofia@example.com' },
      { id: 'demo8', displayName: 'Amara Nwosu', email: 'amara@example.com' },
      { id: 'demo9', displayName: 'Hannah Kim', email: 'hannah@example.com' },
      { id: 'demo10', displayName: 'Omar Ali', email: 'omar@example.com' }
    ];
    
    const demoRankings = demoUsers.map((user, index) => ({
      user,
      avgCO2: 150 + Math.random() * 200, // 150-350 kg CO2 (monthly)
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

    // Category mix demo data (donut)
    this.insights.categoryMix = [
      { label: 'Electricity', value: Math.round(this.insights.totalCO2Saved * 0.4) || 40 },
      { label: 'Transport', value: Math.round(this.insights.totalCO2Saved * 0.35) || 35 },
      { label: 'Heating', value: Math.round(this.insights.totalCO2Saved * 0.15) || 15 },
      { label: 'Waste', value: Math.round(this.insights.totalCO2Saved * 0.10) || 10 }
    ];

    // Improvements (top 5 where more negative is better)
    const sortedByImprovement = [...this.rankings]
      .sort((a, b) => a.improvement - b.improvement)
      .slice(0, 5);
    // Convert negative improvements (reductions) to positive bar heights
    this.insights.improvements = sortedByImprovement.map((r) => ({
      label: r.user.displayName,
      value: Math.max(0, -r.improvement)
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
          <span class="improvement-value ${ranking.improvement > 0 ? 'improvement-negative' : 'improvement-positive'}">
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

  renderTopCards() {
    const grid = document.getElementById('topCardsGrid');
    if (!grid) return;
    const top6 = this.rankings.slice(0, 6);
    grid.innerHTML = top6.map((r, idx) => `
      <div class="col-12 col-sm-6 col-lg-4">
        <div class="top-card">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <div class="d-flex align-items-center gap-2">
              <div class="user-avatar" style="background: ${this.getUserAvatarColor(r.user.id)}">${r.user.displayName.charAt(0).toUpperCase()}</div>
              <div>
                <div class="fw-bold">${r.user.displayName}</div>
                <small class="text-muted">Rank #${r.rank}</small>
              </div>
            </div>
            <span class="badge bg-success-subtle text-success">${idx === 0 ? 'Top' : 'Elite'}</span>
          </div>
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="small text-muted">Avg CO₂</div>
              <div class="fw-bold">${formatCO2(r.avgCO2)}</div>
            </div>
            <div>
              <div class="small text-muted">Improvement</div>
              <div class="fw-bold ${r.improvement > 0 ? 'text-danger' : 'text-success'}">${r.improvement > 0 ? '+' : ''}${r.improvement}%</div>
            </div>
            <div>
              <div class="small text-muted">Streak</div>
              <div class="fw-bold">${r.streak}d</div>
            </div>
          </div>
        </div>
      </div>
    `).join('');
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
      width: 520,
      height: 300,
      margin: { top: 20, right: 20, bottom: 70, left: 50 }
    });
  }

  renderCategoryMix() {
    const container = document.getElementById('categoryMixChart');
    if (!container || !this.insights?.categoryMix) return;
    renderDonut(container, this.insights.categoryMix, {
      width: 420,
      height: 300
    });
  }

  renderImprovements() {
    const container = document.getElementById('improvementChart');
    if (!container || !this.insights?.improvements) return;
    renderBars(container, this.insights.improvements, {
      width: 520,
      height: 300,
      margin: { top: 20, right: 20, bottom: 70, left: 50 }
    });
  }

  renderRankProgress() {
    const container = document.getElementById('rankProgressChart');
    if (!container) return;
    if (this.rankings.length === 0) return;
    // Map rank vs avg CO2 for top N
    const data = this.rankings.slice(0, 10).map(r => ({ x: r.rank, y: r.avgCO2 }));
    renderLine(container, data, {
      width: 520,
      height: 260,
      margin: { top: 20, right: 20, bottom: 40, left: 60 },
      yUnit: 'kg'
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
      width: 420,
      height: 240,
      margin: { top: 20, right: 20, bottom: 40, left: 50 },
      yUnit: 'kg'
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
        email: 'priya@example.com',
        displayName: 'Priya Patel',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_3',
        email: 'diego@example.com',
        displayName: 'Diego Ramirez',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_4',
        email: 'wei@example.com',
        displayName: 'Liu Wei',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_5',
        email: 'fatima@example.com',
        displayName: 'Fatima Zahra',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_6',
        email: 'noah@example.com',
        displayName: 'Noah Johnson',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_7',
        email: 'sofia@example.com',
        displayName: 'Sofia Rossi',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_8',
        email: 'amara@example.com',
        displayName: 'Amara Nwosu',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_9',
        email: 'hannah@example.com',
        displayName: 'Hannah Kim',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      },
      {
        id: 'demo_user_10',
        email: 'omar@example.com',
        displayName: 'Omar Ali',
        passHash: 'demo_hash',
        createdAt: db.now(),
        settings: { unitSystem: 'US', privacy: false },
        stats: { totalCO2Saved: 0, streakDays: 0 }
      }
    ];
    
    // Create demo entries (store in the same shape as saved calculator entries)
    const demoEntries = [];
    const now = new Date();
    
    demoUsers.forEach((user, userIndex) => {
      // Create 6-10 entries per user over the last 30 days
      const entryCount = 6 + Math.floor(Math.random() * 5);
      
      for (let i = 0; i < entryCount; i++) {
        const daysAgo = Math.floor(Math.random() * 30);
        const entryDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
        
        // Vary CO2 values based on user (some users are better than others)
        const monthlyCO2 = 200 + (userIndex * 50) + Math.random() * 100; // kg/month
        const annualCO2 = monthlyCO2 * 12;
        
        demoEntries.push({
          id: `demo_entry_${user.id}_${i}`,
          userId: user.id,
          period: entryDate.toISOString().substring(0, 7), // YYYY-MM
          inputs: {},
          calculation: {
            total: annualCO2,
            totals: { monthly: Math.round(monthlyCO2 * 100) / 100, annual: Math.round(annualCO2 * 100) / 100 },
            breakdown: {}
          },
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
    
    // Load US grid context (average intensity + typical mix)
    this.loadUSGridContext();
    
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
   * Load US Grid context (uses US average intensity and a typical generation mix)
   */
  async loadUSGridContext() {
    try {
      // US average grid intensity from FACTORS (kg CO2e/kWh) → convert to g/kWh
      const usIntensityGPerKWh = Math.round((FACTORS.electricity_kwh || 0.417) * 1000);
      
      // Typical US generation mix (approximate, non-real-time)
      const generationMix = [
        { fuel: 'Natural gas', perc: 46 },
        { fuel: 'Nuclear', perc: 19 },
        { fuel: 'Coal', perc: 16 },
        { fuel: 'Wind', perc: 12 },
        { fuel: 'Solar', perc: 6 },
        { fuel: 'Hydro', perc: 6 },
        { fuel: 'Other', perc: 1 }
      ];
      
      // Find top category by % share
      const top = generationMix.reduce((a, b) => (b.perc > (a?.perc || 0) ? b : a), null);
      
      // Update top category display
      const topCategoryEl = document.getElementById('topCategory');
      if (topCategoryEl && top) {
        topCategoryEl.innerHTML = `${top.fuel} (${Math.round(top.perc)}%) <small class="text-muted">- US Grid</small>`;
        console.log('Updated top category with US grid data:', top.fuel);
      }
      
      // Add US average grid intensity to avg CO2 display
      const avgCO2El = document.getElementById('avgCO2');
      if (avgCO2El && usIntensityGPerKWh) {
        const originalValue = avgCO2El.textContent;
        avgCO2El.innerHTML = `${originalValue} <small class="text-muted">(US avg: ${usIntensityGPerKWh} gCO₂/kWh)</small>`;
        console.log('Updated avg CO2 with US avg grid intensity:', usIntensityGPerKWh);
      }
      
      // Add a contextual banner
      this.addUSGridContextBanner({ actual: usIntensityGPerKWh }, top);
    } catch (error) {
      console.warn('Failed to load US Grid context:', error);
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
   * Add a contextual banner showing current US grid snapshot
   */
  addUSGridContextBanner(intensity, topGeneration) {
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
          <strong>US Grid Right Now:</strong> ${topGeneration.fuel} leading at ${Math.round(topGeneration.perc)}% 
          • Current intensity: <strong>${intensity.actual} gCO₂/kWh</strong>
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
