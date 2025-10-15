# EcoQuest - Energy Education Platform

A comprehensive educational website focused on UN Sustainable Development Goal 7: Affordable and Clean Energy. Built with vanilla HTML, CSS, JavaScript, and Bootstrap 5.3.x.

## 🌱 Overview

EcoQuest is an interactive platform that helps users learn about energy efficiency, calculate their carbon footprint, compete with others, and play educational games. The platform is designed to make energy education fun and engaging while supporting real-world behavior change.

## 🚀 Features

### Core Functionality
- **Carbon Footprint Calculator**: Multi-step wizard to calculate personal CO₂ emissions
- **Interactive Games**: Three educational games (Trivia, Matchmaker, Builder)
- **Leaderboard**: Competitive rankings with insights and analytics
- **User Authentication**: Client-side account management with localStorage
- **Profile Management**: User settings, stats, and achievement tracking

### Educational Content
- **SDG 7 Information**: Comprehensive coverage of UN Sustainable Development Goal 7
- **Energy-Saving Tips**: Science-backed recommendations for reducing energy use
- **Resource Library**: Guides, checklists, and external resources
- **Green News Widget**: Real-time energy and sustainability news

### Technical Features
- **Responsive Design**: Mobile-first approach with Bootstrap 5.3.x
- **SVG Charts**: Custom lightweight charting without external libraries
- **Local Storage**: Complete offline functionality after initial load
- **Modular JavaScript**: Clean, maintainable code structure
- **Accessibility**: WCAG 2.1 AA compliant design

## 📁 Project Structure

```
/
├── index.html              # Homepage with hero and news
├── learn.html              # Educational content and tips
├── calculator.html         # Carbon footprint calculator
├── leaderboard.html        # Rankings and competition
├── games.html              # Game launcher page
├── resources.html          # SDG 7 resources and guides
├── auth.html               # Sign up/sign in page
├── profile.html            # User profile and settings
├── styles/
│   ├── theme.css           # CSS variables and theme
│   └── main.css            # Main styles and overrides
├── scripts/
│   ├── main.js             # Core functionality
│   ├── storage.js          # localStorage utilities
│   ├── auth.js             # Authentication system
│   ├── carbon.js           # Carbon calculation logic
│   ├── leaderboard.js      # Rankings and insights
│   ├── news.js             # News widget functionality
│   ├── games.js            # Game management
│   ├── game-trivia.js      # Energy Trivia Blitz game
│   ├── game-matchmaker.js  # Appliance Matchmaker game
│   ├── game-builder.js     # Watt-Wise Builder game
│   ├── charts.js           # SVG charting utilities
│   └── profile.js          # Profile management
├── data/
│   ├── seed-users.json     # Demo user data
│   └── sdg7-tips.json      # Energy-saving tips library
└── README.md               # This file
```

## 🎮 Games

### 1. Energy Trivia Blitz
- **Type**: Timed multiple-choice quiz
- **Duration**: 60 seconds
- **Content**: 10 questions about renewable energy and efficiency
- **Scoring**: 10 points per correct answer + time bonus

### 2. Appliance Matchmaker
- **Type**: Drag-and-drop matching game
- **Duration**: 5 minutes
- **Content**: Match energy-saving practices with appliances
- **Scoring**: Based on accuracy and speed

### 3. Watt-Wise Builder
- **Type**: Strategy/building game
- **Duration**: 5-10 minutes
- **Content**: Design energy-efficient home within budget
- **Scoring**: Based on CO₂ savings and ROI

## 🧮 Carbon Calculator

The calculator uses scientifically-backed emission factors to calculate personal carbon footprints across:

- **Energy**: Electricity, natural gas, heating oil, propane
- **Transportation**: Car miles (gas/hybrid/EV), public transit, flights
- **Lifestyle**: Diet choices, recycling practices
- **Results**: Total CO₂ emissions, category breakdown, personalized tips

## 🏆 Leaderboard System

- **Rankings**: Based on average CO₂ emissions (lower is better)
- **Filters**: Last 7 days, 30 days, all time
- **Insights**: Community statistics and trends
- **Privacy**: Optional privacy mode for sensitive users

## 🎨 Design System

### Color Palette
- **Brand Green**: #00a870
- **Mint**: #d9f2ea
- **Teal**: #00897b
- **Ink**: #0f172a
- **Background**: #f7fff9

### Typography
- **Font**: Segoe UI, system fonts
- **Hierarchy**: Clear heading structure with proper contrast
- **Accessibility**: WCAG 2.1 AA compliant

## 🔧 Technical Stack

- **HTML5**: Semantic markup with accessibility features
- **CSS3**: Custom properties, flexbox, grid, animations
- **JavaScript ES6+**: Modules, async/await, modern syntax
- **Bootstrap 5.3.x**: CDN-based UI framework
- **Bootstrap Icons**: Icon library
- **Web APIs**: localStorage, Web Crypto, Fetch API

## 🚀 Getting Started

1. **Clone or download** the project files
2. **Open** `index.html` in a modern web browser
3. **Start exploring** - no build process required!

### Local Development Server (Optional)
For best experience, serve files through a local server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx serve .

# Using PHP
php -S localhost:8000
```

Then visit `http://localhost:8000`

## 📱 Browser Support

- **Chrome**: 90+
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

## 🔒 Data Privacy

- **Local Storage**: All user data stored locally in browser
- **No Tracking**: No analytics or external tracking
- **Export/Import**: Users can export their data as JSON
- **Account Deletion**: Complete data removal option

## 🎯 SDG 7 Alignment

The platform directly supports UN Sustainable Development Goal 7 through:

- **7.1 Universal Access**: Educational content about energy access
- **7.2 Renewable Energy**: Information about clean energy options
- **7.3 Energy Efficiency**: Practical tips and tools for efficiency

## 🤝 Contributing

This is an educational project. Feel free to:
- Fork and modify for learning purposes
- Report issues or suggest improvements
- Use as inspiration for similar projects

## 📄 License

Educational use only. Please respect the UN Global Goals and use responsibly.

## 🙏 Acknowledgments

- **UN Global Goals**: For SDG 7 framework and targets
- **Bootstrap Team**: For the excellent UI framework
- **EPA**: For emission factors and energy data
- **Energy Star**: For appliance efficiency standards

---

**EcoQuest** - Making energy education fun and engaging! 🌱⚡
