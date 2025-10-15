/**
 * Green News API Integration
 * Fetches news from multiple reliable APIs with image support
 */

import { API_CONFIG, isApiEnabled, getApiUrl } from './api-config.js';

// Fallback news data
const FALLBACK_NEWS = [
  {
    title: "Solar Energy Costs Drop 90% in Past Decade",
    url: "https://www.irena.org/newsroom/pressreleases/2020/Jun/Renewable-Power-Costs-Continue-to-Fall",
    img: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=400&h=200&fit=crop",
    desc: "Renewable energy has become the most cost-effective power source globally, with solar leading the transformation.",
    source: "IRENA",
    published: "2 days ago"
  },
  {
    title: "Energy Efficiency Standards Save $500B Annually",
    url: "https://www.iea.org/reports/energy-efficiency-2021",
    img: "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=400&h=200&fit=crop",
    desc: "New study shows that energy efficiency improvements in buildings and appliances are delivering massive economic benefits.",
    source: "IEA",
    published: "5 days ago"
  },
  {
    title: "Wind Power Reaches 1 Terawatt Global Capacity",
    url: "https://www.gwec.net/global-wind-report-2023/",
    img: "https://images.unsplash.com/photo-1549317336-206569e8475c?w=400&h=200&fit=crop",
    desc: "Global wind energy capacity has reached a major milestone, providing clean electricity to millions of homes worldwide.",
    source: "GWEC",
    published: "1 week ago"
  }
];

/**
 * Fetch news from The Guardian API
 */
async function fetchGuardianNews() {
  if (!isApiEnabled('GUARDIAN')) {
    throw new Error('Guardian API not enabled');
  }

  const params = new URLSearchParams({
    'section': 'environment',
    'order-by': 'newest',
    'page-size': '12',
    'show-fields': 'thumbnail,trailText,shortUrl'
  });

  const url = getApiUrl('GUARDIAN', `/search?${params.toString()}`);
  console.log('Fetching Guardian news from:', url);
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Guardian API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('Guardian API response:', data);
  
  if (data.response && data.response.results) {
    return data.response.results
      .filter(article => article.fields?.thumbnail)
      .map(article => ({
        title: article.webTitle,
        url: article.webUrl,
        img: article.fields.thumbnail,
        desc: article.fields.trailText || '',
        source: 'The Guardian',
        published: formatDate(article.webPublicationDate)
      }));
  }
  
  throw new Error('Invalid Guardian API response format');
}

/**
 * Fetch news from Currents API
 */
async function fetchCurrentsNews() {
  if (!isApiEnabled('CURRENTS')) {
    throw new Error('Currents API not enabled');
  }

  const params = new URLSearchParams({
    'keywords': 'climate OR environment OR renewable energy OR sustainability',
    'language': 'en'
  });

  const url = getApiUrl('CURRENTS', `/search?${params.toString()}`);
  console.log('Fetching Currents news from:', url);
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Currents API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('Currents API response:', data);
  
  if (data.news) {
    return data.news
      .filter(article => article.image)
      .map(article => ({
        title: article.title,
        url: article.url,
        img: article.image,
        desc: article.description || '',
        source: new URL(article.url).hostname.replace('www.', ''),
        published: formatDate(article.published)
      }));
  }
  
  throw new Error('Invalid Currents API response format');
}

/**
 * Fetch news from NewsData.io API
 */
