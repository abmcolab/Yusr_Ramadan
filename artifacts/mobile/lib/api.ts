import AsyncStorage from '@react-native-async-storage/async-storage';
import mealsData from '@/data/meals.json';

export interface NearbyListing {
  id: number;
  name: string;
  type: 'official_bazaar' | 'subsidized' | 'commercial' | 'community_iftar';
  lat: number;
  lng: number;
  city: string;
  hours: string | null;
  eventTime: string | null;
  sponsored: boolean;
  distanceKm: number | null;
}

export interface CharityCampaign {
  id: string;
  title: string;
  organization: string;
  tagline: string;
  url: string;
  country: string | null;
  categories: string[];
  zakatVerified: boolean;
  fundedPercentage: number;
}

export interface AyahOfTheDay {
  verseKey: string;
  arabic: string;
  translation: string;
  translator: string;
  attribution: string;
}

export interface MealIdea {
  suhur: string;
  iftar: string;
}

export const AYAH_TRANSLATIONS: { id: number; label: string }[] = [
  { id: 85, label: 'M.A.S. Abdel Haleem' },
  { id: 20, label: 'Saheeh International' },
  { id: 131, label: 'The Clear Quran (M. Khattab)' },
  { id: 149, label: "Bridges' Translation (F. Soliman)" },
];

export const DAILY_VERSE_KEYS = [
  '2:183',
  '2:185',
  '2:186',
  '94:5',
  '94:6',
  '3:139',
  '13:28',
  '65:3',
  '39:53',
  '97:3',
];

const MEALS: MealIdea[] = mealsData as MealIdea[];

function getApiBaseUrl(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain && domain.length > 0) {
    return `https://${domain}/api`;
  }
  return '/api';
}

function dateHash(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getVerseKeyForDate(dateKey: string): string {
  return DAILY_VERSE_KEYS[dateHash(dateKey) % DAILY_VERSE_KEYS.length];
}

export function getMealIdeaForDate(dateKey: string): MealIdea {
  return MEALS[dateHash(dateKey) % MEALS.length];
}

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  'United States': 'US',
  'United Kingdom': 'GB',
  Canada: 'CA',
  Australia: 'AU',
  Pakistan: 'PK',
  India: 'IN',
  Bangladesh: 'BD',
  Palestine: 'PS',
  Yemen: 'YE',
  Sudan: 'SD',
  Syria: 'SY',
  Lebanon: 'LB',
  Jordan: 'JO',
  Egypt: 'EG',
  Turkey: 'TR',
  'Saudi Arabia': 'SA',
  'United Arab Emirates': 'AE',
  Malaysia: 'MY',
  Indonesia: 'ID',
  Nigeria: 'NG',
  Kenya: 'KE',
  Somalia: 'SO',
  Morocco: 'MA',
  France: 'FR',
  Germany: 'DE',
};

export function countryNameToIso(countryName: string): string | null {
  return COUNTRY_NAME_TO_ISO[countryName] ?? null;
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeCache(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export async function fetchNearbyListings(params: {
  category: 'bazaars' | 'iftars';
  lat: number;
  lng: number;
}): Promise<{ items: NearbyListing[]; fromCache: boolean; error?: string }> {
  // Coarse ~11km rounding only, no user identifiers
  const coarseLat = Math.round(params.lat * 10) / 10;
  const coarseLng = Math.round(params.lng * 10) / 10;
  const cacheKey = `cache_nearby_${params.category}`;

  try {
    const url = `${getApiBaseUrl()}/nearby?category=${params.category}&lat=${coarseLat}&lng=${coarseLng}`;
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as { items?: NearbyListing[] };
    const items = json.items ?? [];
    await writeCache(cacheKey, items);
    return { items, fromCache: false };
  } catch {
    const cached = await readCache<NearbyListing[]>(cacheKey);
    if (cached) {
      return { items: cached, fromCache: true };
    }
    return { items: [], fromCache: false, error: 'Could not load nearby listings.' };
  }
}

export async function fetchCharityCampaigns(params: {
  zakatVerified: boolean;
  category?: string;
  country?: string;
}): Promise<{
  campaigns: CharityCampaign[];
  fromCache: boolean;
  statusCode?: number;
  error?: string;
}> {
  const qs = new URLSearchParams();
  qs.set('zakatVerified', params.zakatVerified ? 'true' : 'false');
  if (params.category) qs.set('category', params.category);
  if (params.country) qs.set('country', params.country);

  const cacheKey = `cache_charity_${qs.toString()}`;

  try {
    const resp = await fetch(`${getApiBaseUrl()}/charity?${qs.toString()}`);
    if (!resp.ok) {
      const cached = await readCache<CharityCampaign[]>(cacheKey);
      if (cached && cached.length > 0) {
        return { campaigns: cached, fromCache: true, statusCode: resp.status };
      }
      return {
        campaigns: [],
        fromCache: false,
        statusCode: resp.status,
        error:
          resp.status === 501
            ? 'LaunchGood API is not configured on the server yet.'
            : 'Charity campaigns are temporarily unavailable.',
      };
    }
    const json = (await resp.json()) as { campaigns?: CharityCampaign[] };
    const campaigns = json.campaigns ?? [];
    await writeCache(cacheKey, campaigns);
    return { campaigns, fromCache: false };
  } catch {
    const cached = await readCache<CharityCampaign[]>(cacheKey);
    if (cached && cached.length > 0) {
      return { campaigns: cached, fromCache: true };
    }
    return {
      campaigns: [],
      fromCache: false,
      error: 'Unable to reach charity campaigns right now. Check your connection.',
    };
  }
}

export async function fetchAyahOfTheDay(params: {
  dateKey: string;
  translationId: number;
}): Promise<{ ayah: AyahOfTheDay | null; error?: string }> {
  const cacheKey = `cache_ayah_${params.dateKey}_${params.translationId}`;
  const cached = await readCache<AyahOfTheDay>(cacheKey);
  if (cached) {
    return { ayah: cached };
  }

  const verseKey = getVerseKeyForDate(params.dateKey);
  try {
    const url = `${getApiBaseUrl()}/ayah?key=${encodeURIComponent(verseKey)}&translationId=${params.translationId}`;
    const resp = await fetch(url);
    if (!resp.ok) {
      return { ayah: null, error: `Unavailable (${resp.status})` };
    }
    const ayah = (await resp.json()) as AyahOfTheDay;
    if (!ayah.arabic) {
      return { ayah: null, error: 'Unavailable' };
    }
    await writeCache(cacheKey, ayah);
    return { ayah };
  } catch {
    return { ayah: null, error: 'Offline' };
  }
}
