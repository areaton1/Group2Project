// API Configuration for EcoQuest
// This file contains API keys and endpoints for external data sources

export const API_CONFIG = {
  // Guardian Open Platform (free tier available)
  GUARDIAN: {
    key: 'test', // Demo key - replace with your free Guardian API key
    baseUrl: 'https://content.guardianapis.com',
    enabled: true,
    description: 'News articles from The Guardian with thumbnails'
  },
  
  // Currents API (free key available)
  CURRENTS: {
    key: null, // Get free key at: https://currentsapi.services/
    baseUrl: 'https://api.currentsapi.services/v1',
    enabled: true,
    description: 'Global news with image support'
  },
  
  // NewsData.io (free tier available)
  NEWSDATA: {
    key: null, // Get free key at: https://newsdata.io/
    baseUrl: 'https://newsdata.io/api/1',
    enabled: true,
    description: 'News with image_url field and category filters'
  },
  
  // GNews.io (free tier available)
  GNEWS: {
    key: null, // Get free key at: https://gnews.io/
    baseUrl: 'https://gnews.io/api/v4',
    enabled: true,
    description: 'Simple news API with image support'
  },
  
  // UK Carbon Intensity API (no key required)
  CARBON_INTENSITY: {
    baseUrl: 'https://api.carbonintensity.org.uk',
    enabled: true,
    description: 'Real-time UK electricity generation mix and carbon intensity'
  },
  
  // Open-Meteo Air Quality API (no key required)
  AIR_QUALITY: {
    baseUrl: 'https://air-quality-api.open-meteo.com/v1/air-quality',
    enabled: true,
    description: 'Air quality data for any location worldwide'
  },
  
  // OpenAQ API (requires free key)
  OPENAQ: {
    key: 'YOUR_KEY_HERE', // Get free key at: https://openaq.org/
    baseUrl: 'https://api.openaq.org/v3',
    enabled: false // Set to true when you have a valid key
  }
};

// Helper function to check if an API is enabled and has required keys
export function isApiEnabled(apiName) {
  const api = API_CONFIG[apiName];
  if (!api) return false;
  if (!api.enabled) return false;
  if (api.key && (api.key === 'YOUR_KEY_HERE' || api.key === 'test')) return false;
  return true;
}

// Helper function to get API URL with key if needed
export function getApiUrl(apiName, endpoint = '') {
  const api = API_CONFIG[apiName];
  if (!api) throw new Error(`API ${apiName} not configured`);
  
  let url = api.baseUrl;
  if (endpoint) {
    url += endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  }
  
  if (api.key && api.key !== 'YOUR_KEY_HERE' && api.key !== 'test') {
    const separator = url.includes('?') ? '&' : '?';
    // Different APIs use different parameter names
    if (apiName === 'CURRENTS') {
      url += `${separator}apiKey=${api.key}`;
    } else if (apiName === 'NEWSDATA') {
      url += `${separator}apikey=${api.key}`;
    } else if (apiName === 'GNEWS') {
      url += `${separator}token=${api.key}`;
    } else {
      url += `${separator}api-key=${api.key}`;
    }
  }
  
  return url;
}
