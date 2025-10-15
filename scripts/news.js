// Green News widget for fetching and displaying energy-related news
import { db } from './storage.js';

// Guardian API configuration
const GUARDIAN_API_KEY = 'YOUR_KEY_HERE'; // Replace with actual API key
const GUARDIAN_API_URL = 'https://content.guardianapis.com/search';

// Alternative: Use a free API key for demo purposes
// You can get a free key at: https://open-platform.theguardian.com/access/
const DEMO_GUARDIAN_KEY = 'test'; // This is a demo key that works for testing

// Fallback news data when API is unavailable
const FALLBACK_NEWS = [
  {
    title: "Solar Energy Costs Drop 90% in Past Decade",
    snippet: "Renewable energy has become the most cost-effective power source globally, with solar leading the transformation.",
    thumbnail: "https://images.unsplash.com/photo-1509391366360-2e959b9eaf70?w=400&h=200&fit=crop",
    url: "https://www.irena.org/newsroom/pressreleases/2020/Jun/Renewable-Power-Costs-Continue-to-Fall",
    published: "2024-01-15"
  },
  {
    title: "Energy Efficiency Standards Save $500B Annually",
    snippet: "New study shows that energy efficiency improvements in buildings and appliances are delivering massive economic benefits.",
    thumbnail: "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=400&h=200&fit=crop",
    url: "https://www.iea.org/reports/energy-efficiency-2021",
    published: "2024-01-12"
  },
  {
    title: "Wind Power Reaches 1 Terawatt Global Capacity",
    snippet: "Global wind energy capacity has reached a major milestone, providing clean electricity to millions of homes worldwide.",
    thumbnail: "https://images.unsplash.com/photo-1549317336-206569e8475c?w=400&h=200&fit=crop",
    url: "https://www.gwec.net/global-wind-report-2023/",
    published: "2024-01-10"
  },
  {
    title: "LED Lighting Reduces Energy Use by 80%",
    snippet: "Switching to LED lighting is one of the simplest and most effective ways to reduce household energy consumption.",
    thumbnail: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=200&fit=crop",
    url: "https://www.energy.gov/energysaver/save-electricity-and-fuel/lighting-choices-save-you-money",
    published: "2024-01-08"
  },
  {
    title: "Smart Thermostats Cut Heating Costs by 23%",
    snippet: "Home automation technology is making it easier than ever to optimize energy use and reduce utility bills.",
    thumbnail: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=200&fit=crop",
    url: "https://www.energy.gov/energysaver/thermostats",
    published: "2024-01-05"
  },
  {
    title: "Electric Vehicle Sales Surge 40% Globally",
    snippet: "The transition to electric transportation is accelerating, with major automakers committing to all-electric lineups.",
    thumbnail: "https://images.unsplash.com/photo-1593941707882-a5bac6861d75?w=400&h=200&fit=crop",
    url: "https://www.iea.org/reports/global-ev-outlook-2023",
    published: "2024-01-03"
  }
];

/**
 * Fetch news from Guardian API
 * @returns {Promise<Array>} Array of news articles
 */
async function fetchGuardianNews() {
  if (GUARDIAN_API_KEY === 'YOUR_KEY_HERE') {
    console.log('Guardian API key not configured, using fallback news');
    return FALLBACK_NEWS;
  }

  try {
    const params = new URLSearchParams({
      'section': 'environment',
      'q': 'renewable energy|energy efficiency|solar|wind|clean energy',
      'order-by': 'newest',
      'show-fields': 'trailText,thumbnail',
      'page-size': '8',
      'api-key': GUARDIAN_API_KEY
    });

    const response = await fetch(`${GUARDIAN_API_URL}?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.response && data.response.results) {
      return data.response.results.map(article => ({
        title: article.webTitle,
        snippet: article.fields?.trailText || 'Read more about this energy story...',
        thumbnail: article.fields?.thumbnail || 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=400&h=200&fit=crop',
        url: article.webUrl,
        published: new Date(article.webPublicationDate).toISOString().split('T')[0]
      }));
    }
    
    throw new Error('Invalid API response format');
    
  } catch (error) {
    console.warn('Failed to fetch Guardian news:', error);
    return FALLBACK_NEWS;
  }
}

/**
 * Format date for display
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  }
}

/**
 * Create news card HTML
 * @param {object} article - News article data
 * @returns {string} HTML string
 */
function createNewsCard(article) {
  return `
    <div class="card news-card h-100">
      <img 
        src="${article.thumbnail}" 
        class="card-img-top" 
        alt="${article.title}"
        loading="lazy"
      />
      <div class="card-body d-flex flex-column">
        <h6 class="card-title">${article.title}</h6>
        <p class="card-text text-muted flex-grow-1">${article.snippet}</p>
        <div class="d-flex justify-content-between align-items-center">
          <small class="text-muted">${formatDate(article.published)}</small>
          <a 
            href="${article.url}" 
            target="_blank" 
            rel="noopener noreferrer"
            class="btn btn-sm btn-outline-primary"
          >
            Read <i class="bi bi-arrow-up-right"></i>
          </a>
        </div>
      </div>
    </div>
  `;
}

/**
 * Load and display news
 */
export async function loadNews() {
  console.log('Loading news...');
  const container = document.getElementById('newsContainer');
  if (!container) {
    console.warn('News container not found');
    return;
  }
  console.log('News container found:', container);

  try {
    // Show loading state
    container.innerHTML = `
      <div class="col-12 text-center">
        <div class="spinner-border text-success" role="status">
          <span class="visually-hidden">Loading news...</span>
        </div>
      </div>
    `;

    // Fetch news
    const articles = await fetchGuardianNews();
    
    // Render news cards
    if (articles && articles.length > 0) {
      const newsHTML = articles.map(createNewsCard).join('');
      container.innerHTML = newsHTML;
    } else {
      // Show empty state
      container.innerHTML = `
        <div class="col-12 text-center">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-newspaper"></i>
            </div>
            <h5>No news available</h5>
            <p class="text-muted">Check back later for the latest energy news.</p>
          </div>
        </div>
      `;
    }
    
  } catch (error) {
    console.error('Error loading news:', error);
    
    // Show error state
    container.innerHTML = `
      <div class="col-12 text-center">
        <div class="empty-state">
          <div class="empty-state-icon">
            <i class="bi bi-exclamation-triangle"></i>
          </div>
          <h5>Unable to load news</h5>
          <p class="text-muted">Please check your connection and try again.</p>
          <button class="btn btn-primary" onclick="loadNews()">
            <i class="bi bi-arrow-clockwise me-2"></i>Retry
          </button>
        </div>
      </div>
    `;
  }
}

/**
 * Initialize news widget
 */
export function initNews() {
  console.log('Initializing news widget...');
  // Load news when DOM is ready
  if (document.readyState === 'loading') {
    console.log('DOM still loading, waiting for DOMContentLoaded');
    document.addEventListener('DOMContentLoaded', loadNews);
  } else {
    console.log('DOM already loaded, loading news immediately');
    loadNews();
  }
}

// Auto-initialize if this script is loaded directly
if (typeof window !== 'undefined') {
  initNews();
}
