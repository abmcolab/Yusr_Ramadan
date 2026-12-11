import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import {
  computePrayerTimes,
  formatCountdown,
  formatTimeInTz,
  getDateKey,
  getNextRamadanEvent,
} from '@/lib/prayer';
import {
  type AyahOfTheDay,
  fetchAyahOfTheDay,
  getMealIdeaForDate,
} from '@/lib/api';
import { Card, SectionHeader } from '@/components/UI';

export default function TodayScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    city,
    prayerSettings,
    reminderSettings,
    ayahTranslationId,
    travelBannerCity,
    dismissTravelBanner,
  } = useApp();

  const [now, setNow] = useState<Date>(() => new Date());
  const [ayah, setAyah] = useState<AyahOfTheDay | null>(null);
  const [ayahLoading, setAyahLoading] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const dateKey = useMemo(
    () => getDateKey(now, city.tz),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate(), city.tz]
  );

  const mealIdea = useMemo(() => getMealIdeaForDate(dateKey), [dateKey]);

  useEffect(() => {
    let active = true;
    setAyahLoading(true);
    fetchAyahOfTheDay({ dateKey, translationId: ayahTranslationId }).then((res) => {
      if (!active) return;
      setAyah(res.ayah);
      setAyahLoading(false);
    });
    return () => {
      active = false;
    };
  }, [dateKey, ayahTranslationId]);

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${city.name}-${city.tz}-${prayerSettings.method}-${prayerSettings.madhab}-${prayerSettings.highLatRule}`;

  const todayTimes = useMemo(
    () => computePrayerTimes(city, prayerSettings, now, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey]
  );

  const nextEvent = useMemo(
    () => getNextRamadanEvent(city, prayerSettings, now),
    [city, prayerSettings, now]
  );

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: city.tz,
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(now);
    } catch {
      return now.toDateString();
    }
  }, [city.tz, now]);

  const rows = useMemo(() => {
    const nowMs = now.getTime();
    const list = [
      {
        key: 'fajr' as const,
        label: STRINGS.today.prayers.fajr,
        time: todayTimes.fajr,
        highlight: true,
        remEnabled: reminderSettings.enabled.fajr || reminderSettings.enabled.suhur,
      },
      {
        key: 'sunrise' as const,
        label: STRINGS.today.prayers.sunrise,
        time: todayTimes.sunrise,
        highlight: false,
        remEnabled: false,
      },
      {
        key: 'dhuhr' as const,
        label: STRINGS.today.prayers.dhuhr,
        time: todayTimes.dhuhr,
        highlight: false,
        remEnabled: reminderSettings.enabled.dhuhr,
      },
      {
        key: 'asr' as const,
        label: STRINGS.today.prayers.asr,
        time: todayTimes.asr,
        highlight: false,
        remEnabled: reminderSettings.enabled.asr,
      },
      {
        key: 'maghrib' as const,
        label: STRINGS.today.prayers.maghrib,
        time: todayTimes.maghrib,
        highlight: true,
        remEnabled: reminderSettings.enabled.iftar,
      },
      {
        key: 'isha' as const,
        label: STRINGS.today.prayers.isha,
        time: todayTimes.isha,
        highlight: false,
        remEnabled: reminderSettings.enabled.isha,
      },
    ];
    const nextIdx = list.findIndex((item) => item.time.getTime() > nowMs);
    return list.map((item, idx) => ({ ...item, isNext: idx === nextIdx }));
  }, [todayTimes, now, reminderSettings.enabled]);

  const topPad = Platform.OS === 'web' ? 67 : Math.max(insets.top, 16);
  const bottomPad = Platform.OS === 'web' ? 104 : insets.bottom + 90;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 8, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar: current city & settings */}
        <View style={styles.topRow}>
          <Pressable
            testID="today-city-btn"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.cityButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="map-pin" size={16} color={colors.primary} />
            <View style={styles.cityTextWrap}>
              <Text
                style={[styles.cityName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {city.name}
              </Text>
              <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
                {formattedDate}
              </Text>
            </View>
          </Pressable>

          <View style={styles.topActions}>
            <Pressable
              testID="today-qibla-btn"
              onPress={() => router.push('/qibla')}
              style={({ pressed }) => [
                styles.iconPill,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="compass" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              testID="today-reminders-btn"
              onPress={() => router.push('/reminders')}
              style={({ pressed }) => [
                styles.iconPill,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="bell" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              testID="today-settings-btn"
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [
                styles.iconPill,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="sliders" size={18} color={colors.foreground} />
            </Pressable>
          </View>
        </View>

        {/* Travel auto-switch banner */}
        {travelBannerCity ? (
          <View
            testID="travel-banner"
            style={[
              styles.banner,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <Feather name="navigation" size={16} color={colors.primary} />
            <Text style={[styles.bannerText, { color: colors.accentForeground }]}>
              {STRINGS.today.travelBanner(travelBannerCity)}
            </Text>
            <Pressable onPress={dismissTravelBanner} hitSlop={8}>
              <Feather name="x" size={16} color={colors.accentForeground} />
            </Pressable>
          </View>
        ) : null}

        {/* Hero Countdown Card */}
        <Card
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.card,
              borderColor: nextEvent.kind === 'iftar' ? colors.gold : colors.primary,
            },
          ]}
        >
          <View style={styles.heroHeader}>
            <View
              style={[
                styles.heroBadge,
                {
                  backgroundColor:
                    nextEvent.kind === 'iftar' ? colors.goldMuted : colors.accent,
                },
              ]}
            >
              <Feather
                name={nextEvent.kind === 'iftar' ? 'sunset' : 'moon'}
                size={14}
                color={nextEvent.kind === 'iftar' ? colors.gold : colors.primary}
              />
              <Text
                style={[
                  styles.heroBadgeText,
                  {
                    color: nextEvent.kind === 'iftar' ? colors.gold : colors.primary,
                  },
                ]}
              >
                {nextEvent.kind === 'iftar'
                  ? STRINGS.today.iftarIn
                  : STRINGS.today.suhurEndsIn}
              </Text>
            </View>
            {nextEvent.isTomorrow ? (
              <Text style={[styles.tomorrowTag, { color: colors.mutedForeground }]}>
                {STRINGS.today.tomorrow}
              </Text>
            ) : null}
          </View>

          <Text
            testID="countdown-value"
            style={[styles.countdownText, { color: colors.foreground }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatCountdown(nextEvent.remainingMs)}
          </Text>

          <View style={[styles.heroFooter, { borderTopColor: colors.border }]}>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>
                {STRINGS.today.suhurEndsAt}
              </Text>
              <Text style={[styles.heroStatVal, { color: colors.foreground }]}>
                {formatTimeInTz(todayTimes.fajr, city.tz)}
              </Text>
            </View>
            <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatLabel, { color: colors.mutedForeground }]}>
                {STRINGS.today.iftarAt}
              </Text>
              <Text style={[styles.heroStatVal, { color: colors.gold }]}>
                {formatTimeInTz(todayTimes.maghrib, city.tz)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Full Daily Schedule */}
        <SectionHeader
          title={STRINGS.today.todaysTimings}
          rightText={city.tz.replace(/_/g, ' ')}
        />
        <Card style={styles.scheduleCard}>
          {rows.map((row, index) => (
            <View
              key={row.key}
              style={[
                styles.prayerRow,
                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                row.isNext && { backgroundColor: colors.accent },
              ]}
            >
              <View style={styles.prayerLeft}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: row.isNext
                        ? colors.primary
                        : row.highlight
                          ? colors.gold
                          : colors.border,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.prayerLabel,
                    {
                      color: row.isNext ? colors.accentForeground : colors.foreground,
                      fontWeight: row.isNext || row.highlight ? '700' : '500',
                    },
                  ]}
                >
                  {row.label}
                </Text>
                {row.isNext ? (
                  <View style={[styles.nextPill, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.nextPillText, { color: colors.primaryForeground }]}>
                      {STRINGS.today.nextLabel}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.prayerRight}>
                {row.remEnabled ? (
                  <Feather name="bell" size={13} color={colors.mutedForeground} />
                ) : null}
                <Text
                  style={[
                    styles.prayerTime,
                    {
                      color: row.isNext ? colors.accentForeground : colors.foreground,
                      fontWeight: row.isNext || row.highlight ? '700' : '500',
                    },
                  ]}
                >
                  {formatTimeInTz(row.time, city.tz)}
                </Text>
              </View>
            </View>
          ))}
        </Card>

        {/* Ayah of the Day */}
        <SectionHeader
          title={STRINGS.today.ayahTitle}
          rightText={ayah?.verseKey}
        />
        <Card style={styles.ayahCard}>
          {ayahLoading ? (
            <Text style={[styles.ayahFallback, { color: colors.mutedForeground }]}>
              {STRINGS.today.ayahLoading}
            </Text>
          ) : ayah ? (
            <>
              <Text
                testID="ayah-arabic"
                style={[styles.ayahArabic, { color: colors.foreground }]}
              >
                {ayah.arabic}
              </Text>
              <Text
                testID="ayah-translation"
                style={[styles.ayahTranslation, { color: colors.foreground }]}
              >
                {ayah.translation}
              </Text>
              <Text style={[styles.ayahAttribution, { color: colors.mutedForeground }]}>
                {ayah.verseKey} · {ayah.translator} · {ayah.attribution}
              </Text>
            </>
          ) : (
            <Text style={[styles.ayahFallback, { color: colors.mutedForeground }]}>
              {STRINGS.today.ayahFallback}
            </Text>
          )}
        </Card>

        {/* Basic Meal Idea of the Day (local JSON) */}
        <SectionHeader title={STRINGS.today.mealTitle} />
        <Card style={styles.mealCard}>
          <View style={styles.mealRow}>
            <Text style={[styles.mealTag, { color: colors.primary }]}>
              {STRINGS.today.mealSuhur}
            </Text>
            <Text style={[styles.mealText, { color: colors.foreground }]}>
              {mealIdea.suhur}
            </Text>
          </View>
          <View style={[styles.mealDivider, { backgroundColor: colors.border }]} />
          <View style={styles.mealRow}>
            <Text style={[styles.mealTag, { color: colors.gold }]}>
              {STRINGS.today.mealIftar}
            </Text>
            <Text style={[styles.mealText, { color: colors.foreground }]}>
              {mealIdea.iftar}
            </Text>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  cityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cityTextWrap: { flex: 1 },
  cityName: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  dateText: {
    fontSize: 13,
    marginTop: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconPill: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  heroCard: {
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1.2,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  tomorrowTag: {
    fontSize: 12,
    fontWeight: '600',
  },
  countdownText: {
    fontSize: 52,
    fontWeight: '700',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroStatLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  heroStatVal: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  heroDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 14,
  },
  scheduleCard: {
    padding: 0,
    overflow: 'hidden',
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  prayerLabel: {
    fontSize: 15,
  },
  nextPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  nextPillText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  prayerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prayerTime: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  ayahCard: {
    gap: 10,
  },
  ayahArabic: {
    fontSize: 22,
    lineHeight: 38,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  ayahTranslation: {
    fontSize: 14,
    lineHeight: 21,
  },
  ayahAttribution: {
    fontSize: 11,
    fontWeight: '500',
  },
  ayahFallback: {
    fontSize: 13,
    lineHeight: 19,
  },
  mealCard: {
    gap: 10,
  },
  mealRow: {
    gap: 3,
  },
  mealTag: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mealText: {
    fontSize: 14,
    lineHeight: 20,
  },
  mealDivider: {
    height: StyleSheet.hairlineWidth,
  },
});
