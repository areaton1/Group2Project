// Lightweight SVG charting utilities for EcoQuest
export class ChartRenderer {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.options = {
      width: 400,
      height: 300,
      margin: { top: 20, right: 20, bottom: 40, left: 40 },
      colors: ['#00a870', '#00897b', '#d9f2ea', '#28a745', '#17a2b8', '#ffc107', '#dc3545'],
      ...options
    };
    
    if (!this.container) {
      throw new Error('Chart container not found');
    }
  }
  
  /**
   * Render a donut chart
   * @param {Array} data - Array of {label, value, color} objects
   * @param {Object} options - Chart options
   */
  renderDonut(data, options = {}) {
    const opts = { ...this.options, ...options };
    const { width, height, margin, colors } = opts;
    
    const radius = Math.min(width - margin.left - margin.right, height - margin.top - margin.bottom) / 2;
    const centerX = width / 2;
    const centerY = height / 2;
    
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let cumulativePercentage = 0;
    
    const paths = data.map((item, index) => {
      const percentage = (item.value / total) * 100;
      const startAngle = (cumulativePercentage / 100) * 2 * Math.PI - Math.PI / 2;
      const endAngle = ((cumulativePercentage + percentage) / 100) * 2 * Math.PI - Math.PI / 2;
      
      const x1 = centerX + radius * Math.cos(startAngle);
      const y1 = centerY + radius * Math.sin(startAngle);
      const x2 = centerX + radius * Math.cos(endAngle);
      const y2 = centerY + radius * Math.sin(endAngle);
      
      const largeArcFlag = percentage > 50 ? 1 : 0;
      
      const pathData = [
        `M ${centerX} ${centerY}`,
        `L ${x1} ${y1}`,
        `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
        'Z'
      ].join(' ');
      
      cumulativePercentage += percentage;
      
      return {
        path: pathData,
        color: item.color || colors[index % colors.length],
        label: item.label,
        value: item.value,
        percentage: percentage
      };
    });
    
    const svg = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="chart-svg">
        ${paths.map(p => `<path d="${p.path}" fill="${p.color}" stroke="white" stroke-width="2"/>`).join('')}
        <text x="${centerX}" y="${centerY}" text-anchor="middle" dominant-baseline="middle" 
              class="h5 fw-bold" fill="#0f172a">${this.formatValue(total)}</text>
      </svg>
    `;
    
    this.container.innerHTML = svg;
    
    // Add legend
    this.addLegend(paths);
  }
  
  /**
   * Render a line chart
   * @param {Array} data - Array of {x, y} objects
   * @param {Object} options - Chart options
   */
  renderLine(data, options = {}) {
    const opts = { ...this.options, ...options };
    const { width, height, margin, colors } = opts;
    
    if (data.length === 0) return;
    
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    const xValues = data.map(d => d.x);
    const yValues = data.map(d => d.y);
    
    const xMin = Math.min(...xValues);
    const xMax = Math.max(...xValues);
    const yMin = Math.min(...yValues);
    const yMax = Math.max(...yValues);
    
    // Prevent divide-by-zero for constant domains
    const safeXMin = xMin;
    const safeXMax = xMax === xMin ? xMin + 1 : xMax;
    const safeYMin = yMin;
    const safeYMax = yMax === yMin ? yMin + 1 : yMax;
    
    const xScale = (x) => ((x - safeXMin) / (safeXMax - safeXMin)) * chartWidth;
    const yScale = (y) => ((safeYMax - y) / (safeYMax - safeYMin)) * chartHeight;
    
    const points = data.map(d => 
      `${xScale(d.x) + margin.left},${yScale(d.y) + margin.top}`
    ).join(' ');
    
    const svg = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="chart-svg">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:${colors[0]};stop-opacity:0.8" />
            <stop offset="100%" style="stop-color:${colors[0]};stop-opacity:0.2" />
          </linearGradient>
        </defs>
        
        <!-- Grid lines -->
        <g class="grid">
          ${this.generateGridLines(safeXMin, safeXMax, safeYMin, safeYMax, xScale, yScale, margin, chartWidth, chartHeight)}
        </g>
        
        <!-- Area under line -->
        <path d="M ${xScale(data[0].x) + margin.left} ${yScale(data[0].y) + margin.top} 
                L ${points} 
                L ${xScale(data[data.length - 1].x) + margin.left} ${margin.top + chartHeight}
                L ${xScale(data[0].x) + margin.left} ${margin.top + chartHeight} Z" 
              fill="url(#lineGradient)" />
        
        <!-- Line -->
        <path d="M ${points}" 
              fill="none" 
              stroke="${colors[0]}" 
              stroke-width="3" 
              stroke-linecap="round" 
              stroke-linejoin="round" />
        
        <!-- Data points -->
        ${data.map((d, i) => `
          <circle cx="${xScale(d.x) + margin.left}" 
                  cy="${yScale(d.y) + margin.top}" 
                  r="4" 
                  fill="${colors[0]}" 
                  stroke="white" 
                  stroke-width="2" />
        `).join('')}
        
        <!-- Axes -->
        <g class="axes">
          <line x1="${margin.left}" y1="${margin.top}" 
                x2="${margin.left}" y2="${margin.top + chartHeight}" 
                stroke="#dee2e6" stroke-width="2"/>
          <line x1="${margin.left}" y1="${margin.top + chartHeight}" 
                x2="${margin.left + chartWidth}" y2="${margin.top + chartHeight}" 
                stroke="#dee2e6" stroke-width="2"/>
        </g>
        
        <!-- Labels -->
        <g class="labels">
          <text x="${margin.left + chartWidth/2}" y="${height - 10}" 
                text-anchor="middle" class="small text-muted">Time</text>
          <text x="10" y="${margin.top + chartHeight/2}" 
                text-anchor="middle" transform="rotate(-90, 10, ${margin.top + chartHeight/2})" 
                class="small text-muted">Value</text>
        </g>
      </svg>
    `;
    
    this.container.innerHTML = svg;
  }
  
  /**
   * Render a bar chart
   * @param {Array} data - Array of {label, value, color} objects
   * @param {Object} options - Chart options
   */
  renderBars(data, options = {}) {
    const opts = { ...this.options, ...options };
    const { width, height, margin, colors } = opts;
    
    if (data.length === 0) return;
    
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    const maxValue = Math.max(...data.map(d => d.value));
    const safeMax = Math.max(1, maxValue);
    const barWidth = chartWidth / data.length * 0.8;
    const barSpacing = chartWidth / data.length * 0.2;
    
    const bars = data.map((item, index) => {
      const clampedValue = Math.max(0, item.value);
      const barHeight = (clampedValue / safeMax) * chartHeight;
      const x = margin.left + index * (barWidth + barSpacing) + barSpacing / 2;
      const y = margin.top + chartHeight - barHeight;
      
      return {
        x, y, width: barWidth, height: barHeight,
        color: item.color || colors[index % colors.length],
        label: item.label,
        value: clampedValue
      };
    });
    
    const svg = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="chart-svg">
        <!-- Grid lines -->
        <g class="grid">
          ${this.generateBarGridLines(safeMax, margin, chartWidth, chartHeight)}
        </g>
        
        <!-- Bars -->
        ${bars.map(bar => `
          <rect x="${bar.x}" y="${bar.y}" 
                width="${bar.width}" height="${bar.height}" 
                fill="${bar.color}" 
                rx="2" ry="2" />
          <text x="${bar.x + bar.width/2}" y="${bar.y - 5}" 
                text-anchor="middle" class="small fw-bold">${this.formatValue(bar.value)}</text>
        `).join('')}
        
        <!-- Axes -->
        <g class="axes">
          <line x1="${margin.left}" y1="${margin.top}" 
                x2="${margin.left}" y2="${margin.top + chartHeight}" 
                stroke="#dee2e6" stroke-width="2"/>
          <line x1="${margin.left}" y1="${margin.top + chartHeight}" 
                x2="${margin.left + chartWidth}" y2="${margin.top + chartHeight}" 
                stroke="#dee2e6" stroke-width="2"/>
        </g>
        
        <!-- Labels -->
        <g class="labels">
          ${bars.map((bar, index) => `
            <text x="${bar.x + bar.width/2}" y="${height - 18}" 
                  text-anchor="middle" class="small text-muted">
              ${bar.label}
            </text>
          `).join('')}
        </g>
      </svg>
    `;
    
    this.container.innerHTML = svg;
  }
  
  /**
   * Generate grid lines for line chart
   */
  generateGridLines(xMin, xMax, yMin, yMax, xScale, yScale, margin, chartWidth, chartHeight) {
    const lines = [];
    
    // Horizontal grid lines
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const value = yMin + (yMax - yMin) * (i / ySteps);
      const y = yScale(value) + margin.top;
      lines.push(`
        <line x1="${margin.left}" y1="${y}" 
              x2="${margin.left + chartWidth}" y2="${y}" 
              stroke="#f8f9fa" stroke-width="1"/>
        <text x="${margin.left - 10}" y="${y + 4}" 
              text-anchor="end" class="small text-muted">${this.formatValue(value)}</text>
      `);
    }
    
    return lines.join('');
  }
  
  /**
   * Generate grid lines for bar chart
   */
  generateBarGridLines(maxValue, margin, chartWidth, chartHeight) {
    const lines = [];
    const steps = 5;
    
    for (let i = 0; i <= steps; i++) {
      const value = (maxValue / steps) * i;
      const y = margin.top + chartHeight - (value / maxValue) * chartHeight;
      lines.push(`
        <line x1="${margin.left}" y1="${y}" 
              x2="${margin.left + chartWidth}" y2="${y}" 
              stroke="#f8f9fa" stroke-width="1"/>
        <text x="${margin.left - 10}" y="${y + 4}" 
              text-anchor="end" class="small text-muted">${this.formatValue(value)}</text>
      `);
    }
    
    return lines.join('');
  }
  
  /**
   * Add legend to chart
   * @param {Array} items - Legend items with color, label, value, percentage
   */
  addLegend(items) {
    const legend = document.createElement('div');
    legend.className = 'chart-legend mt-3';
    legend.innerHTML = items.map(item => `
      <div class="legend-item">
        <div class="legend-color" style="background-color: ${item.color}"></div>
        <span class="small">${item.label}: ${this.formatValue(item.value)} (${item.percentage.toFixed(1)}%)</span>
      </div>
    `).join('');
    
    this.container.appendChild(legend);
  }
  
  /**
   * Format value for display
   * @param {number} value - Value to format
   * @returns {string} Formatted value
   */
  formatValue(value) {
    if (value >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M';
    } else if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'K';
    } else if (value >= 1) {
      return value.toFixed(1);
    } else {
      return value.toFixed(2);
    }
  }
}

