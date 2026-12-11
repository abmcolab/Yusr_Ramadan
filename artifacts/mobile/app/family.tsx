import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import {
  CITIES,
  type City,
  computePrayerTimes,
  formatCountdown,
  formatTimeInTz,
  getNextRamadanEvent,
} from '@/lib/prayer';
import { Card, PrimaryButton, SectionHeader } from '@/components/UI';

export default function FamilyScreen() {
  const colors = useColors();
  const router = useRouter();
  const { isPremium, prayerSettings, familyMembers, addFamilyMember, removeFamilyMember } =
    useApp();

  const [name, setName] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<City>(CITIES[0]);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES.slice(0, 8);
    return CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    ).slice(0, 15);
  }, [cityQuery]);

  const handleAdd = () => {
    if (!name.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    addFamilyMember(name, selectedCity);
    setName('');
    setCityQuery('');
  };

  if (!isPremium) {
    return (
      <View style={[styles.root, styles.lockedWrap, { backgroundColor: colors.background }]}>
        <Card style={styles.lockedCard}>
          <Feather name="lock" size={28} color={colors.gold} />
          <Text style={[styles.lockedTitle, { color: colors.foreground }]}>
            {STRINGS.premium.lockedTitle}
          </Text>
          <Text style={[styles.lockedBody, { color: colors.mutedForeground }]}>
            {STRINGS.premium.lockedBody}
          </Text>
          <PrimaryButton
            label={STRINGS.premium.openPassBtn}
            icon="star"
            onPress={() => router.push('/paywall')}
          />
        </Card>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {STRINGS.family.subtitle}
        </Text>

        {familyMembers.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Feather name="globe" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {STRINGS.family.emptyTitle}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              {STRINGS.family.emptyBody}
            </Text>
          </Card>
        ) : (
          <View style={styles.memberList}>
            {familyMembers.map((m) => {
              const times = computePrayerTimes(m.city, prayerSettings, now, 0);
              const next = getNextRamadanEvent(m.city, prayerSettings, now);
              const localNow = (() => {
                try {
                  return new Intl.DateTimeFormat('en-US', {
                    timeZone: m.city.tz,
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(now);
                } catch {
                  return '';
                }
              })();

              return (
                <Card key={m.id} style={styles.memberCard}>
                  <View style={styles.memberHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: colors.foreground }]}>
                        {m.name}
                      </Text>
                      <Text style={[styles.memberCity, { color: colors.mutedForeground }]}>
                        {m.city.name}, {m.city.country}
                        {localNow ? ` · Local ${localNow}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        removeFamilyMember(m.id);
                      }}
                      hitSlop={8}
                    >
                      <Feather name="trash-2" size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </View>

                  <View style={styles.countdownRow}>
                    <View
                      style={[
                        styles.eventPill,
                        {
                          backgroundColor:
                            next.kind === 'iftar' ? colors.goldMuted : colors.accent,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.eventPillText,
                          {
                            color: next.kind === 'iftar' ? colors.gold : colors.primary,
                          },
                        ]}
                      >
                        {next.kind === 'iftar'
                          ? STRINGS.today.iftarIn
                          : STRINGS.today.suhurEndsIn}
                      </Text>
                    </View>
                    <Text style={[styles.countdownVal, { color: colors.foreground }]}>
                      {formatCountdown(next.remainingMs)}
                    </Text>
                  </View>

                  <View style={[styles.timesRow, { borderTopColor: colors.border }]}>
                    <Text style={[styles.timeItem, { color: colors.mutedForeground }]}>
                      {STRINGS.family.suhurEnds}:{' '}
                      <Text style={{ color: colors.foreground, fontWeight: '700' }}>
                        {formatTimeInTz(times.fajr, m.city.tz)}
                      </Text>
                    </Text>
                    <Text style={[styles.timeItem, { color: colors.mutedForeground }]}>
                      {STRINGS.family.iftarAt}:{' '}
                      <Text style={{ color: colors.gold, fontWeight: '700' }}>
                        {formatTimeInTz(times.maghrib, m.city.tz)}
                      </Text>
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        <SectionHeader title={STRINGS.family.addTitle} />
        <Card style={styles.formCard}>
          <TextInput
            testID="family-name-input"
            value={name}
            onChangeText={setName}
            placeholder={STRINGS.family.namePlaceholder}
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              {
                backgroundColor: colors.secondary,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />

          <Text style={[styles.selectedLabel, { color: colors.primary }]}>
            Selected city: {selectedCity.name}, {selectedCity.country}
          </Text>

          <TextInput
            testID="family-city-search"
            value={cityQuery}
            onChangeText={setCityQuery}
            placeholder={STRINGS.family.citySearchPlaceholder}
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              {
                backgroundColor: colors.secondary,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />

          <View style={styles.cityList}>
            {filteredCities.map((c) => {
              const picked = c.name === selectedCity.name && c.country === selectedCity.country;
              return (
                <Pressable
                  key={`${c.name}-${c.country}`}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSelectedCity(c);
                  }}
                  style={[
                    styles.cityRow,
                    {
                      backgroundColor: picked ? colors.accent : 'transparent',
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.cityText, { color: colors.foreground }]}>
                    {c.name}, {c.country}
                  </Text>
                  {picked ? <Feather name="check" size={15} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>

          <PrimaryButton
            testID="family-add-btn"
            label={STRINGS.family.addBtn}
            icon="plus"
            onPress={handleAdd}
            disabled={!name.trim()}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 44, gap: 12 },
  lockedWrap: { justifyContent: 'center', padding: 20 },
  lockedCard: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  lockedTitle: { fontSize: 18, fontWeight: '700' },
  lockedBody: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19 },
  emptyCard: { alignItems: 'center', paddingVertical: 26, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyBody: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  memberList: { gap: 10 },
  memberCard: { gap: 10 },
  memberHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  memberName: { fontSize: 17, fontWeight: '700' },
  memberCity: { fontSize: 12, marginTop: 2 },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  eventPillText: { fontSize: 12, fontWeight: '700' },
  countdownVal: {
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeItem: { fontSize: 13, fontVariant: ['tabular-nums'] },
  formCard: { gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  selectedLabel: { fontSize: 13, fontWeight: '700' },
  cityList: { maxHeight: 180 },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityText: { fontSize: 13, fontWeight: '500' },
});
