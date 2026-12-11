import React, { useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import {
  CALCULATION_METHODS,
  CITIES,
  type HighLatKey,
  type MadhabKey,
} from '@/lib/prayer';
import { AYAH_TRANSLATIONS } from '@/lib/api';
import { Card, Chip, PrimaryButton, SectionHeader } from '@/components/UI';

export default function SettingsScreen() {
  const colors = useColors();
  const {
    city,
    travelAutoSwitch,
    prayerSettings,
    ayahTranslationId,
    setCity,
    setTravelAutoSwitch,
    updatePrayerSettings,
    setAyahTranslationId,
    detectCoarseLocation,
  } = useApp();

  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITIES.slice(0, 12);
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    ).slice(0, 25);
  }, [query]);

  const handleUseGps = async () => {
    setLocError(null);
    setLocating(true);
    const res = await detectCoarseLocation();
    setLocating(false);
    if (res.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (res.error === 'web') {
      setLocError(STRINGS.settings.webLocationNote);
    } else {
      setLocError(STRINGS.settings.permissionDenied);
    }
  };

  const openSystemSettings = () => {
    if (Platform.OS === 'web') return;
    try {
      Linking.openSettings();
    } catch {
      // ignore
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Location Section */}
        <SectionHeader title={STRINGS.settings.locationSection} />
        <Card style={styles.sectionCard}>
          <View style={styles.currentCityRow}>
            <Feather name="map-pin" size={18} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.currentCityName, { color: colors.foreground }]}>
                {city.name}, {city.country}
              </Text>
              <Text style={[styles.currentCitySub, { color: colors.mutedForeground }]}>
                {city.tz} · {city.lat.toFixed(2)}, {city.lng.toFixed(2)}
              </Text>
            </View>
          </View>

          <PrimaryButton
            testID="settings-use-gps"
            label={locating ? STRINGS.settings.locating : STRINGS.settings.useGps}
            icon="navigation"
            onPress={handleUseGps}
            disabled={locating}
          />

          {locError ? (
            <View style={[styles.errorBox, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.errorText, { color: colors.foreground }]}>
                {locError}
              </Text>
              {Platform.OS !== 'web' ? (
                <Pressable onPress={openSystemSettings} style={styles.linkBtn}>
                  <Text style={[styles.linkText, { color: colors.primary }]}>
                    {STRINGS.settings.openSettings}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.switchRow, { borderTopColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.foreground }]}>
                {STRINGS.settings.travelAutoSwitch}
              </Text>
              <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
                {STRINGS.settings.travelAutoSwitchSub}
              </Text>
            </View>
            <Switch
              testID="settings-travel-switch"
              value={travelAutoSwitch}
              onValueChange={setTravelAutoSwitch}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.primaryForeground}
            />
          </View>

          <TextInput
            testID="settings-city-search"
            value={query}
            onChangeText={setQuery}
            placeholder={STRINGS.settings.searchCityPlaceholder}
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.searchInput,
              {
                backgroundColor: colors.secondary,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />

          <View style={styles.cityList}>
            {filteredCities.length === 0 ? (
              <Text style={[styles.emptyCity, { color: colors.mutedForeground }]}>
                {STRINGS.settings.noCitiesFound}
              </Text>
            ) : (
              filteredCities.map((c) => {
                const selected = c.name === city.name && c.country === city.country;
                return (
                  <Pressable
                    key={`${c.name}-${c.country}`}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setCity(c);
                      setQuery('');
                    }}
                    style={[
                      styles.cityItem,
                      {
                        backgroundColor: selected ? colors.accent : 'transparent',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cityItemName, { color: colors.foreground }]}>
                        {c.name}
                      </Text>
                      <Text style={[styles.cityItemSub, { color: colors.mutedForeground }]}>
                        {c.country} · {c.tz}
                      </Text>
                    </View>
                    {selected ? (
                      <Feather name="check" size={16} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </View>
        </Card>

        {/* Prayer Calculation Settings */}
        <SectionHeader title={STRINGS.settings.calculationSection} />
        <Card style={styles.sectionCard}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            {STRINGS.settings.madhabLabel}
          </Text>
          <View style={styles.chipWrap}>
            {(['shafi', 'hanafi'] as MadhabKey[]).map((m) => (
              <Chip
                key={m}
                label={STRINGS.settings.madhabs[m]}
                selected={prayerSettings.madhab === m}
                onPress={() => updatePrayerSettings({ madhab: m })}
              />
            ))}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 12 }]}>
            {STRINGS.settings.highLatLabel}
          </Text>
          <View style={styles.chipWrap}>
            {(
              ['middleOfTheNight', 'seventhOfTheNight', 'twilightAngle'] as HighLatKey[]
            ).map((r) => (
              <Chip
                key={r}
                label={STRINGS.settings.highLatRules[r]}
                selected={prayerSettings.highLatRule === r}
                onPress={() => updatePrayerSettings({ highLatRule: r })}
              />
            ))}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 12 }]}>
            {STRINGS.settings.methodLabel}
          </Text>
          <View style={styles.methodList}>
            {CALCULATION_METHODS.map((m) => {
              const selected = prayerSettings.method === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    updatePrayerSettings({ method: m.key });
                  }}
                  style={[
                    styles.methodRow,
                    {
                      backgroundColor: selected ? colors.accent : 'transparent',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.methodLabel,
                      {
                        color: selected ? colors.accentForeground : colors.foreground,
                        fontWeight: selected ? '700' : '500',
                      },
                    ]}
                  >
                    {m.label}
                  </Text>
                  {selected ? (
                    <Feather name="check" size={16} color={colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 12 }]}>
            {STRINGS.settings.ayahTranslationLabel}
          </Text>
          <View style={styles.methodList}>
            {AYAH_TRANSLATIONS.map((t) => {
              const selected = ayahTranslationId === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setAyahTranslationId(t.id);
                  }}
                  style={[
                    styles.methodRow,
                    {
                      backgroundColor: selected ? colors.accent : 'transparent',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.methodLabel,
                      {
                        color: selected ? colors.accentForeground : colors.foreground,
                        fontWeight: selected ? '700' : '500',
                      },
                    ]}
                  >
                    {t.label}
                  </Text>
                  {selected ? (
                    <Feather name="check" size={16} color={colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  sectionCard: { gap: 12 },
  currentCityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  currentCityName: {
    fontSize: 16,
    fontWeight: '700',
  },
  currentCitySub: {
    fontSize: 12,
    marginTop: 2,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    gap: 6,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
  },
  linkBtn: {
    alignSelf: 'flex-start',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  cityList: {
    maxHeight: 240,
  },
  emptyCity: {
    fontSize: 13,
    paddingVertical: 8,
  },
  cityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityItemName: {
    fontSize: 14,
    fontWeight: '600',
  },
  cityItemSub: {
    fontSize: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodList: {
    gap: 4,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  methodLabel: {
    fontSize: 14,
  },
});
