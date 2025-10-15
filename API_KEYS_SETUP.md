# API Keys Setup Guide

To get the most out of the news system, you can add free API keys for better news coverage.

## Free API Keys Available

### 1. The Guardian Open Platform
- **URL**: https://open-platform.theguardian.com/access/
- **Free Tier**: 5,000 requests/day
- **Setup**: 
  1. Sign up for free account
  2. Get your API key
  3. Update `scripts/api-config.js`:
     ```javascript
     GUARDIAN: {
       key: 'YOUR_ACTUAL_KEY_HERE',
       // ... rest of config
     }
     ```

### 2. Currents API
- **URL**: https://currentsapi.services/
- **Free Tier**: 600 requests/day
- **Setup**:
  1. Sign up for free account
  2. Get your API key
  3. Update `scripts/api-config.js`:
     ```javascript
     CURRENTS: {
       key: 'YOUR_ACTUAL_KEY_HERE',
       // ... rest of config
     }
     ```

### 3. NewsData.io
- **URL**: https://newsdata.io/
- **Free Tier**: 200 requests/day
- **Setup**:
  1. Sign up for free account
  2. Get your API key
  3. Update `scripts/api-config.js`:
     ```javascript
     NEWSDATA: {
       key: 'YOUR_ACTUAL_KEY_HERE',
       // ... rest of config
     }
     ```

### 4. GNews.io
- **URL**: https://gnews.io/
- **Free Tier**: 100 requests/day
- **Setup**:
  1. Sign up for free account
  2. Get your API key
  3. Update `scripts/api-config.js`:
     ```javascript
     GNEWS: {
       key: 'YOUR_ACTUAL_KEY_HERE',
       // ... rest of config
     }
     ```

## How It Works

The news system tries APIs in this order:
1. **Guardian** (if key provided)
2. **Currents** (if key provided)
3. **NewsData** (if key provided)
4. **GNews** (if key provided)
5. **Fallback news** (always works)

## Current Status

- ✅ **Guardian**: Demo mode (shows fallback)
- ⚠️ **Currents**: Needs API key
- ⚠️ **NewsData**: Needs API key
- ⚠️ **GNews**: Needs API key

## Testing

1. **Without API keys**: You'll see fallback news (3 sample articles)
2. **With API keys**: You'll see real news from the APIs
3. **Manual reload**: Click "Reload News" button to test

The system is designed to work perfectly even without any API keys!
