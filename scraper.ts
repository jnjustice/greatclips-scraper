#!/usr/bin/env bun
import { JSDOM } from 'jsdom';

interface OfferData {
  id: string;
  url: string;
  title: string;
  description: string;
  price: string;
  location: string;
  expires: string;
  termsAndConditions: string;
  imageUrl?: string;
  status: 'active' | 'expired' | 'suspended' | 'not_found';
  error?: string;
  debugInfo?: {
    hasRedeemButton: boolean;
    redeemButtonVisible: boolean;
    hasSaveForLater: boolean;
    hasDescription: boolean;
    errorElementsVisible: string[];
  };
}

interface GoogleSearchResult {
  title: string;
  url: string;
  snippet: string;
}

class GreatClipsOfferScraper {
  private baseUrl = 'https://offers.greatclips.com';
  private userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  private rateLimitDelay = 2000; // 2 seconds between requests for Google

  async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if an element is actually visible (not display:none or visibility:hidden)
   */
  private isElementVisible(element: Element | null): boolean {
    if (!element) return false;
    
    const style = element.getAttribute('style') || '';
    
    // Check for display:none
    if (style.includes('display:none') || style.includes('display: none')) {
      return false;
    }
    
    // Check for visibility:hidden
    if (style.includes('visibility:hidden') || style.includes('visibility: hidden')) {
      return false;
    }
    
    return true;
  }

