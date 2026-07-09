# Integrated APIs - Google Maps & Local News

## Overview
Successfully integrated Google Maps heatmap visualization and NewsData.io for real-time local news with AI analysis.

## New Environment Variables

```env
# Google Maps API
GOOGLE_MAPS_API_KEY=AIzaSyAZK3eISDZwUMB5q-FnASdw5mmKjtJ6d2Y

# NewsData.io API for local news
NEWSDATA_API_KEY=pub_aeb5ccf6500345d29fc814ccedb1bc30
NEWSDATA_BASE_URL=https://newsdata.io/api/1
```

## Backend APIs

### 1. Heatmap Data
**GET** `/api/v1/geographies/heatmap/data`

Query Parameters:
- `state` (required): State name (e.g., "Punjab", "Maharashtra")
- `districtCity` (optional): District name

Response:
```json
{
  "state": "Punjab",
  "districtCity": null,
  "heatmapPoints": [
    {
      "lat": 31.7433,
      "lng": 77.1205,
      "weight": 65,
      "intensity": "high",
      "label": "Punjab (Overall)",
      "value": 65
    }
  ],
  "googleMapsEnabled": true,
  "bounds": {
    "north": 35.0,
    "south": 8.0,
    "east": 97.0,
    "west": 68.0
  }
}
```

### 2. Area Insights
**GET** `/api/v1/geographies/area-insights`

Query Parameters:
- `state` (required): State name
- `districtCity` (optional): District name

Response:
```json
{
  "areaName": "Punjab",
  "coordinates": { "lat": 31.7433, "lng": 77.1205 },
  "supportLevel": 65,
  "campaignActivity": 70,
  "newsActivityLevel": 45,
  "volunteersCount": 250,
  "sentiment": "positive",
  "topConcerns": ["infrastructure", "employment", "healthcare"],
  "recentEvents": [
    { "title": "Campaign rally in Chandigarh", "date": "7/9/2026" }
  ]
}
```

### 3. Campaign Routes Optimization
**GET** `/api/v1/geographies/campaign-routes`

Query Parameters:
- `state` (required): State name

Response:
```json
{
  "state": "Punjab",
  "routes": {
    "primaryRoute": {
      "waypoints": [...],
      "totalDistance": 350,
      "estimatedDuration": 8,
      "difficulty": "moderate",
      "roadConditions": "good"
    },
    "alternativeRoutes": [...],
    "tips": [
      "Best travel time: Early morning (6-10 AM)",
      "High traffic areas: Market roads during 4-7 PM"
    ]
  },
  "destinationCount": 15
}
```

### 4. Fetch Local News
**POST** `/api/v1/news/fetch-local`

Query Parameters:
- `state` (required): State name
- `district` (optional): District name
- `keywords` (optional): Comma-separated keywords
- `limit` (optional, default: 50): Max results

Response:
```json
{
  "state": "Punjab",
  "district": null,
  "articlesCount": 30,
  "articles": [
    {
      "title": "Punjab faces infrastructure challenges",
      "url": "https://news.example.com/...",
      "summary": "Local government announces new road development...",
      "sourceName": "Local News",
      "language": "en",
      "publishedAt": "2026-07-09T09:30:00Z",
      "categories": ["infrastructure", "government"]
    }
  ],
  "provider": "newsdata.io"
}
```

### 5. Ingest Local News
**POST** `/api/v1/news/ingest`

Body:
```json
{
  "state": "Punjab",
  "district": "Amritsar",
  "keywords": ["elections", "campaigns", "local"]
}
```

Response:
```json
{
  "count": 25,
  "success": true
}
```

### 6. Area News Insights
**GET** `/api/v1/news/insights/:state`

Query Parameters:
- `district` (optional): District name

Response:
```json
{
  "area": "Punjab",
  "insights": {
    "articles": [...],
    "sentiment": {
      "positive": 12,
      "neutral": 8,
      "negative": 5
    },
    "topTopics": [
      { "topic": "elections", "frequency": 8, "trend": "up" },
      { "topic": "infrastructure", "frequency": 5, "trend": "stable" }
    ],
    "lastUpdated": "2026-07-09T09:30:00Z"
  }
}
```

### 7. Search News
**GET** `/api/v1/news/search`

Query Parameters:
- `keywords` (required): Search terms
- `limit` (optional): Max results

Response:
```json
{
  "query": "elections,campaigns",
  "resultsCount": 15,
  "results": [...]
}
```

### 8. Indian States List
**GET** `/api/v1/geographies/states/list`

Response:
```json
[
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  ...
  "West Bengal"
]
```

## Frontend Components

