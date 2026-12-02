const GEO_CACHE_KEY = 'retails_gm_geo_currency_cache';
const GEO_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

interface GeoCacheEntry {
  currency: string;
  countryCode: string;
  fetchedAt: number;
}

const EUROZONE_COUNTRIES = new Set([
  'AD', 'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MC', 'MT', 'NL', 'PT', 'SI', 'SK', 'SM', 'VA',
]);

const COUNTRY_TO_CURRENCY: Record<string, string> = {
  IN: '₹',
  MM: 'Ks',
  US: '$',
  CA: '$',
  AU: '$',
  NZ: '$',
  SG: '$',
  HK: '$',
  TW: '$',
  GB: '£',
  AE: 'AED',
  SA: 'SAR',
  QA: 'QAR',
  KW: 'KWD',
  OM: 'OMR',
  BH: 'BHD',
  MY: 'RM',
  BD: '৳',
  PK: 'Rs',
  LK: 'Rs',
  MU: 'Rs',
  NP: 'रु',
  TH: '฿',
  ID: 'Rp',
  PH: '₱',
  VN: '₫',
  JP: '¥',
  CN: '¥',
  KR: '₩',
  CH: 'CHF',
  TR: '₺',
  RU: '₽',
  BR: 'R$',
  ZA: 'R',
  NG: '₦',
  KE: 'KSh',
  EG: 'E£',
  MX: '$',
  NO: 'kr',
  SE: 'kr',
  DK: 'kr',
  PL: 'zł',
  IL: '₪',
  AR: '$',
  CL: '$',
  CO: '$',
  PE: 'S/',
};

const ISO_CURRENCY_TO_SYMBOL: Record<string, string> = {
  INR: '₹',
  MMK: 'Ks',
  USD: '$',
  CAD: '$',
  AUD: '$',
  NZD: '$',
  SGD: '$',
  HKD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED',
  SAR: 'SAR',
  QAR: 'QAR',
  KWD: 'KWD',
  OMR: 'OMR',
  BHD: 'BHD',
  MYR: 'RM',
  BDT: '৳',
  PKR: 'Rs',
  LKR: 'Rs',
  NPR: 'रु',
  THB: '฿',
  IDR: 'Rp',
  PHP: '₱',
  VND: '₫',
  JPY: '¥',
  CNY: '¥',
  KRW: '₩',
  CHF: 'CHF',
  TRY: '₺',
  RUB: '₽',
  BRL: 'R$',
  ZAR: 'R',
  NGN: '₦',
};

export function mapLocationToCurrency(
  countryCode?: string | null,
  currencyCode?: string | null,
  rawSymbol?: string | null
): string {
  const cc = (countryCode || '').trim().toUpperCase();
  if (cc) {
    if (EUROZONE_COUNTRIES.has(cc)) return '€';
    if (COUNTRY_TO_CURRENCY[cc]) return COUNTRY_TO_CURRENCY[cc];
  }

  const iso = (currencyCode || '').trim().toUpperCase();
  if (iso && ISO_CURRENCY_TO_SYMBOL[iso]) {
    return ISO_CURRENCY_TO_SYMBOL[iso];
  }

  if (rawSymbol && rawSymbol.trim()) {
    return rawSymbol.trim();
  }

  return iso || '₹';
}

function inferFallbackCurrencyFromBrowser(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) return '₹';
    if (tz.includes('Yangon') || tz.includes('Rangoon')) return 'Ks';
    if (tz.includes('Dubai') || tz.includes('Abu_Dhabi')) return 'AED';
    if (tz.includes('Singapore')) return '$';
    if (tz.includes('London')) return '£';
    if (tz.startsWith('Europe/')) return '€';
    if (tz.startsWith('America/')) return '$';
    if (tz.includes('Tokyo')) return '¥';
    if (tz.includes('Dhaka')) return '৳';
    if (tz.includes('Kathmandu')) return 'रु';
    if (tz.includes('Karachi') || tz.includes('Colombo')) return 'Rs';
    if (tz.includes('Kuala_Lumpur')) return 'RM';
    if (tz.includes('Bangkok')) return '฿';
  } catch {
    // Ignore Intl errors
  }

  try {
    const lang = (navigator.language || '').toLowerCase();
    if (lang.endsWith('-in')) return '₹';
    if (lang.startsWith('my')) return 'Ks';
    if (lang.endsWith('-gb')) return '£';
    if (lang.endsWith('-us') || lang.endsWith('-ca') || lang.endsWith('-au')) return '$';
  } catch {
    // Ignore navigator errors
  }

  return '₹';
}

export function getCachedGeoCurrency(): string | null {
  try {
    const raw = localStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GeoCacheEntry>;
    if (!parsed.currency || !parsed.fetchedAt) return null;
    if (Date.now() - parsed.fetchedAt > GEO_CACHE_TTL_MS) return null;
    return parsed.currency;
  } catch {
    return null;
  }
}

function writeGeoCache(countryCode: string, currency: string) {
  try {
    const entry: GeoCacheEntry = {
      countryCode,
      currency,
      fetchedAt: Date.now(),
    };
    localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 3000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

let inFlightPromise: Promise<string> | null = null;

/**
 * Automatically detects the user's currency from their IP address.
 * Falls back cleanly across two IP providers, then browser timezone/locale.
 */
export async function detectCurrencyFromIp(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const cached = getCachedGeoCurrency();
    if (cached) return cached;
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    // Primary IP geolocation lookup
    try {
      const res = await fetchWithTimeout('https://ipwho.is/', 3000);
      if (res.ok) {
        const data = (await res.json()) as {
          success?: boolean;
          country_code?: string;
          currency?: { code?: string; symbol?: string };
        };
        if (data.success !== false && (data.country_code || data.currency?.code)) {
          const mapped = mapLocationToCurrency(
            data.country_code,
            data.currency?.code,
            data.currency?.symbol
          );
          writeGeoCache(data.country_code || '', mapped);
          return mapped;
        }
      }
    } catch {
      // Fall through to backup providers
    }

    // Secondary IP geolocation lookup
    try {
      const res = await fetchWithTimeout('https://ipapi.co/json/', 3000);
      if (res.ok) {
        const data = (await res.json()) as {
          country_code?: string;
          currency?: string;
        };
        if (data.country_code || data.currency) {
          const mapped = mapLocationToCurrency(data.country_code, data.currency);
          writeGeoCache(data.country_code || '', mapped);
          return mapped;
        }
      }
    } catch {
      // Fall through to tertiary provider
    }

    // Tertiary IP geolocation lookup
    try {
      const res = await fetchWithTimeout('https://free.freeipapi.com/api/json', 3000);
      if (res.ok) {
        const data = (await res.json()) as {
          countryCode?: string;
          currencies?: string[];
        };
        if (data.countryCode || data.currencies?.[0]) {
          const mapped = mapLocationToCurrency(data.countryCode, data.currencies?.[0]);
          writeGeoCache(data.countryCode || '', mapped);
          return mapped;
        }
      }
    } catch {
      // Fall through to browser inference
    }

    const fallback = inferFallbackCurrencyFromBrowser();
    writeGeoCache('', fallback);
    return fallback;
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
}
