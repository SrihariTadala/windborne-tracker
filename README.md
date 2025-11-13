# 🎈 Windborne Balloon Constellation Tracker

An interactive real-time visualization combining Windborne Systems' global balloon constellation data with meteorological information to show how weather balloons navigate atmospheric wind patterns.

## 🎯 What This Does

1. **Fetches live balloon data** from Windborne's API (24 hours of position history)
2. **Integrates weather data** from Open-Meteo API (temperature, wind speed/direction)
3. **Visualizes trajectories** on an interactive map with altitude-based coloring
4. **Updates dynamically** every 5 minutes with the latest constellation state

## 🔧 Technical Implementation

### Robust Data Fetching
- Handles undocumented/corrupted API responses gracefully
- Tries multiple field name variations (`lat`/`latitude`/`y`, etc.)
- Validates coordinates and filters invalid data
- Groups balloon positions by ID to create trajectory lines

### Weather Integration
- Uses Open-Meteo API (no auth required, high-resolution data)
- Correlates wind patterns with balloon movement
- Shows how balloons drift with atmospheric currents

### Tech Stack
- **React 18** with hooks for state management
- **Leaflet/React-Leaflet** for interactive mapping
- **Vite** for fast development and optimized builds
- **Open-Meteo API** for weather data

## 🚀 Quick Start

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Runs on http://localhost:3000

### Build for Production
```bash
npm run build
```
Creates optimized build in `dist/` directory

## 📦 Deployment Options

### Option 1: Vercel (Recommended - Easiest)
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project" → Import your repo
4. Framework: Vite
5. Deploy!

Your URL: `https://your-project.vercel.app`

### Option 2: Netlify
1. Push code to GitHub
2. Go to [netlify.com](https://netlify.com)
3. "Add new site" → Import from Git
4. Build command: `npm run build`
5. Publish directory: `dist`
6. Deploy!

### Option 3: GitHub Pages
```bash
npm install --save-dev gh-pages

# Add to package.json scripts:
# "predeploy": "npm run build",
# "deploy": "gh-pages -d dist"

# Add to vite.config.js:
# base: '/windborne-balloon-tracker/'

npm run deploy
```

Your URL: `https://yourusername.github.io/windborne-balloon-tracker/`

### Option 4: Railway
1. Push to GitHub
2. Go to [railway.app](https://railway.app)
3. "New Project" → Deploy from GitHub
4. Add build command: `npm run build`
5. Add start command: `npm run preview`

## 🎨 Why Open-Meteo API?

I chose Open-Meteo because:

1. **No API key required** - eliminates authentication complexity
2. **High-resolution data** - precise wind speed/direction at balloon positions
3. **Direct relevance** - weather data is core to understanding balloon navigation
4. **Real-time updates** - matches Windborne's live data philosophy
5. **Demonstrates domain knowledge** - shows understanding of Windborne's weather forecasting mission

The combination reveals how balloons leverage atmospheric wind patterns for navigation, directly supporting Windborne's goal of building a "planetary nervous system" for weather prediction.

## 📝 Application Submission

Once deployed, submit via:

```bash
curl -X POST https://windbornesystems.com/career_applications.json \
  -H "Content-Type: application/json" \
  -d '{
    "career_application": {
      "name": "Your Name",
      "email": "your.email@example.com",
      "role": "Junior Web Developer",
      "notes": "I chose Open-Meteo API because it provides real-time, high-resolution weather data (wind speed, direction, temperature) that directly correlates with balloon movement patterns - essential for understanding how Windborne'\''s balloons navigate atmospheric currents. [YOUR COLLABORATION SENTENCE]",
      "submission_url": "https://your-deployed-app.vercel.app",
      "portfolio_url": "https://your-proudest-project.com",
      "resume_url": "https://your-resume-link.pdf"
    }
  }'
```

## 🌟 Features Highlights

- **Real-time tracking** of global balloon constellation
- **Trajectory visualization** showing 6/12/24 hour history
- **Weather correlation** showing wind patterns at balloon locations  
- **Altitude color-coding** for easy visual parsing
- **Responsive design** works on mobile and desktop
- **Auto-refresh** keeps data current
- **Robust error handling** gracefully manages API inconsistencies

## 📊 Data Processing

The app handles Windborne's "undocumented and sometimes corrupted" API by:
- Testing multiple potential field names for each data point
- Validating coordinate ranges (-90 to 90° lat, -180 to 180° lon)
- Filtering NaN and invalid values
- Continuing on errors rather than crashing
- Providing useful statistics even with partial data

## 🧪 Local Testing

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# In browser, open http://localhost:3000
# You should see the map load with balloon positions
```

## 🎯 Next Steps

1. **Deploy** to your preferred platform (Vercel recommended)
2. **Test** the live URL thoroughly
3. **Update** the application submission with your URLs
4. **Submit** via the POST request
5. **Wait** for response (usually 1-7 days!)

---

Built with 💙 for Windborne Systems - helping build a planetary nervous system for weather prediction.
