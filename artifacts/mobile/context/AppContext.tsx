import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import {
  type City,
  type PrayerSettings,
  findNearestCity,
  getDateKey,
  getDefaultCityForDevice,
  haversineKm,
} from '@/lib/prayer';
import {
  DEFAULT_REMINDER_SETTINGS,
  type ReminderEventKey,
  type ReminderSettings,
  scheduleRollingReminders,
} from '@/lib/notifications';
import type { GroceryCategory, GroceryItem, MealPlanDay } from '@/lib/api';

const STORAGE_KEY = 'ramadan_companion_phase1_v1';

export interface FamilyMember {
  id: string;
  name: string;
  city: City;
}

export interface SavedMealPlan {
  days: MealPlanDay[];
  generatedAt: string;
}

export interface QuranGoalState {
  mode: 'pages' | 'juz'; // 604 pages or 30 juz
  completedPages: number;
  completedJuz: number;
  dailyPageTarget: number;
  dailyJuzTarget: number;
}

export interface DeedsState {
  selectedDeedIds: string[];
  /** Map of YYYY-MM-DD -> array of completed deed IDs */
  completionsByDate: Record<string, string[]>;
  quran: QuranGoalState;
}

export interface QadaState {
  missed: number;
  madeUp: number;
  fidyaDays: number;
  fidyaPerDay: string;
  currency: string;
}

interface PersistedState {
  city: City;
  travelAutoSwitch: boolean;
  prayerSettings: PrayerSettings;
  reminderSettings: ReminderSettings;
  ayahTranslationId: number;
  deeds: DeedsState;
  qada: QadaState;
  isPremium: boolean;
  mealPlan: SavedMealPlan | null;
  groceryItems: GroceryItem[];
  familyMembers: FamilyMember[];
}

const DEFAULT_SELECTED_DEEDS = ['q1', 'p1', 'p6', 'd1', 'd2', 'c1'];

function createInitialState(): PersistedState {
  return {
    city: getDefaultCityForDevice(),
    travelAutoSwitch: true,
    prayerSettings: {
      method: 'MuslimWorldLeague',
      madhab: 'shafi',
      highLatRule: 'middleOfTheNight',
    },
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    ayahTranslationId: 85,
    deeds: {
      selectedDeedIds: DEFAULT_SELECTED_DEEDS,
      completionsByDate: {},
      quran: {
        mode: 'pages',
        completedPages: 0,
        completedJuz: 0,
        dailyPageTarget: 20,
        dailyJuzTarget: 1,
      },
    },
    qada: {
      missed: 0,
      madeUp: 0,
      fidyaDays: 0,
      fidyaPerDay: '10',
      currency: 'USD',
    },
    isPremium: false,
    mealPlan: null,
    groceryItems: [],
    familyMembers: [],
  };
}

