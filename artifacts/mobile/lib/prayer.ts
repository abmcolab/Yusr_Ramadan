import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import citiesData from '@/data/cities.json';

export interface City {
  name: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
}

export type CalculationMethodKey =
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'UmmAlQura'
  | 'Karachi'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey';

export type MadhabKey = 'shafi' | 'hanafi';
export type HighLatKey = 'middleOfTheNight' | 'seventhOfTheNight' | 'twilightAngle';

export interface PrayerSettings {
  method: CalculationMethodKey;
  madhab: MadhabKey;
  highLatRule: HighLatKey;
}

export const CALCULATION_METHODS: { key: CalculationMethodKey; label: string }[] = [
  { key: 'MuslimWorldLeague', label: 'Muslim World League' },
  { key: 'NorthAmerica', label: 'ISNA (North America)' },
  { key: 'UmmAlQura', label: 'Umm Al-Qura (Makkah)' },
  { key: 'Karachi', label: 'Karachi (Univ. of Islamic Sciences)' },
  { key: 'Egyptian', label: 'Egyptian General Authority' },
  { key: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
  { key: 'Dubai', label: 'Dubai' },
  { key: 'Qatar', label: 'Qatar' },
  { key: 'Kuwait', label: 'Kuwait' },
  { key: 'Singapore', label: 'Singapore' },
  { key: 'Turkey', label: 'Turkey (Diyanet)' },
  { key: 'Tehran', label: 'Tehran' },
];

export const CITIES: City[] = citiesData as City[];

export function getDefaultCityForDevice(): City {
  try {
    const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (deviceTz) {
      const match = CITIES.find((c) => c.tz === deviceTz);
      if (match) return match;
    }
  } catch {
    // Fallback below
  }
  return CITIES[0]; // Mecca
}

export function buildCalculationParams(settings: PrayerSettings): CalculationParameters {
  const fn = CalculationMethod[settings.method] ?? CalculationMethod.MuslimWorldLeague;
  const params = fn();
  params.madhab = settings.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  if (settings.highLatRule === 'seventhOfTheNight') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (settings.highLatRule === 'twilightAngle') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }
  return params;
}

/**
 * Returns a Date positioned at local noon for the calendar date in `tz`,
 * optionally shifted by `dayOffset` days. Adhan uses getFullYear/getMonth/getDate.
 */
export function getCityCalendarDate(now: Date, tz: string, dayOffset = 0): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = Number(parts.find((p) => p.type === 'year')?.value ?? now.getFullYear());
    const m = Number(parts.find((p) => p.type === 'month')?.value ?? now.getMonth() + 1);
    const d = Number(parts.find((p) => p.type === 'day')?.value ?? now.getDate());
    return new Date(y, m - 1, d + dayOffset, 12, 0, 0);
  } catch {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 12, 0, 0);
  }
}

export function getDateKey(now: Date, tz?: string, dayOffset = 0): string {
  const d = tz
    ? getCityCalendarDate(now, tz, dayOffset)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 12, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computePrayerTimes(
  city: City,
  settings: PrayerSettings,
  now: Date,
  dayOffset = 0
): PrayerTimes {
  const coords = new Coordinates(city.lat, city.lng);
  const params = buildCalculationParams(settings);
  const calDate = getCityCalendarDate(now, city.tz, dayOffset);
  return new PrayerTimes(coords, calDate, params);
}

export interface NextRamadanEvent {
  kind: 'suhur' | 'iftar';
  targetDate: Date;
  isTomorrow: boolean;
  remainingMs: number;
}

export function getNextRamadanEvent(
  city: City,
  settings: PrayerSettings,
  now: Date
): NextRamadanEvent {
  const today = computePrayerTimes(city, settings, now, 0);
  const nowMs = now.getTime();

  if (nowMs < today.fajr.getTime()) {
    return {
      kind: 'suhur',
      targetDate: today.fajr,
      isTomorrow: false,
      remainingMs: Math.max(0, today.fajr.getTime() - nowMs),
    };
  }
  if (nowMs < today.maghrib.getTime()) {
    return {
      kind: 'iftar',
      targetDate: today.maghrib,
      isTomorrow: false,
      remainingMs: Math.max(0, today.maghrib.getTime() - nowMs),
    };
  }
  const tomorrow = computePrayerTimes(city, settings, now, 1);
  return {
    kind: 'suhur',
    targetDate: tomorrow.fajr,
    isTomorrow: true,
    remainingMs: Math.max(0, tomorrow.fajr.getTime() - nowMs),
  };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatTimeInTz(date: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}

export function getQiblaBearing(lat: number, lng: number): number {
  return Qibla(new Coordinates(lat, lng));
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity(lat: number, lng: number): City {
  let best = CITIES[0];
  let bestDist = Infinity;
  for (const c of CITIES) {
    const d = haversineKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}
