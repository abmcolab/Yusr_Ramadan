import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import {
  type CharityCampaign,
  countryNameToIso,
  fetchCharityCampaigns,
} from '@/lib/api';
import { Card, Chip, PrimaryButton } from '@/components/UI';

const CATEGORY_KEYS = Object.keys(
  STRINGS.charity.categories
) as (keyof typeof STRINGS.charity.categories)[];

const BASE_COUNTRIES = ['PS', 'YE', 'SD', 'PK', 'US', 'GB', 'CA'];

export default function CharityScreen() {
  const colors = useColors();
  const { city } = useApp();

  const [zakatVerified, setZakatVerified] = useState(true);
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [country, setCountry] = useState<string | undefined>(undefined);

  const [campaigns, setCampaigns] = useState<CharityCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const countryChips = useMemo(() => {
    const userIso = countryNameToIso(city.country);
    const set = new Set<string>(userIso ? [userIso, ...BASE_COUNTRIES] : BASE_COUNTRIES);
    return Array.from(set);
  }, [city.country]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await fetchCharityCampaigns({
        zakatVerified,
        category,
        country,
      });

      setCampaigns(res.campaigns);
      setFromCache(res.fromCache);
      setError(res.error ?? null);
      setLoading(false);
      setRefreshing(false);
    },
    [zakatVerified, category, country]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const openCampaign = (url: string) => {
    Haptics.selectionAsync().catch(() => {});
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {STRINGS.charity.subtitle}
        </Text>

        {/* Primary filter: Zakat Verified */}
        <View style={styles.topFilters}>
          <Chip
            testID="charity-zakat-toggle"
            label={STRINGS.charity.zakatVerifiedChip}
            selected={zakatVerified}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setZakatVerified((v) => !v);
            }}
          />
        </View>

        {/* Category chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          <Chip
            label={STRINGS.charity.allChip}
            selected={!category}
            onPress={() => setCategory(undefined)}
          />
          {CATEGORY_KEYS.map((key) => (
            <Chip
              key={key}
              label={STRINGS.charity.categories[key]}
              selected={category === key}
              onPress={() => setCategory(category === key ? undefined : key)}
            />
          ))}
        </ScrollView>

        {/* Country chips (country-level only) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          <Chip
            label={`${STRINGS.charity.allChip} countries`}
            selected={!country}
            onPress={() => setCountry(undefined)}
          />
          {countryChips.map((iso) => (
            <Chip
              key={iso}
              label={iso}
              selected={country === iso}
              onPress={() => setCountry(country === iso ? undefined : iso)}
            />
          ))}
        </ScrollView>

        {fromCache ? (
          <View style={[styles.cacheBanner, { backgroundColor: colors.secondary }]}>
            <Feather name="wifi-off" size={14} color={colors.mutedForeground} />
            <Text style={[styles.cacheText, { color: colors.mutedForeground }]}>
              {STRINGS.charity.cachedBanner}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error && campaigns.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Feather name="heart" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {STRINGS.charity.fallbackTitle}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              {error}
            </Text>
            <PrimaryButton
              label={STRINGS.charity.retry}
              icon="refresh-cw"
              onPress={() => load(false)}
            />
          </Card>
        ) : campaigns.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Feather name="search" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {STRINGS.charity.emptyTitle}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              {STRINGS.charity.emptyBody}
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {campaigns.map((c) => (
              <Card key={c.id} style={styles.campaignCard}>
                <View style={styles.metaRow}>
                  <Text
                    style={[styles.orgName, { color: colors.primary }]}
                    numberOfLines={1}
                  >
                    {c.organization}
                  </Text>
                  {c.zakatVerified ? (
                    <View style={[styles.zakatBadge, { backgroundColor: colors.accent }]}>
                      <Feather name="check-circle" size={11} color={colors.primary} />
                      <Text style={[styles.zakatText, { color: colors.accentForeground }]}>
                        Zakat
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={[styles.title, { color: colors.foreground }]}>
                  {c.title}
                </Text>

                {c.tagline ? (
                  <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
                    {c.tagline}
                  </Text>
                ) : null}

                <PrimaryButton
                  testID={`charity-open-${c.id}`}
                  label={STRINGS.charity.openCampaign}
                  icon="external-link"
                  onPress={() => openCampaign(c.url)}
                />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40 },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  topFilters: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  chipScroll: {
    gap: 8,
    paddingBottom: 10,
  },
  cacheBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
  },
  cacheText: {
    fontSize: 12,
    fontWeight: '500',
  },
  loaderWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  list: {
    gap: 12,
    marginTop: 4,
  },
  campaignCard: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orgName: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  zakatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  zakatText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  tagline: {
    fontSize: 13,
    lineHeight: 19,
  },
});
