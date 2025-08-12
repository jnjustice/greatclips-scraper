# Great Clips Offer Scraper

A TypeScript scraper that automatically finds and validates Great Clips coupon offers from their Sparkfly platform. This tool searches for active offers, checks their status, and exports the data in multiple formats.

## Features

- 🔍 **Multi-source discovery**: Searches Google, DuckDuckGo, and Great Clips main site for offer URLs
- ✅ **Smart validation**: Accurately detects active vs expired/suspended offers
- 📊 **Detailed reporting**: Shows comprehensive status information for each offer
- 💾 **Multiple export formats**: Saves data as JSON files ready for integration
- 🚀 **Rate limiting**: Respectful scraping with built-in delays
- 🛡️ **Error handling**: Robust error handling and fallback mechanisms

## Prerequisites

- [Bun](https://bun.sh/) runtime installed on your system
- Internet connection for web scraping

## Installation

1. **Clone or download the project files**:
   ```bash
   mkdir greatclips-scraper
   cd greatclips-scraper
   ```

2. **Create the required files**:
   - Copy `scraper.ts` (the main scraper code)
   - Copy `package.json` (project configuration)

3. **Install dependencies**:
   ```bash
   bun install
   ```

## Usage

Run the scraper with:
```bash
bun start
```

Or for development with auto-reload:
```bash
bun run dev
```

## Understanding the Output

### Progress Indicators

During scraping, you'll see progress like this:
```
[1/21] ✅ DIGITAL_N2B_5OFF_2025 ($5.00 off) [R:false, S:true, D:true, E:0]
```

**Status Icons:**
- ✅ = Active offer
- ⏰ = Expired offer  
- ❌ = Suspended/Not found

**Debug Info (shown for first 5 offers):**
- `R:false` = **Redeem button visible**: false (button exists but may be hidden)
- `S:true` = **Save for later available**: true (email save option works)
- `D:true` = **Description present**: true (has real offer description)
- `E:0` = **Error elements visible**: 0 (no error messages showing)

### Offer Status Detection

The scraper determines offer status based on:

**✅ Active Offers:**
- Save for Later functionality is available
- Description contains real offer details (not placeholders)
- No visible error messages
- Expiration date is in the future (if detectable)

**⏰ Expired Offers:**
- Page shows "We're sorry! This offer has ended."
- Expiration date is clearly in the past

**❌ Suspended/Invalid Offers:**
- Error messages are visible on the page
- No redemption options available
- Description contains placeholder text like `{{offer_value}}`
- 404 Not Found errors

### Sample Terminal Output

```
🎯 Great Clips Offer Scraper Starting...

🔍 Searching Google for recent offers: https://www.google.com/search?q=site:offers.greatclips.com&tbs=qdr:m&num=100

📋 Found 0 potential offer URLs from Google

🔄 Google returned few results, trying alternative sources...
🔄 Trying alternative search methods...

⚠️  No URLs found, using fallback known offers...

📋 Total unique URLs to check: 21

🚀 Starting to scrape 21 offer URLs...
Checking: https://offers.greatclips.com/lXT4kCm
[1/21] ✅ DIGITAL_N2B_5OFF_2025 ($5.00 off) [R:false, S:true, D:true, E:0]
Checking: https://offers.greatclips.com/UrPthgH
[2/21] ✅ DIGITAL_N2B_5OFF_2025 ($5.00 off) [R:false, S:true, D:true, E:0]
...

📊 Scraping Results Summary:
✅ Active offers: 21
⏰ Expired offers: 0
🚫 Suspended offers: 0
❌ Not found: 0
📄 Total checked: 21

🎯 Active Offers Found:
==================================================

1. DIGITAL_N2B_5OFF_2025
   🔗 URL: https://offers.greatclips.com/lXT4kCm
   💰 Price: $5.00 off
   📍 Location: US area Great Clips salons
   📅 Expires: Check offer details
   📝 Description: Get a great haircut for $5.00 off only at participating US area Great Clips salons...

💾 Results saved to:
- offers-raw-2025-08-12.json (all results)
- offers-active-2025-08-12.json (active offers only)
- coupons-format-2025-08-12.json (ready for coupons.ts)

✨ Scraping completed!
```

## Output Files

The scraper generates three JSON files:

### 1. `offers-raw-YYYY-MM-DD.json`
Complete data for all scraped offers including debug information:
```json
{
  "id": "lXT4kCm",
  "url": "https://offers.greatclips.com/lXT4kCm",
  "title": "DIGITAL_N2B_5OFF_2025",
  "description": "Get a great haircut for $5.00 off...",
  "price": "$5.00 off",
  "location": "US area Great Clips salons",
  "expires": "Check offer details",
  "status": "active",
  "debugInfo": {
    "hasRedeemButton": true,
    "redeemButtonVisible": false,
    "hasSaveForLater": true,
    "hasDescription": true,
    "errorElementsVisible": []
  }
}
```

### 2. `offers-active-YYYY-MM-DD.json`
Only active offers, cleaned data without debug info.

### 3. `coupons-format-YYYY-MM-DD.json`
Ready-to-use format for integration:
```json
[{
  "US": [
    {
      "URL": "https://offers.greatclips.com/lXT4kCm",
      "Location": "US area Great Clips salons",
      "Price": "$5.00 off",
      "Expires": "Check offer details"
    }
  ],
  "CA": []
}]
```

## How It Works

1. **Discovery Phase**: 
   - Searches Google for recent offers
   - Falls back to DuckDuckGo and Great Clips main site
   - Uses known offer patterns as final fallback

2. **Validation Phase**:
   - Fetches each offer page
   - Analyzes page elements to determine status
   - Extracts offer details (price, location, expiration)

3. **Export Phase**:
   - Categorizes offers by status
   - Generates multiple output formats
   - Saves timestamped files

## Known Issues & Improvements Needed

- **Expiration Date Detection**: Some offers show past dates but may still be active. The scraper needs better logic to detect truly expired offers that show "This offer has ended" messages.
- **Google Search Rate Limiting**: Google may block requests, causing fallback to known patterns.
- **Regional Offers**: Some offers are location-specific and may not be valid everywhere.

## Customization

You can modify the fallback offer IDs in `getFallbackOfferIds()` method to include more recent patterns, or adjust the search time range in the `searchGoogleForOffers()` method.

## Rate Limiting

The scraper includes respectful rate limiting:
- 1 second delay between offer requests
- 2 second delay for search engine requests
- User-Agent rotation for better compatibility

## Contributing

Feel free to submit issues or pull requests to improve the scraper's accuracy and functionality.