async function fetchNewsDataNews() {
  if (!isApiEnabled('NEWSDATA')) {
    throw new Error('NewsData API not enabled');
  }

  const params = new URLSearchParams({
    'language': 'en',
    'category': 'environment',
    'q': 'climate OR renewable OR sustainability',
    'size': '12'
  });

  const url = getApiUrl('NEWSDATA', `/latest?${params.toString()}`);
  console.log('Fetching NewsData news from:', url);
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`NewsData API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('NewsData API response:', data);
  
  if (data.results) {
    return data.results
      .filter(article => article.image_url)
      .map(article => ({
        title: article.title,
        url: article.link,
        img: article.image_url,
        desc: article.description || '',
        source: article.source_id || 'NewsData',
        published: formatDate(article.pubDate)
      }));
  }
  
  throw new Error('Invalid NewsData API response format');
}

/**
 * Fetch news from GNews.io API
 */
async function fetchGNewsNews() {
  if (!isApiEnabled('GNEWS')) {
    throw new Error('GNews API not enabled');
  }

  const params = new URLSearchParams({
    'q': 'environment OR climate OR renewable energy',
    'lang': 'en',
    'max': '10'
  });

  const url = getApiUrl('GNEWS', `/search?${params.toString()}`);
  console.log('Fetching GNews from:', url);
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GNews API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('GNews API response:', data);
  
  if (data.articles) {
    return data.articles
      .filter(article => article.image)
      .map(article => ({
        title: article.title,
        url: article.url,
        img: article.image,
        desc: article.description || '',
        source: article.source?.name || 'GNews',
        published: formatDate(article.publishedAt)
      }));
  }
  
  throw new Error('Invalid GNews API response format');
}

/**
 * Format date for display
 */
function formatDate(dateString) {
  if (!dateString) return 'Recently';
  
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  } catch (error) {
    return 'Recently';
  }
}

/**
 * Create modern news card HTML
 */
function createNewsCard(article) {
  return `
    <div class="col-lg-4 col-md-6 mb-4">
      <div class="card modern-news-card h-100">
        <div class="news-image-container">
          <img src="${article.img}" class="news-image" alt="${article.title}" loading="lazy">
          <div class="news-overlay">
            <div class="news-badge">
              <i class="bi bi-newspaper"></i>
            </div>
          </div>
        </div>
        <div class="card-body d-flex flex-column">
          <div class="news-meta">
            <span class="news-date">${article.published}</span>
            <span class="news-category">${article.source}</span>
          </div>
          <h6 class="news-title">${article.title}</h6>
          <p class="news-snippet">${article.desc}</p>
          <div class="news-actions">
            <a href="${article.url}" target="_blank" rel="noopener" class="btn btn-modern-news">
              <span>Read Article</span>
              <i class="bi bi-arrow-up-right"></i>
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render news cards to the container
 */
function renderNews(articles) {
  const container = document.getElementById('newsContainer');
  if (!container) {
    console.error('News container not found');
    return;
  }

  if (!articles || articles.length === 0) {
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
    return;
  }

  const newsHTML = articles.map(createNewsCard).join('');
  container.innerHTML = newsHTML;
  console.log(`Rendered ${articles.length} news cards`);
}

/**
 * Load news with fallback system
 */
export async function loadGreenNews() {
  console.log('Loading green news...');
  const container = document.getElementById('newsContainer');
  
  if (!container) {
    console.error('News container not found');
    return;
  }

  // Show loading state
  container.innerHTML = `
    <div class="col-12 text-center">
      <div class="spinner-border text-success" role="status">
        <span class="visually-hidden">Loading news...</span>
      </div>
    </div>
  `;

  const apis = [
    { name: 'Guardian', fn: fetchGuardianNews },
    { name: 'Currents', fn: fetchCurrentsNews },
    { name: 'NewsData', fn: fetchNewsDataNews },
    { name: 'GNews', fn: fetchGNewsNews }
  ];

  for (const api of apis) {
    try {
      console.log(`Trying ${api.name} API...`);
      const articles = await api.fn();
      
      if (articles && articles.length > 0) {
        console.log(`Successfully loaded ${articles.length} articles from ${api.name}`);
        renderNews(articles);
        return;
      }
    } catch (error) {
      console.warn(`${api.name} API failed:`, error.message);
    }
  }

  // If all APIs fail, use fallback news
  console.log('All APIs failed, using fallback news');
  renderNews(FALLBACK_NEWS);
}

/**
 * Initialize news loading
 */
export function initGreenNews() {
  console.log('Initializing green news...');
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadGreenNews);
  } else {
    loadGreenNews();
  }
}

// Auto-initialize if this script is loaded directly
if (typeof window !== 'undefined') {
  initGreenNews();
  
  // Make functions available globally for debugging
  window.loadGreenNews = loadGreenNews;
  window.initGreenNews = initGreenNews;
}