interface AppContextValue {
  hydrated: boolean;
  city: City;
  travelAutoSwitch: boolean;
  travelBannerCity: string | null;
  prayerSettings: PrayerSettings;
  reminderSettings: ReminderSettings;
  ayahTranslationId: number;
  scheduledCount: number;
  deeds: DeedsState;
  qada: QadaState;
  isPremium: boolean;
  mealPlan: SavedMealPlan | null;
  groceryItems: GroceryItem[];
  familyMembers: FamilyMember[];
  setCity: (city: City) => void;
  setTravelAutoSwitch: (enabled: boolean) => void;
  dismissTravelBanner: () => void;
  updatePrayerSettings: (patch: Partial<PrayerSettings>) => void;
  setAyahTranslationId: (id: number) => void;
  toggleReminder: (key: ReminderEventKey) => void;
  setSuhurMargin: (minutes: number) => void;
  rescheduleNow: () => Promise<number>;
  detectCoarseLocation: () => Promise<{ ok: boolean; error?: string; city?: City }>;
  toggleSelectedDeed: (deedId: string) => void;
  toggleDeedCompleted: (deedId: string, dateKey?: string) => void;
  updateQuranGoal: (patch: Partial<QuranGoalState>) => void;
  updateQada: (patch: Partial<QadaState>) => void;
  resetQada: () => void;
  setIsPremium: (enabled: boolean) => void;
  saveMealPlanAndGroceries: (
    days: MealPlanDay[],
    groceries: Array<{ item: string; category: GroceryCategory }>
  ) => void;
  toggleGroceryItem: (id: string) => void;
  clearCheckedGroceries: () => void;
  addFamilyMember: (name: string, city: City) => void;
  removeFamilyMember: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [travelBannerCity, setTravelBannerCity] = useState<string | null>(null);
  const [scheduledCount, setScheduledCount] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Hydrate once from AsyncStorage
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          const base = createInitialState();
          setState({
            city: parsed.city ?? base.city,
            travelAutoSwitch: parsed.travelAutoSwitch ?? base.travelAutoSwitch,
            prayerSettings: { ...base.prayerSettings, ...(parsed.prayerSettings ?? {}) },
            reminderSettings: {
              suhurMarginMinutes:
                parsed.reminderSettings?.suhurMarginMinutes ??
                base.reminderSettings.suhurMarginMinutes,
              enabled: {
                ...base.reminderSettings.enabled,
                ...(parsed.reminderSettings?.enabled ?? {}),
              },
            },
            ayahTranslationId: parsed.ayahTranslationId ?? base.ayahTranslationId,
            deeds: {
              selectedDeedIds: parsed.deeds?.selectedDeedIds ?? base.deeds.selectedDeedIds,
              completionsByDate: parsed.deeds?.completionsByDate ?? {},
              quran: { ...base.deeds.quran, ...(parsed.deeds?.quran ?? {}) },
            },
            qada: { ...base.qada, ...(parsed.qada ?? {}) },
            isPremium: parsed.isPremium ?? false,
            mealPlan: parsed.mealPlan ?? null,
            groceryItems: Array.isArray(parsed.groceryItems) ? parsed.groceryItems : [],
            familyMembers: Array.isArray(parsed.familyMembers) ? parsed.familyMembers : [],
          });
        }
      } catch {
        // Keep defaults on parse/storage error
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist on state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const rescheduleNow = useCallback(async () => {
    const s = stateRef.current;
    const count = await scheduleRollingReminders(s.city, s.prayerSettings, s.reminderSettings);
    setScheduledCount(count);
    return count;
  }, []);

  // Reschedule reminders whenever location, prayer settings, or reminder settings change
  useEffect(() => {
    if (!hydrated) return;
    rescheduleNow();
  }, [hydrated, state.city, state.prayerSettings, state.reminderSettings, rescheduleNow]);

  // Helper to resolve coarse GPS coordinates to a City object
  const resolveCoordsToCity = useCallback(async (lat: number, lng: number): Promise<City> => {
    const nearest = findNearestCity(lat, lng);
    const deviceTz =
      (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || nearest.tz;
        } catch {
          return nearest.tz;
        }
      })();

    // If within 35 km of a bundled city, use its clean name and timezone
    if (haversineKm(lat, lng, nearest.lat, nearest.lng) <= 35) {
      return { ...nearest, lat, lng };
    }

    // Otherwise try foreground reverse geocode for exact city name, fallback to nearest city
    try {
      const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const first = places[0];
      const name = first?.city || first?.subregion || first?.region || nearest.name;
      const country = first?.country || nearest.country;
      return { name, country, lat, lng, tz: deviceTz };
    } catch {
      return { ...nearest, lat, lng, tz: deviceTz };
    }
  }, []);

  // Foreground travel auto-switch check (only when permission already granted)
  const checkTravelSwitch = useCallback(async () => {
    if (Platform.OS === 'web') return;
    const s = stateRef.current;
    if (!s.travelAutoSwitch) return;

    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) return;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      });
      const { latitude, longitude } = pos.coords;
      const distKm = haversineKm(s.city.lat, s.city.lng, latitude, longitude);
      const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const tzChanged = Boolean(deviceTz && deviceTz !== s.city.tz);

      if (distKm > 25 || tzChanged) {
        const nextCity = await resolveCoordsToCity(latitude, longitude);
        setState((prev) => ({ ...prev, city: nextCity }));
        setTravelBannerCity(nextCity.name);
      }
    } catch {
      // Silently ignore transient GPS errors on foreground
    }
  }, [resolveCoordsToCity]);

  // Run travel check + reschedule on foreground resume
  useEffect(() => {
    if (!hydrated) return;
    checkTravelSwitch();

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        checkTravelSwitch();
        rescheduleNow();
      }
    });
    return () => sub.remove();
  }, [hydrated, checkTravelSwitch, rescheduleNow]);

  const detectCoarseLocation = useCallback(async () => {
    if (Platform.OS === 'web') {
      return { ok: false, error: 'web' };
    }
    try {
      const existing = await Location.getForegroundPermissionsAsync();
      let granted = existing.granted;
      if (!granted) {
        const req = await Location.requestForegroundPermissionsAsync();
        granted = req.granted;
      }
      if (!granted) {
        return { ok: false, error: 'denied' };
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      });
      const nextCity = await resolveCoordsToCity(pos.coords.latitude, pos.coords.longitude);
      setState((prev) => ({ ...prev, city: nextCity }));
      setTravelBannerCity(null);
      return { ok: true, city: nextCity };
    } catch {
      return { ok: false, error: 'failed' };
    }
  }, [resolveCoordsToCity]);

  const setCity = useCallback((city: City) => {
    setState((prev) => ({ ...prev, city }));
    setTravelBannerCity(null);
  }, []);

  const setTravelAutoSwitch = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, travelAutoSwitch: enabled }));
  }, []);

  const dismissTravelBanner = useCallback(() => {
    setTravelBannerCity(null);
  }, []);

  const updatePrayerSettings = useCallback((patch: Partial<PrayerSettings>) => {
    setState((prev) => ({
      ...prev,
      prayerSettings: { ...prev.prayerSettings, ...patch },
    }));
  }, []);

  const setAyahTranslationId = useCallback((id: number) => {
    setState((prev) => ({ ...prev, ayahTranslationId: id }));
  }, []);

  const toggleReminder = useCallback((key: ReminderEventKey) => {
    setState((prev) => ({
      ...prev,
      reminderSettings: {
        ...prev.reminderSettings,
        enabled: {
          ...prev.reminderSettings.enabled,
          [key]: !prev.reminderSettings.enabled[key],
        },
      },
    }));
  }, []);

  const setSuhurMargin = useCallback((minutes: number) => {
    setState((prev) => ({
      ...prev,
      reminderSettings: {
        ...prev.reminderSettings,
        suhurMarginMinutes: minutes,
      },
    }));
  }, []);

  const toggleSelectedDeed = useCallback((deedId: string) => {
    setState((prev) => {
      const exists = prev.deeds.selectedDeedIds.includes(deedId);
      const selectedDeedIds = exists
        ? prev.deeds.selectedDeedIds.filter((id) => id !== deedId)
        : [...prev.deeds.selectedDeedIds, deedId];
      return { ...prev, deeds: { ...prev.deeds, selectedDeedIds } };
    });
  }, []);

  const toggleDeedCompleted = useCallback((deedId: string, dateKey?: string) => {
    setState((prev) => {
      const key = dateKey ?? getDateKey(new Date(), prev.city.tz);
      const current = prev.deeds.completionsByDate[key] ?? [];
      const exists = current.includes(deedId);
      const nextList = exists ? current.filter((id) => id !== deedId) : [...current, deedId];
      return {
        ...prev,
        deeds: {
          ...prev.deeds,
          completionsByDate: {
            ...prev.deeds.completionsByDate,
            [key]: nextList,
          },
        },
      };
    });
  }, []);

  const updateQuranGoal = useCallback((patch: Partial<QuranGoalState>) => {
    setState((prev) => ({
      ...prev,
      deeds: {
        ...prev.deeds,
        quran: { ...prev.deeds.quran, ...patch },
      },
    }));
  }, []);

  const updateQada = useCallback((patch: Partial<QadaState>) => {
    setState((prev) => ({
      ...prev,
      qada: { ...prev.qada, ...patch },
    }));
  }, []);

  const resetQada = useCallback(() => {
    setState((prev) => ({
      ...prev,
      qada: {
        ...prev.qada,
        missed: 0,
        madeUp: 0,
        fidyaDays: 0,
      },
    }));
  }, []);

  const setIsPremium = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, isPremium: enabled }));
  }, []);

  const saveMealPlanAndGroceries = useCallback(
    (
      days: MealPlanDay[],
      groceries: Array<{ item: string; category: GroceryCategory }>
    ) => {
      const nowIso = new Date().toISOString();
      const groceryItems: GroceryItem[] = groceries.map((g, idx) => ({
        id: `${Date.now()}-${idx}`,
        item: g.item,
        category: g.category,
        checked: false,
      }));
      setState((prev) => ({
        ...prev,
        mealPlan: { days, generatedAt: nowIso },
        groceryItems,
      }));
    },
    []
  );

  const toggleGroceryItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      groceryItems: prev.groceryItems.map((g) =>
        g.id === id ? { ...g, checked: !g.checked } : g
      ),
    }));
  }, []);

  const clearCheckedGroceries = useCallback(() => {
    setState((prev) => ({
      ...prev,
      groceryItems: prev.groceryItems.filter((g) => !g.checked),
    }));
  }, []);

  const addFamilyMember = useCallback((name: string, city: City) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      familyMembers: [
        ...prev.familyMembers,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: trimmed, city },
      ],
    }));
  }, []);

  const removeFamilyMember = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.filter((m) => m.id !== id),
    }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        hydrated,
        city: state.city,
        travelAutoSwitch: state.travelAutoSwitch,
        travelBannerCity,
        prayerSettings: state.prayerSettings,
        reminderSettings: state.reminderSettings,
        ayahTranslationId: state.ayahTranslationId,
        scheduledCount,
        deeds: state.deeds,
        qada: state.qada,
        isPremium: state.isPremium,
        mealPlan: state.mealPlan,
        groceryItems: state.groceryItems,
        familyMembers: state.familyMembers,
        setCity,
        setTravelAutoSwitch,
        dismissTravelBanner,
        updatePrayerSettings,
        setAyahTranslationId,
        toggleReminder,
        setSuhurMargin,
        rescheduleNow,
        detectCoarseLocation,
        toggleSelectedDeed,
        toggleDeedCompleted,
        updateQuranGoal,
        updateQada,
        resetQada,
        setIsPremium,
        saveMealPlanAndGroceries,
        toggleGroceryItem,
        clearCheckedGroceries,
        addFamilyMember,
        removeFamilyMember,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
