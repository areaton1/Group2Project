# API Integration Guide for EcoQuest

This document explains how to set up and use the external APIs integrated into EcoQuest.

## Available APIs

### 1. UK Carbon Intensity API (No Key Required) ✅
- **Purpose**: Shows current UK electricity generation mix and carbon intensity
- **Features**: 
  - Real-time generation data (wind, solar, gas, etc.)
  - Current carbon intensity (gCO₂/kWh)
  - Forecast data
- **Status**: Enabled by default
- **Usage**: Automatically loads on leaderboard page

### 2. Open-Meteo Air Quality API (No Key Required) ✅
- **Purpose**: Shows local air quality data
- **Features**:
  - US AQI (Air Quality Index)
  - Location-based data
  - Real-time measurements
- **Status**: Enabled by default
- **Usage**: Requests location permission, falls back to London if denied

### 3. The Guardian Open Platform (Free Key Required) 🔑
- **Purpose**: Latest energy and environment news
- **Features**:
  - Latest headlines
  - Environment section articles
  - Energy efficiency news
- **Status**: Disabled by default (requires API key)
- **Setup**: Get free key at https://open-platform.theguardian.com/access/

### 4. OpenAQ API (Free Key Required) 🔑
- **Purpose**: Historical air quality data
- **Features**:
  - Historical measurements
  - City trend data
  - Global coverage
- **Status**: Disabled by default (requires API key)
- **Setup**: Get free key at https://openaq.org/

## Configuration

### Enable/Disable APIs
Edit `scripts/api-config.js`:

```javascript
export const API_CONFIG = {
  GUARDIAN: {
    key: 'your-actual-key-here',
    enabled: true  // Set to true to enable
  },
  CARBON_INTENSITY: {
    enabled: true  // Already enabled
  },
  AIR_QUALITY: {
    enabled: true  // Already enabled
  }
};
```

### Getting API Keys

#### The Guardian Open Platform
1. Visit https://open-platform.theguardian.com/access/
2. Sign up for a free account
3. Create a new API key
4. Copy the key to `scripts/api-config.js`

#### OpenAQ
1. Visit https://openaq.org/
2. Sign up for a free account
3. Generate an API key
4. Copy the key to `scripts/api-config.js`

## Features Added

### Leaderboard Enhancements
- **UK Grid Context Banner**: Shows current generation mix and carbon intensity
- **Enhanced Top Category**: Displays actual UK grid data instead of static text
- **Air Quality Badge**: Shows local AQI with color-coded categories
- **News Headline**: Latest energy news in the header (if Guardian API enabled)

### Data Sources
- **Real-time UK Grid Data**: From National Grid ESO
- **Air Quality**: From Open-Meteo (global coverage)
- **News**: From The Guardian (environment section)

## Privacy & Security

- **No Personal Data**: APIs only use location for air quality (optional)
- **Client-side Only**: All API calls happen in the browser
- **CORS-friendly**: All APIs support browser requests
- **Fallback Data**: Static content loads if APIs fail

## Troubleshooting

### APIs Not Loading
1. Check browser console for errors
2. Verify API keys are correct
3. Check if APIs are enabled in `api-config.js`
4. Ensure internet connection is working

### Location Permission Denied
- Air quality will fallback to London data
- No impact on other features

### CORS Errors
- All integrated APIs support CORS
- If you see CORS errors, check the API status

## Development

### Adding New APIs
1. Add configuration to `API_CONFIG` in `api-config.js`
2. Add helper functions to `leaderboard.js`
3. Update `loadExternalData()` method
4. Add appropriate error handling

### Testing
- APIs work in development and production
- No build step required
- Test with different API key configurations
