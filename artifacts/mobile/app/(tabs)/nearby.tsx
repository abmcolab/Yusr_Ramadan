import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { Card } from '@/components/UI';

export default function NearbyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 67 : Math.max(insets.top, 16);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: topPad + 8 },
      ]}
    >
      <Text style={[styles.screenTitle, { color: colors.foreground }]}>
        {STRINGS.nearby.title}
      </Text>

      <Card style={styles.emptyCard}>
        <View style={[styles.iconWrap, { backgroundColor: colors.accent }]}>
          <Feather name="map-pin" size={26} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {STRINGS.nearby.comingTitle}
        </Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>
          {STRINGS.nearby.comingBody}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 16,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 18,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 22,
    gap: 10,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
});