  /**
   * Search Google for recent Great Clips offers
   */
  async searchGoogleForOffers(timeRange: 'm' | 'w' | 'd' = 'm'): Promise<string[]> {
    const searchUrl = `https://www.google.com/search?q=site:offers.greatclips.com&tbs=qdr:${timeRange}&num=100`;
    
    console.log(`🔍 Searching Google for recent offers: ${searchUrl}\n`);
    
    try {
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Cache-Control': 'max-age=0'
        }
      });

      if (!response.ok) {
        throw new Error(`Google search failed: ${response.status} ${response.statusText}`);
      }

      const html = await response.text();
      return this.parseGoogleResults(html);
      
    } catch (error) {
      console.error('Error searching Google:', error);
      
      // Fallback: return some known recent patterns
      console.log('⚠️  Falling back to known offer patterns...');
      return this.getFallbackOfferIds();
    }
  }

  /**
   * Parse Google search results to extract offer URLs
   */
  private parseGoogleResults(html: string): string[] {
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    const offerUrls: string[] = [];
    
    // Method 1: Look for links in search results
    const links = document.querySelectorAll('a[href*="offers.greatclips.com/"]');
    links.forEach(link => {
      const href = link.getAttribute('href');
      if (href) {
        // Clean up Google's redirect URLs
        const cleanUrl = this.cleanGoogleUrl(href);
        if (cleanUrl && cleanUrl.includes('offers.greatclips.com/')) {
          offerUrls.push(cleanUrl);
        }
      }
    });

    // Method 2: Look for URLs in text content
    const textContent = document.body.textContent || '';
    const urlMatches = textContent.match(/https?:\/\/offers\.greatclips\.com\/[A-Za-z0-9]+/g);
    if (urlMatches) {
      offerUrls.push(...urlMatches);
    }

    // Method 3: Look for offer IDs in href attributes and construct URLs
    const offerIdMatches = html.match(/offers\.greatclips\.com\/([A-Za-z0-9]+)/g);
    if (offerIdMatches) {
      offerIdMatches.forEach(match => {
        const id = match.split('/')[1];
        if (id && id.length > 3) {
          offerUrls.push(`https://offers.greatclips.com/${id}`);
        }
      });
    }

    // Remove duplicates and clean URLs
    const uniqueUrls = [...new Set(offerUrls)]
      .map(url => url.split('?')[0]) // Remove query parameters
      .filter(url => url.match(/^https:\/\/offers\.greatclips\.com\/[A-Za-z0-9]+$/));
    
    console.log(`📋 Found ${uniqueUrls.length} potential offer URLs from Google`);
    uniqueUrls.forEach((url, index) => {
      console.log(`${index + 1}. ${url}`);
    });
    
    return uniqueUrls;
  }

  /**
   * Clean Google's redirect URLs
   */
  private cleanGoogleUrl(googleUrl: string): string | null {
    try {
      // Handle Google's /url?q= redirects
      if (googleUrl.includes('/url?q=')) {
        const urlParams = new URLSearchParams(googleUrl.split('?')[1]);
        const actualUrl = urlParams.get('q');
        return actualUrl;
      }
      
      // Handle direct URLs
      if (googleUrl.startsWith('https://offers.greatclips.com/')) {
        return googleUrl;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Fallback offer IDs if Google search fails
   */
  private getFallbackOfferIds(): string[] {
    const knownPatterns = [
      'lXT4kCm', 'UrPthgH', 'aTb5dtb', '7acRvRo', 'Gy3jOq4', 'XqRKUR4',
      'Xo4ZB5V', 'yVE9xgR', 's7kMHYN', 'vmpivQj', 'jXLcGK6',
      'zETS0tW', 'u1lga9c', 'Dtop7ic', 'GmZiBuf', 'wjOFHYM',
      'kbI29Fn', 'HkQ7tUf', 'fOIOJ1Q', '5p0CVpi', 'g6yk5Wi'
    ];
    
    return knownPatterns.map(id => `https://offers.greatclips.com/${id}`);
  }

  /**
   * Try alternative search methods
   */
  async searchAlternativeSources(): Promise<string[]> {
    const urls: string[] = [];
    
    console.log('🔄 Trying alternative search methods...');
    
    // Method 1: Try DuckDuckGo
    try {
      const duckUrl = 'https://duckduckgo.com/?q=site:offers.greatclips.com&df=m';
      const response = await fetch(duckUrl, {
        headers: { 'User-Agent': this.userAgent }
      });
      
      if (response.ok) {
        const html = await response.text();
        const matches = html.match(/offers\.greatclips\.com\/([A-Za-z0-9]+)/g);
        if (matches) {
          matches.forEach(match => {
            const id = match.split('/')[1];
            urls.push(`https://offers.greatclips.com/${id}`);
          });
        }
      }
    } catch (error) {
      console.log('DuckDuckGo search failed:', error);
    }

    // Method 2: Check Great Clips main site for any offer links
    try {
      await this.sleep(1000);
      const response = await fetch('https://www.greatclips.com/coupons', {
        headers: { 'User-Agent': this.userAgent }
      });
      
      if (response.ok) {
        const html = await response.text();
        const matches = html.match(/offers\.greatclips\.com\/([A-Za-z0-9]+)/g);
        if (matches) {
          matches.forEach(match => {
            const id = match.split('/')[1];
            urls.push(`https://offers.greatclips.com/${id}`);
          });
        }
      }
    } catch (error) {
      console.log('Great Clips main site check failed:', error);
    }

    return [...new Set(urls)];
  }

  /**
   * Extract offer data from the HTML page with improved active detection
   */
  parseOfferPage(html: string, url: string): OfferData {
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    const urlParts = url.split('/');
    const id = urlParts[urlParts.length - 1];

    // Debug info to track detection
    const debugInfo = {
      hasRedeemButton: false,
      redeemButtonVisible: false,
      hasSaveForLater: false,
      hasDescription: false,
      errorElementsVisible: [] as string[]
    };

    // Check for key elements that indicate an active offer
    const redemptionButton = document.querySelector('#redemption');
    const saveForLaterButton = document.querySelector('#save_for_later');
    const descriptionElement = document.querySelector('#description');
    
    debugInfo.hasRedeemButton = !!redemptionButton;
    debugInfo.redeemButtonVisible = this.isElementVisible(redemptionButton);
    debugInfo.hasSaveForLater = !!saveForLaterButton;
    debugInfo.hasDescription = !!descriptionElement && !!descriptionElement.textContent?.trim();

    // Check which error elements are actually visible
    const errorElements = {
      suspended: document.querySelector('.offer_suspended, .offer_suspended_for_channel'),
      expired: document.querySelector('.offer_state_expired'),
      notActive: document.querySelector('.offer_not_active'),
      notEligible: document.querySelector('.member_not_eligible'),
      limitReached: document.querySelector('.member_redemption_limit_reached'),
      dailyLimit: document.querySelector('.member_redemption_daily_limit_reached'),
      channelBlocked: document.querySelector('.channel_blocked')
    };

    // Only count error elements that are actually visible
    for (const [key, element] of Object.entries(errorElements)) {
      if (this.isElementVisible(element)) {
        debugInfo.errorElementsVisible.push(key);
      }
    }

    // Determine status based on correct indicators
    let status: OfferData['status'] = 'active';
    let error: string | undefined;

    // Check if any error elements are actually visible
    if (debugInfo.errorElementsVisible.length > 0) {
      status = debugInfo.errorElementsVisible.includes('expired') ? 'expired' : 'suspended';
      error = `Visible error: ${debugInfo.errorElementsVisible.join(', ')}`;
    }
    // Check if redemption functionality is available
    else if (!debugInfo.redeemButtonVisible && !debugInfo.hasSaveForLater) {
      status = 'suspended';
      error = 'No redemption options available';
    }
    // Check if description is meaningful (not just placeholder text)
    else if (!debugInfo.hasDescription) {
      status = 'suspended';
      error = 'No offer description found';
    }

    // Extract title from meta tags or page content
    const title = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || 
                 document.querySelector('title')?.textContent || 
                 'Unknown Offer';

    // Extract description
    const description = document.querySelector('#description')?.textContent?.trim() || 
                       document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';

    // Check if description contains placeholder text
    if (description.includes('{{offer_value}}') || description.includes('{{description_redeem_instructions}}')) {
      status = 'suspended';
      error = 'Description contains placeholder text';
    }

    // Extract price from description with better regex
    const priceMatches = description.match(/\$[\d.]+(?:\s*(?:off|discount))?/gi);
    const price = priceMatches ? priceMatches[0] : '';

    // Extract location with more patterns
    const locationPatterns = [
      /only at participating ([^.!]+)/i,
      /valid.*?at ([^.!]+)/i,
      /at participating ([^.!]+)/i
    ];
    
    let location = '';
    for (const pattern of locationPatterns) {
      const match = description.match(pattern) || 
                   document.querySelector('#terms_and_conditions')?.textContent?.match(pattern);
      if (match) {
        location = match[1].trim();
        break;
      }
    }
    
    if (!location) {
      location = 'Great Clips salons';
    }

    // Extract expiration date
    const expires = this.extractExpirationDate(description + ' ' + document.querySelector('#terms_and_conditions')?.textContent) || 'Check offer details';

    // Check if offer is expired based on date
    if (expires !== 'Check offer details' && this.isOfferExpired(expires)) {
      status = 'expired';
      error = `Offer expired on ${expires}`;
    }

    // Extract terms and conditions
    const termsAndConditions = document.querySelector('#terms_and_conditions')?.textContent?.trim() || '';

    // Extract image URL
    const imageUrl = document.querySelector('meta[property="og:image"]')?.getAttribute('content') ||
                    document.querySelector('#header-image')?.getAttribute('src') ||
                    document.querySelector('figure img')?.getAttribute('src');

    return {
      id,
      url,
      title: title.replace(/\s+/g, ' ').trim(),
      description: description.replace(/\s+/g, ' ').trim(),
      price,
      location,
      expires,
      termsAndConditions: termsAndConditions.replace(/\s+/g, ' ').trim(),
      imageUrl,
      status,
      error,
      debugInfo
    };
  }

  /**
   * Try to extract expiration date from text
   */
  private extractExpirationDate(text: string): string | null {
    const datePatterns = [
      /(\d{1,2}\/\d{1,2}\/\d{4})/g,
      /(\d{1,2}-\d{1,2}-\d{4})/g,
      /(expires?\s+\w+\s+\d{1,2},?\s+\d{4})/gi,
      /(valid\s+through\s+\w+\s+\d{1,2},?\s+\d{4})/gi,
      /(until\s+\w+\s+\d{1,2},?\s+\d{4})/gi,
      /(\w+\s+\d{1,2},?\s+\d{4})/g
    ];

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }

    return null;
  }

  /**
   * Check if an offer is expired based on the expiration date
   */
  private isOfferExpired(expirationText: string): boolean {
    if (!expirationText || expirationText === 'Check offer details') {
      return false; // Can't determine expiration
    }

    try {
      // Parse MM/DD/YYYY format
      const mmddyyyy = expirationText.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (mmddyyyy) {
        const [, month, day, year] = mmddyyyy;
        const expirationDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day
        return expirationDate < today;
      }

      // Parse MM-DD-YYYY format
      const mmddyyyy2 = expirationText.match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
      if (mmddyyyy2) {
        const [, month, day, year] = mmddyyyy2;
        const expirationDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return expirationDate < today;
      }

      // Parse "Month DD, YYYY" format
      const monthDayYear = expirationText.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i);
      if (monthDayYear) {
        const [, monthName, day, year] = monthDayYear;
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const monthIndex = monthNames.findIndex(m => m.toLowerCase() === monthName.toLowerCase());
        if (monthIndex !== -1) {
          const expirationDate = new Date(parseInt(year), monthIndex, parseInt(day));
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return expirationDate < today;
        }
      }

      return false; // Couldn't parse date
    } catch (error) {
      console.error('Error parsing expiration date:', expirationText, error);
      return false; // If we can't parse, assume not expired
    }
  }

  /**
   * Fetch and parse a single offer URL
   */
  async scrapeOffer(url: string): Promise<OfferData> {
    try {
      console.log(`Checking: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none'
        }
      });

      if (response.status === 404) {
        const urlParts = url.split('/');
        const id = urlParts[urlParts.length - 1];
        return {
          id,
          url,
          title: 'Not Found',
          description: '',
          price: '',
          location: '',
          expires: '',
          termsAndConditions: '',
          status: 'not_found',
          error: '404 Not Found'
        };
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      return this.parseOfferPage(html, url);

    } catch (error) {
      console.error(`Error scraping ${url}:`, error);
      const urlParts = url.split('/');
      const id = urlParts[urlParts.length - 1];
      return {
        id,
        url,
        title: 'Error',
        description: '',
        price: '',
        location: '',
        expires: '',
        termsAndConditions: '',
        status: 'not_found',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Scrape multiple offers with rate limiting
   */
  async scrapeMultipleOffers(urls: string[]): Promise<OfferData[]> {
    const results: OfferData[] = [];
    
    console.log(`\n🚀 Starting to scrape ${urls.length} offer URLs...`);
    
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const result = await this.scrapeOffer(url);
      results.push(result);
      
      // Progress update with debug info for first few
      const statusIcon = result.status === 'active' ? '✅' : result.status === 'expired' ? '⏰' : '❌';
      let debugStr = '';
      if (i < 5 && result.debugInfo) {
        debugStr = ` [R:${result.debugInfo.redeemButtonVisible}, S:${result.debugInfo.hasSaveForLater}, D:${result.debugInfo.hasDescription}, E:${result.debugInfo.errorElementsVisible.length}]`;
      }
      
      console.log(`[${i + 1}/${urls.length}] ${statusIcon} ${result.title} (${result.price})${debugStr}`);
      
      // Rate limiting
      if (i < urls.length - 1) {
        await this.sleep(1000); // 1 second between offer requests
      }
    }
    
    return results;
  }

  /**
   * Filter and format results
   */
  formatResults(results: OfferData[]): {
    active: OfferData[];
    expired: OfferData[];
    suspended: OfferData[];
    notFound: number;
    summary: string;
  } {
    const active = results.filter(r => r.status === 'active');
    const expired = results.filter(r => r.status === 'expired');
    const suspended = results.filter(r => r.status === 'suspended');
    const notFound = results.filter(r => r.status === 'not_found').length;

    const summary = `
📊 Scraping Results Summary:
✅ Active offers: ${active.length}
⏰ Expired offers: ${expired.length}
🚫 Suspended offers: ${suspended.length}
❌ Not found: ${notFound}
📄 Total checked: ${results.length}
    `.trim();

    return { active, expired, suspended, notFound, summary };
  }

  /**
   * Convert results to the format used in the original coupons.ts file
   */
  convertToCouponsFormat(offers: OfferData[]): any {
    const usOffers = offers
      .filter(offer => offer.status === 'active')
      .map(offer => ({
        URL: offer.url,
        Location: offer.location,
        Price: offer.price,
        Expires: offer.expires
      }));

    return [{
      US: usOffers,
      CA: [] // Canadian offers would need separate detection
    }];
  }
}

// Main execution
async function main() {
  const scraper = new GreatClipsOfferScraper();
  
  console.log('🎯 Great Clips Offer Scraper Starting...\n');
  
  // Step 1: Search Google for recent offers
  let offerUrls = await scraper.searchGoogleForOffers('m'); // Last month
  
  // Step 2: If Google didn't return many results, try alternative sources
  if (offerUrls.length < 5) {
    console.log('\n🔄 Google returned few results, trying alternative sources...');
    const altUrls = await scraper.searchAlternativeSources();
    offerUrls = [...new Set([...offerUrls, ...altUrls])];
  }
  
  // Step 3: If still no results, use fallback
  if (offerUrls.length === 0) {
    console.log('\n⚠️  No URLs found, using fallback known offers...');
    offerUrls = scraper.getFallbackOfferIds();
  }
  
  console.log(`\n📋 Total unique URLs to check: ${offerUrls.length}\n`);
  
  // Step 4: Scrape all found offers
  const results = await scraper.scrapeMultipleOffers(offerUrls);
  
  // Step 5: Format and display results
  const formatted = scraper.formatResults(results);
  console.log('\n' + formatted.summary);
  
  // Show active offers
  if (formatted.active.length > 0) {
    console.log('\n🎯 Active Offers Found:');
    console.log('='.repeat(50));
    formatted.active.forEach((offer, index) => {
      console.log(`
${index + 1}. ${offer.title}
   🔗 URL: ${offer.url}
   💰 Price: ${offer.price}
   📍 Location: ${offer.location}
   📅 Expires: ${offer.expires}
   📝 Description: ${offer.description.substring(0, 120)}${offer.description.length > 120 ? '...' : ''}
`);
    });
  }
  
  // Show debug info for suspended offers (first few)
  const suspendedOffers = formatted.suspended.slice(0, 3);
  if (suspendedOffers.length > 0) {
    console.log('\n🚫 Sample Suspended Offers (Debug Info):');
    console.log('='.repeat(50));
    suspendedOffers.forEach((offer, index) => {
      console.log(`
${index + 1}. ${offer.title} - ${offer.error}
   🔗 URL: ${offer.url}
   Debug: ${JSON.stringify(offer.debugInfo, null, 2)}
`);
    });
  }
  
  // Convert to coupons.ts format
  const couponsFormat = scraper.convertToCouponsFormat(formatted.active);
  
  // Save results to files
  const timestamp = new Date().toISOString().split('T')[0];
  await Bun.write(`offers-raw-${timestamp}.json`, JSON.stringify(results, null, 2));
  await Bun.write(`offers-active-${timestamp}.json`, JSON.stringify(formatted.active, null, 2));
  await Bun.write(`coupons-format-${timestamp}.json`, JSON.stringify(couponsFormat, null, 2));
  
  console.log('\n💾 Results saved to:');
  console.log(`- offers-raw-${timestamp}.json (all results)`);
  console.log(`- offers-active-${timestamp}.json (active offers only)`);
  console.log(`- coupons-format-${timestamp}.json (ready for coupons.ts)`);
  
  console.log('\n✨ Scraping completed!');
}

// Run the scraper
if (import.meta.main) {
  main().catch(console.error);
}