/**
 * Convenience functions for common chart types
 */

/**
 * Render a donut chart
 * @param {string|Element} container - Container selector or element
 * @param {Array} data - Chart data
 * @param {Object} options - Chart options
 */
export function renderDonut(container, data, options = {}) {
  const chart = new ChartRenderer(container, options);
  chart.renderDonut(data);
}

/**
 * Render a line chart
 * @param {string|Element} container - Container selector or element
 * @param {Array} data - Chart data
 * @param {Object} options - Chart options
 */
export function renderLine(container, data, options = {}) {
  const chart = new ChartRenderer(container, options);
  chart.renderLine(data);
}

/**
 * Render a bar chart
 * @param {string|Element} container - Container selector or element
 * @param {Array} data - Chart data
 * @param {Object} options - Chart options
 */
export function renderBars(container, data, options = {}) {
  const chart = new ChartRenderer(container, options);
  chart.renderBars(data);
}

/**
 * Create a sparkline (small line chart)
 * @param {string|Element} container - Container selector or element
 * @param {Array} data - Chart data
 * @param {Object} options - Chart options
 */
export function renderSparkline(container, data, options = {}) {
  const sparklineOptions = {
    width: 100,
    height: 30,
    margin: { top: 2, right: 2, bottom: 2, left: 2 },
    ...options
  };
  
  const chart = new ChartRenderer(container, sparklineOptions);
  chart.renderLine(data);
}
