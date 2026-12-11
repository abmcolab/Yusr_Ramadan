import React, { useMemo, useState } from 'react';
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
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import { getDateKey } from '@/lib/prayer';
import deedsData from '@/data/deeds.json';
import { Card, Chip, PrimaryButton, SectionHeader } from '@/components/UI';

type DeedCategory = 'quran' | 'dhikr' | 'charity' | 'prayer' | 'character' | 'community';
type DeedEffort = 'light' | 'medium' | 'deep';
type DeedTime = 'suhur' | 'morning' | 'midday' | 'evening' | 'night' | 'anytime';

interface DeedItem {
  id: string;
  title: string;
  category: DeedCategory;
  effort: DeedEffort;
  timeOfDay: DeedTime;
}

const DEEDS: DeedItem[] = deedsData as DeedItem[];
const QURAN_TOTAL_PAGES = 604;
const QURAN_TOTAL_JUZ = 30;

type SubTab = 'daily' | 'weekly' | 'catalog';

export default function PlanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    city,
    deeds,
    toggleSelectedDeed,
    toggleDeedCompleted,
    updateQuranGoal,
  } = useApp();

  const [subTab, setSubTab] = useState<SubTab>('daily');
  const [catFilter, setCatFilter] = useState<DeedCategory | 'all'>('all');
  const [timeFilter, setTimeFilter] = useState<DeedTime | 'all'>('all');

  const todayKey = useMemo(() => getDateKey(new Date(), city.tz), [city.tz]);
  const todayCompleted = deeds.completionsByDate[todayKey] ?? [];

  const activeDeeds = useMemo(
    () => DEEDS.filter((d) => deeds.selectedDeedIds.includes(d.id)),
    [deeds.selectedDeedIds]
  );

  const filteredCatalog = useMemo(() => {
    return DEEDS.filter((d) => {
      if (catFilter !== 'all' && d.category !== catFilter) return false;
      if (timeFilter !== 'all' && d.timeOfDay !== timeFilter) return false;
      return true;
    });
  }, [catFilter, timeFilter]);

  const weeklyDays = useMemo(() => {
    const now = new Date();
    const result: { key: string; label: string; done: number; total: number }[] = [];
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date(now.getTime() + offset * 86400000);
      const key = getDateKey(now, city.tz, offset);
      let label = key.slice(5);
      try {
        label = new Intl.DateTimeFormat('en-US', {
          timeZone: city.tz,
          weekday: 'short',
        }).format(d);
      } catch {
        // fallback
      }
      const completed = (deeds.completionsByDate[key] ?? []).filter((id) =>
        deeds.selectedDeedIds.includes(id)
      ).length;
      result.push({
        key,
        label,
        done: completed,
        total: deeds.selectedDeedIds.length,
      });
    }
    return result;
  }, [city.tz, deeds.completionsByDate, deeds.selectedDeedIds]);

  const quran = deeds.quran;
  const qTotal = quran.mode === 'pages' ? QURAN_TOTAL_PAGES : QURAN_TOTAL_JUZ;
  const qDone = quran.mode === 'pages' ? quran.completedPages : quran.completedJuz;
  const qPct = Math.min(100, Math.round((qDone / qTotal) * 100));

  const adjustQuran = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    if (quran.mode === 'pages') {
      const next = Math.max(0, Math.min(QURAN_TOTAL_PAGES, quran.completedPages + delta));
      updateQuranGoal({ completedPages: next });
    } else {
      const next = Math.max(0, Math.min(QURAN_TOTAL_JUZ, quran.completedJuz + delta));
      updateQuranGoal({ completedJuz: next });
    }
  };

  const handleToggleDeed = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleDeedCompleted(id, todayKey);
  };

  const topPad = Platform.OS === 'web' ? 67 : Math.max(insets.top, 16);
  const bottomPad = Platform.OS === 'web' ? 104 : insets.bottom + 90;

  const doneTodayCount = activeDeeds.filter((d) => todayCompleted.includes(d.id)).length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 8, paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>
          {STRINGS.plan.title}
        </Text>

        {/* Sub-tab segmented control */}
        <View style={[styles.segment, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          {(
            [
              { key: 'daily', label: STRINGS.plan.dailyTab },
              { key: 'weekly', label: STRINGS.plan.weeklyTab },
              { key: 'catalog', label: `${STRINGS.plan.catalogTab} (${DEEDS.length})` },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                testID={`plan-tab-${tab.key}`}
                onPress={() => setSubTab(tab.key)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.foreground : colors.mutedForeground },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {subTab === 'daily' ? (
          <>
            {/* Quran fixed-count goal card */}
            <Card style={styles.quranCard}>
              <View style={styles.quranHeader}>
                <View style={styles.quranTitleRow}>
                  <Feather name="book-open" size={18} color={colors.primary} />
                  <Text style={[styles.quranTitle, { color: colors.foreground }]}>
                    {STRINGS.plan.quranCardTitle}
                  </Text>
                </View>
                <View style={styles.modeChips}>
                  <Chip
                    label={STRINGS.plan.pagesMode}
                    selected={quran.mode === 'pages'}
                    onPress={() => updateQuranGoal({ mode: 'pages' })}
                  />
                  <Chip
                    label={STRINGS.plan.juzMode}
                    selected={quran.mode === 'juz'}
                    onPress={() => updateQuranGoal({ mode: 'juz' })}
                  />
                </View>
              </View>

              <View style={styles.quranStats}>
                <Text style={[styles.quranCount, { color: colors.foreground }]}>
                  {STRINGS.plan.completedOf(
                    qDone,
                    qTotal,
                    quran.mode === 'pages' ? 'pages' : 'juz'
                  )}
                </Text>
                <Text style={[styles.quranPct, { color: colors.primary }]}>{qPct}%</Text>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
                <View
                  style={[
                    styles.progressFill,
                    { backgroundColor: colors.primary, width: `${qPct}%` },
                  ]}
                />
              </View>

              <View style={styles.stepperRow}>
                <Pressable
                  testID="quran-dec"
                  onPress={() => adjustQuran(-1)}
                  style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
                >
                  <Feather name="minus" size={16} color={colors.foreground} />
                </Pressable>
                <Pressable
                  testID="quran-inc-1"
                  onPress={() => adjustQuran(1)}
                  style={[styles.stepBtnWide, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.stepBtnText, { color: colors.primaryForeground }]}>
                    +1 {quran.mode === 'pages' ? 'page' : 'juz'}
                  </Text>
                </Pressable>
                {quran.mode === 'pages' ? (
                  <Pressable
                    testID="quran-inc-5"
                    onPress={() => adjustQuran(5)}
                    style={[styles.stepBtnWide, { backgroundColor: colors.accent }]}
                  >
                    <Text style={[styles.stepBtnText, { color: colors.accentForeground }]}>
                      +5 pages
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>

            {/* Today's Checklist */}
            <SectionHeader
              title={STRINGS.plan.todayChecklist}
              rightText={STRINGS.plan.doneCount(doneTodayCount, activeDeeds.length)}
            />

            {activeDeeds.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Feather name="check-circle" size={28} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {STRINGS.plan.emptyChecklist}
                </Text>
                <PrimaryButton
                  label={STRINGS.plan.pickGoals}
                  onPress={() => setSubTab('catalog')}
                />
              </Card>
            ) : (
              <Card style={styles.listCard}>
                {activeDeeds.map((deed, idx) => {
                  const checked = todayCompleted.includes(deed.id);
                  return (
                    <Pressable
                      key={deed.id}
                      testID={`deed-check-${deed.id}`}
                      onPress={() => handleToggleDeed(deed.id)}
                      style={[
                        styles.deedRow,
                        idx > 0 && {
                          borderTopWidth: StyleSheet.hairlineWidth,
                          borderTopColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          {
                            borderColor: checked ? colors.primary : colors.border,
                            backgroundColor: checked ? colors.primary : 'transparent',
                          },
                        ]}
                      >
                        {checked ? (
                          <Feather name="check" size={14} color={colors.primaryForeground} />
                        ) : null}
                      </View>
                      <View style={styles.deedBody}>
                        <Text
                          style={[
                            styles.deedTitle,
                            {
                              color: checked ? colors.mutedForeground : colors.foreground,
                              textDecorationLine: checked ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {deed.title}
                        </Text>
                        <Text style={[styles.deedMeta, { color: colors.mutedForeground }]}>
                          {STRINGS.plan.categories[deed.category]} · {STRINGS.plan.times[deed.timeOfDay]} · {STRINGS.plan.efforts[deed.effort]}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </Card>
            )}
          </>
        ) : null}

        {subTab === 'weekly' ? (
          <>
            <SectionHeader title={STRINGS.plan.weeklySummary} />
            <Card>
              <Text style={[styles.weeklySub, { color: colors.mutedForeground }]}>
                {STRINGS.plan.weeklySubtitle}
              </Text>
              <View style={styles.barsRow}>
                {weeklyDays.map((d) => {
                  const ratio = d.total > 0 ? d.done / d.total : 0;
                  const isToday = d.key === todayKey;
                  return (
                    <View key={d.key} style={styles.barCol}>
                      <Text style={[styles.barCount, { color: colors.mutedForeground }]}>
                        {d.done}
                      </Text>
                      <View style={[styles.barTrack, { backgroundColor: colors.secondary }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: isToday ? colors.gold : colors.primary,
                              height: `${Math.max(ratio > 0 ? 12 : 0, Math.round(ratio * 100))}%`,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.barLabel,
                          {
                            color: isToday ? colors.foreground : colors.mutedForeground,
                            fontWeight: isToday ? '700' : '500',
                          },
                        ]}
                      >
                        {d.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </Card>

            <SectionHeader title={STRINGS.plan.todayChecklist} />
            <Card style={styles.listCard}>
              {activeDeeds.map((deed, idx) => {
                const countInWeek = weeklyDays.filter((wd) =>
                  (deeds.completionsByDate[wd.key] ?? []).includes(deed.id)
                ).length;
                return (
                  <View
                    key={deed.id}
                    style={[
                      styles.deedRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.deedBody}>
                      <Text style={[styles.deedTitle, { color: colors.foreground }]}>
                        {deed.title}
                      </Text>
                      <Text style={[styles.deedMeta, { color: colors.mutedForeground }]}>
                        {STRINGS.plan.categories[deed.category]}
                      </Text>
                    </View>
                    <Text style={[styles.weekRatio, { color: colors.primary }]}>
                      {countInWeek}/7
                    </Text>
                  </View>
                );
              })}
            </Card>
          </>
        ) : null}

        {subTab === 'catalog' ? (
          <>
            {/* Category filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Chip
                label={STRINGS.plan.allFilter}
                selected={catFilter === 'all'}
                onPress={() => setCatFilter('all')}
              />
              {(Object.keys(STRINGS.plan.categories) as DeedCategory[]).map((cat) => (
                <Chip
                  key={cat}
                  label={STRINGS.plan.categories[cat]}
                  selected={catFilter === cat}
                  onPress={() => setCatFilter(cat)}
                />
              ))}
            </ScrollView>

            {/* Time of day filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Chip
                label={STRINGS.plan.allFilter}
                selected={timeFilter === 'all'}
                onPress={() => setTimeFilter('all')}
              />
              {(Object.keys(STRINGS.plan.times) as DeedTime[]).map((t) => (
                <Chip
                  key={t}
                  label={STRINGS.plan.times[t]}
                  selected={timeFilter === t}
                  onPress={() => setTimeFilter(t)}
                />
              ))}
            </ScrollView>

            <Card style={styles.listCard}>
              {filteredCatalog.map((deed, idx) => {
                const selected = deeds.selectedDeedIds.includes(deed.id);
                return (
                  <Pressable
                    key={deed.id}
                    testID={`catalog-deed-${deed.id}`}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      toggleSelectedDeed(deed.id);
                    }}
                    style={[
                      styles.deedRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.deedBody}>
                      <Text style={[styles.deedTitle, { color: colors.foreground }]}>
                        {deed.title}
                      </Text>
                      <Text style={[styles.deedMeta, { color: colors.mutedForeground }]}>
                        {STRINGS.plan.categories[deed.category]} · {STRINGS.plan.times[deed.timeOfDay]} · {STRINGS.plan.efforts[deed.effort]}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.pickBadge,
                        {
                          backgroundColor: selected ? colors.primary : colors.secondary,
                        },
                      ]}
                    >
                      <Feather
                        name={selected ? 'check' : 'plus'}
                        size={15}
                        color={selected ? colors.primaryForeground : colors.foreground}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16 },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 14,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  quranCard: {
    gap: 12,
  },
  quranHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  quranTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quranTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modeChips: {
    flexDirection: 'row',
    gap: 6,
  },
  quranStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  quranCount: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  quranPct: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  stepBtn: {
    width: 42,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnWide: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  listCard: {
    padding: 0,
    overflow: 'hidden',
  },
  deedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deedBody: {
    flex: 1,
    gap: 2,
  },
  deedTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  deedMeta: {
    fontSize: 12,
  },
  weeklySub: {
    fontSize: 13,
    marginBottom: 16,
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    gap: 8,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    height: '100%',
  },
  barCount: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    flex: 1,
    width: 22,
    borderRadius: 999,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 999,
  },
  barLabel: {
    fontSize: 11,
  },
  weekRatio: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    gap: 8,
    paddingBottom: 10,
  },
  pickBadge: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