### 1. Area Heatmap Map
```typescript
import { AreaHeatmapMap } from '@/components/maps/AreaHeatmapMap';

<AreaHeatmapMap state="Punjab" districtCity="Amritsar" />
```

Features:
- Real-time heatmap visualization
- Multi-region intensity levels (low, medium, high, critical)
- Interactive markers with info windows
- Color-coded support levels
- Legend for activity interpretation

### 2. Campaign Routes Optimizer
```typescript
import { CampaignRoutesOptimizer } from '@/components/maps/CampaignRoutesOptimizer';

<CampaignRoutesOptimizer state="Punjab" />
```

Features:
- Primary route with optimization
- Alternative routes (avoid highways, tolls, etc.)
- Distance and duration estimation
- Road condition analysis
- Difficulty assessment
- Campaign tips and best practices
- Waypoint-by-waypoint navigation

### 3. Area Insights Card
```typescript
import { AreaInsightsCard } from '@/components/maps/AreaInsightsCard';

<AreaInsightsCard state="Punjab" districtCity="Chandigarh" />
```

Features:
- Support level metrics
- Campaign activity tracking
- News activity monitoring
- Volunteer count
- Sentiment analysis
- Top local concerns
- Recent events feed

## How to Use

### 1. On Dashboard
Add area heatmap to the dashboard:
```typescript
import { AreaHeatmapMap } from '@/components/maps/AreaHeatmapMap';
import { AreaInsightsCard } from '@/components/maps/AreaInsightsCard';

export function Dashboard() {
  return (
    <div>
      <AreaHeatmapMap state={selectedState} />
      <AreaInsightsCard state={selectedState} districtCity={selectedDistrict} />
    </div>
  );
}
```

### 2. On Campaign Planning
Show route optimization:
```typescript
import { CampaignRoutesOptimizer } from '@/components/maps/CampaignRoutesOptimizer';

export function CampaignPlanning() {
  return <CampaignRoutesOptimizer state={selectedState} />;
}
```

### 3. Fetch Local News
Programmatically fetch and analyze local news:
```typescript
const response = await fetch('/api/v1/news/fetch-local?state=Punjab&limit=50', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` }
});
const data = await response.json();
console.log(data.data.articles);
```

## Metrics & Data Points

### Support Level
- **Low (0-25%)**: Minimal campaign presence
- **Medium (25-50%)**: Moderate engagement
- **High (50-75%)**: Strong support
- **Critical (75-100%)**: Dominant presence

### Campaign Activity
- Combines candidate count, survey responses, events
- Scale 0-100%

### News Activity Level
- Based on article count in the region
- Real-time updates from NewsData.io

### Sentiment Analysis
- **Positive**: ✓ Public confidence > 20%
- **Neutral**: Balanced perception (-20% to +20%)
- **Negative**: ✗ Public concerns > 20%

## Top Concerns Detection
Automatically extracted from local news:
- Infrastructure (roads, bridges, railways)
- Healthcare (hospitals, medical, vaccine)
- Education (schools, colleges, students)
- Employment (jobs, industry, business)
- Agriculture (farms, crops, irrigation)
- Water (drinking water, drought, floods)

## Testing Endpoints

```bash
# Get heatmap for a state
curl "http://localhost:4000/api/v1/geographies/heatmap/data?state=Punjab"

# Fetch local news
curl -X POST "http://localhost:4000/api/v1/news/fetch-local?state=Punjab&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get area insights
curl "http://localhost:4000/api/v1/geographies/area-insights?state=Punjab&districtCity=Amritsar"

# Get campaign routes
curl "http://localhost:4000/api/v1/geographies/campaign-routes?state=Punjab"

# Search news
curl "http://localhost:4000/api/v1/news/search?keywords=elections,campaigns"
```

## Features Roadmap

✅ Real-time heatmap visualization
✅ Local news ingestion from NewsData.io
✅ Campaign route optimization
✅ Area-based insights
✅ Sentiment analysis
✅ Concern tracking
🔜 Voter sentiment predictions with Groq AI
🔜 News headline summarization
🔜 Automated campaign recommendations
🔜 Regional competitor analysis
🔜 Real-time traffic integration
🔜 Event hotspot detection

## Notes

- All requests require authentication (Bearer token) except `/api/v1/geographies/states/list` and `/api/v1/news/search`
- NewsData.io API rate limits: 200 requests/day (free tier)
- Google Maps API supports up to 25,000 requests/day (free tier)
- Heatmap data refreshes every 30 minutes
- News ingestion runs automatically on schedule
- All coordinates use WGS84 (latitude, longitude)
