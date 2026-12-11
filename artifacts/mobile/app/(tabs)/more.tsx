import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import { Card, RowButton, SectionHeader } from '@/components/UI';

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isPremium } = useApp();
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
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>
          {STRINGS.more.title}
        </Text>

        <SectionHeader title={STRINGS.more.toolsSection} />
        <Card style={styles.menuCard}>
          <RowButton
            testID="more-charity"
            icon="heart"
            title={STRINGS.more.charityTitle}
            subtitle={STRINGS.more.charitySub}
            onPress={() => router.push('/charity')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-qibla"
            icon="compass"
            title={STRINGS.more.qiblaTitle}
            subtitle={STRINGS.more.qiblaSub}
            onPress={() => router.push('/qibla')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-qada"
            icon="calendar"
            title={STRINGS.more.qadaTitle}
            subtitle={STRINGS.more.qadaSub}
            onPress={() => router.push('/qada')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-reminders"
            icon="bell"
            title={STRINGS.more.remindersTitle}
            subtitle={STRINGS.more.remindersSub}
            onPress={() => router.push('/reminders')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-settings"
            icon="sliders"
            title={STRINGS.more.settingsTitle}
            subtitle={STRINGS.more.settingsSub}
            onPress={() => router.push('/settings')}
          />
        </Card>

        <SectionHeader title={STRINGS.more.premiumSection} />
        <Card style={styles.menuCard}>
          <RowButton
            testID="more-paywall"
            icon="star"
            title={STRINGS.more.paywallTitle}
            subtitle={
              isPremium ? STRINGS.more.paywallSubActive : STRINGS.more.paywallSubLocked
            }
            onPress={() => router.push('/paywall')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-meal-planner"
            icon="shopping-bag"
            title={STRINGS.more.mealPlannerTitle}
            subtitle={STRINGS.more.mealPlannerSub}
            onPress={() => router.push('/meal-planner')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-halal-check"
            icon="search"
            title={STRINGS.more.halalCheckTitle}
            subtitle={STRINGS.more.halalCheckSub}
            onPress={() => router.push('/halal-check')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <RowButton
            testID="more-family"
            icon="globe"
            title={STRINGS.more.familyTitle}
            subtitle={STRINGS.more.familySub}
            onPress={() => router.push('/family')}
          />
        </Card>

        <Card style={[styles.privacyCard, { backgroundColor: colors.accent, borderColor: colors.border }]}>
          <View style={styles.privacyHeader}>
            <Feather name="shield" size={18} color={colors.primary} />
            <Text style={[styles.privacyTitle, { color: colors.accentForeground }]}>
              {STRINGS.more.privacyTitle}
            </Text>
          </View>
          <Text style={[styles.privacyBody, { color: colors.accentForeground }]}>
            {STRINGS.more.privacyBody}
          </Text>
        </Card>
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
    marginBottom: 4,
  },
  menuCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  privacyCard: {
    marginTop: 20,
    gap: 6,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  privacyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  privacyBody: {
    fontSize: 13,
    lineHeight: 19,
  },
});
