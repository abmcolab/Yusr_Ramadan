import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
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
import { type NearbyListing, fetchNearbyListings } from '@/lib/api';
import { Card, Chip, PrimaryButton } from '@/components/UI';

type NearbyCategory = 'bazaars' | 'iftars';

export default function NearbyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { city } = useApp();

  const [category, setCategory] = useState<NearbyCategory>('bazaars');
  const [items, setItems] = useState<NearbyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await fetchNearbyListings({
        category,
        lat: city.lat,
        lng: city.lng,
      });

      setItems(res.items);
      setFromCache(res.fromCache);
      setError(res.error ?? null);
      setLoading(false);
      setRefreshing(false);
    },
    [category, city.lat, city.lng]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const openInMaps = (item: NearbyListing) => {
    Haptics.selectionAsync().catch(() => {});
    const encodedName = encodeURIComponent(`${item.name}, ${item.city}`);
    const url =
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?ll=${item.lat},${item.lng}&q=${encodedName}`
        : `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`;
    Linking.openURL(url).catch(() => {});
  };

  const renderBadge = (item: NearbyListing) => {
    if (item.type === 'official_bazaar') {
      return {
        label: STRINGS.nearby.officialBadge,
        bg: colors.accent,
        fg: colors.accentForeground,
      };
    }
    if (item.type === 'subsidized') {
      return {
        label: STRINGS.nearby.subsidizedBadge,
        bg: colors.accent,
        fg: colors.accentForeground,
      };
    }
    if (item.type === 'community_iftar') {
      return {
        label: STRINGS.nearby.iftarBadge,
        bg: colors.accent,
        fg: colors.accentForeground,
      };
    }
    if (item.sponsored) {
      return {
        label: STRINGS.nearby.featuredBadge,
        bg: colors.goldMuted,
        fg: colors.gold,
      };
    }
    return null;
  };

  const topPad = Platform.OS === 'web' ? 67 : Math.max(insets.top, 16);
  const bottomPad = Platform.OS === 'web' ? 104 : insets.bottom + 90;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 8, paddingBottom: bottomPad },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.screenTitle, { color: colors.foreground }]}>
            {STRINGS.nearby.title}
          </Text>
          <Text style={[styles.cityTag, { color: colors.mutedForeground }]}>
            {city.name}
          </Text>
        </View>

        {/* Filter Chips */}
        <View style={styles.chipRow}>
          <Chip
            testID="nearby-chip-bazaars"
            label={STRINGS.nearby.bazaarsChip}
            selected={category === 'bazaars'}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setCategory('bazaars');
            }}
          />
          <Chip
            testID="nearby-chip-iftars"
            label={STRINGS.nearby.iftarsChip}
            selected={category === 'iftars'}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setCategory('iftars');
            }}
          />
        </View>

        {category === 'bazaars' ? (
          <Text style={[styles.rankingNote, { color: colors.mutedForeground }]}>
            {STRINGS.nearby.rankingNote}
          </Text>
        ) : null}

        {fromCache ? (
          <View style={[styles.cacheBanner, { backgroundColor: colors.secondary }]}>
            <Feather name="wifi-off" size={14} color={colors.mutedForeground} />
            <Text style={[styles.cacheText, { color: colors.mutedForeground }]}>
              {STRINGS.nearby.cachedBanner}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error && items.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Feather name="alert-circle" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {error}
            </Text>
            <PrimaryButton
              label={STRINGS.nearby.retry}
              icon="refresh-cw"
              onPress={() => load(false)}
            />
          </Card>
        ) : items.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Feather name="map-pin" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {STRINGS.nearby.emptyTitle}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              {STRINGS.nearby.emptyBody}
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {items.map((item) => {
              const badge = renderBadge(item);
              return (
                <Card key={item.id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.badgeRow}>
                        {badge ? (
                          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.badgeText, { color: badge.fg }]}>
                              {badge.label}
                            </Text>
                          </View>
                        ) : null}
                        <Text style={[styles.metaCity, { color: colors.mutedForeground }]}>
                          {item.city}
                          {item.distanceKm !== null ? ` · ${item.distanceKm} km` : ''}
                        </Text>
                      </View>
                      <Text style={[styles.itemName, { color: colors.foreground }]}>
                        {item.name}
                      </Text>
                    </View>
                  </View>

                  {item.hours || item.eventTime ? (
                    <View style={styles.timeRow}>
                      <Feather name="clock" size={14} color={colors.mutedForeground} />
                      <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                        {item.eventTime ?? item.hours}
                      </Text>
                    </View>
                  ) : null}

                  <PrimaryButton
                    testID={`nearby-maps-${item.id}`}
                    label={STRINGS.nearby.openInMaps}
                    icon="external-link"
                    variant="secondary"
                    onPress={() => openInMaps(item)}
                  />
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  cityTag: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  rankingNote: {
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 17,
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
  },
  list: {
    gap: 12,
  },
  itemCard: {
    gap: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaCity: {
    fontSize: 12,
    fontWeight: '500',
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 13,
  },
});
