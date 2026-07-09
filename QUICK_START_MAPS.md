# 🗺️ Google Maps & Local News Integration - Quick Start Guide

## What's Been Set Up

✅ **Google Maps Heatmap Visualization** - Show support levels, campaign activity, and news coverage by region
✅ **NewsData.io Local News** - Real-time news ingestion from Indian news sources  
✅ **Campaign Route Optimizer** - Optimized travel paths with alternatives for campaign tours
✅ **Area Insights** - Regional metrics including sentiment, concerns, and recent events

---

## 🚀 Quick Start

### 1. Add Maps Component to Dashboard

```typescript
// src/app/dashboard/page.tsx
import { AreaHeatmapMap, AreaInsightsCard } from '@/components/maps';

export default function Dashboard() {
  const state = 'Punjab'; // From user selection
  
  return (
    <div className="space-y-6">
      <AreaHeatmapMap state={state} />
      <AreaInsightsCard state={state} />
    </div>
  );
}
```

### 2. Add Route Optimizer to Campaign Planning

```typescript
// src/app/dashboard/campaigns/page.tsx
import { CampaignRoutesOptimizer } from '@/components/maps';

export default function CampaignPlanning() {
  const state = 'Punjab';
  
  return (
    <div className="space-y-6">
      <h1>Campaign Route Planning</h1>
      <CampaignRoutesOptimizer state={state} />
    </div>
  );
}
```

### 3. Fetch Local News Programmatically

```typescript
// Fetch and display local news
const response = await fetch(
  '/api/v1/news/fetch-local?state=Punjab&limit=20',
  {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  }
);

const data = await response.json();
console.log(data.data.articles); // Array of news articles
```

---

## 📊 Available Endpoints

### Maps & Geography
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/geographies/heatmap/data` | GET | Heatmap visualization data |
| `/api/v1/geographies/area-insights` | GET | Regional metrics & sentiment |
| `/api/v1/geographies/campaign-routes` | GET | Route optimization with alternatives |
| `/api/v1/geographies/states/list` | GET | All Indian states for dropdown |

### News & Local Intelligence
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/news/fetch-local` | POST | Fetch news from NewsData.io |
| `/api/v1/news/ingest` | POST | Store news in MongoDB |
| `/api/v1/news/insights/:state` | GET | News sentiment & topics for area |
| `/api/v1/news/search` | GET | Search news by keywords |

---

## 🎨 Frontend Components

### AreaHeatmapMap
Shows support levels and campaign activity across regions with color-coded intensity.

```typescript
<AreaHeatmapMap 
  state="Punjab" 
  districtCity="Amritsar" 
/>
```

**Features:**
- Interactive Google Map
- Heatmap layer visualization
- Regional markers with info windows
- Activity intensity legend (Low/Medium/High/Critical)
- Automatic map bounds fitting

### CampaignRoutesOptimizer
Displays optimized campaign travel routes with multiple options.

```typescript
<CampaignRoutesOptimizer state="Punjab" />
```

**Features:**
- Primary route recommendation
- 2 alternative routes (avoid highways, tolls)
- Distance & duration estimates
- Road condition analysis
- Waypoint-by-waypoint navigation
- Campaign tips and best practices

### AreaInsightsCard
Shows comprehensive regional metrics and insights.

```typescript
<AreaInsightsCard 
  state="Punjab" 
  districtCity="Chandigarh" 
/>
```

**Features:**
- Support level progress bar
- Campaign activity tracker
- News activity level
- Volunteer count
- Sentiment indicator (positive/neutral/negative)
- Top local concerns
- Recent events feed

---

## 📍 Data Metrics Explained

### Support Level (0-100%)
- **0-25%**: Low presence or opposition dominant
- **25-50%**: Moderate support, growth opportunity
- **50-75%**: Strong support, consolidation needed
- **75-100%**: Dominant position, maintenance focus

### Campaign Activity
- Combines: candidate count, survey responses, events
- Higher = more grassroots activity

### News Activity Level
- Real-time count from NewsData.io
- Indicates media coverage intensity

### Sentiment
- **Positive** (✓): Public confidence high
- **Neutral** (−): Balanced perception
- **Negative** (✗): Public concerns high

### Top Concerns
Auto-extracted from local news:
- Infrastructure, Healthcare, Education
- Employment, Agriculture, Water, etc.

---

## 🔍 Example API Calls

### Get Heatmap Data
```bash
curl "http://localhost:4000/api/v1/geographies/heatmap/data?state=Punjab&districtCity=Amritsar"
```

### Fetch Local News
```bash
curl -X POST "http://localhost:4000/api/v1/news/fetch-local?state=Punjab&limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get Area Insights
```bash
curl "http://localhost:4000/api/v1/geographies/area-insights?state=Punjab"
```

### Get Campaign Routes
```bash
curl "http://localhost:4000/api/v1/geographies/campaign-routes?state=Punjab"
```

### Search News
```bash
curl "http://localhost:4000/api/v1/news/search?keywords=elections,infrastructure"
```

---

## ⚙️ Configuration

### Environment Variables
```env
# Google Maps (for visualization)
GOOGLE_MAPS_API_KEY=AIzaSyAZK3eISDZwUMB5q-FnASdw5mmKjtJ6d2Y

# NewsData.io (for local news)
NEWSDATA_API_KEY=pub_aeb5ccf6500345d29fc814ccedb1bc30
NEWSDATA_BASE_URL=https://newsdata.io/api/1
```

### Backend Requirements
- Node.js 20+
- MongoDB (for news storage)
- Redis (optional, for caching)

### Frontend Requirements
- React 18+
- Next.js 14+
- TailwindCSS (for styling)
- lucide-react (for icons)

---

## 🎯 Use Cases

### 1. Campaign Dashboard
Show real-time area analytics with heatmap, insights, and recent news.

### 2. Regional Strategy
Use insights to identify high-concern areas and allocate resources.

### 3. Travel Planning
Optimize campaign tour routes with traffic and difficulty analysis.

### 4. Media Monitoring
Track local news coverage and sentiment by region in real-time.

### 5. Competitor Analysis
Compare support levels across competing candidates in a state.

---

## 📈 Performance Notes

- Heatmap refreshes every API call (or cache on client)
- NewsData.io: 200 requests/day limit (free tier)
- Google Maps: 25,000 requests/day (free tier)
- MongoDB queries optimized with geographic indexes
- All responses include proper error handling

---

## 🐛 Troubleshooting

### Heatmap not showing
- Check if Google Maps API key is valid
- Verify `GOOGLE_MAPS_API_KEY` in `.env`
- Check browser console for JavaScript errors
- Ensure Google Maps script loaded: `window.google` exists

### No news articles appearing
- Verify `NEWSDATA_API_KEY` is set
- Check daily API quota (200/day limit)
- Try different keywords
- Check backend logs for API errors

### Area metrics showing as 0
- Ensure MongoDB has candidate/news data
- Run news ingestion endpoint: `POST /api/v1/news/ingest`
- Check if state name matches exactly (case-insensitive but must be valid)

### Routes not optimizing
- Verify state has candidate locations
- Check if coordinates are valid
- Google Maps API might need activation for Directions API

---

## 📚 Documentation

See `MAPS_AND_NEWS_API.md` for complete API documentation with all parameters and response formats.

---

## 🎉 Ready to Deploy!

Everything is set up and tested. The backend is running on `http://localhost:4000` with:
- ✅ Google Maps integration ready
- ✅ NewsData.io news API active
- ✅ Route optimization engine running
- ✅ Area insights calculation active
- ✅ Frontend components imported and ready to use

Start using the components in your dashboard! 🚀
