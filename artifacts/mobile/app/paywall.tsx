import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import { Card, PrimaryButton } from '@/components/UI';

export default function PaywallScreen() {
  const colors = useColors();
  const router = useRouter();
  const { isPremium, setIsPremium } = useApp();

  const handleToggle = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const next = !isPremium;
    setIsPremium(next);
    if (next) {
      router.back();
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card
          style={[
            styles.heroCard,
            { borderColor: isPremium ? colors.primary : colors.gold },
          ]}
        >
          <View
            style={[
              styles.badge,
              { backgroundColor: isPremium ? colors.accent : colors.goldMuted },
            ]}
          >
            <Feather
              name={isPremium ? 'check-circle' : 'star'}
              size={14}
              color={isPremium ? colors.primary : colors.gold}
            />
            <Text
              style={[
                styles.badgeText,
                { color: isPremium ? colors.accentForeground : colors.gold },
              ]}
            >
              {isPremium ? STRINGS.premium.badgeActive : STRINGS.premium.badgeLocked}
            </Text>
          </View>

          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            {STRINGS.premium.heroTitle}
          </Text>
          <Text style={[styles.heroBody, { color: colors.mutedForeground }]}>
            {STRINGS.premium.heroBody}
          </Text>
        </Card>

        <View style={styles.featureList}>
          {STRINGS.premium.features.map((f) => (
            <Card key={f.title} style={styles.featureCard}>
              <View style={[styles.iconWrap, { backgroundColor: colors.accent }]}>
                <Feather name={f.icon} size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.featureTitle, { color: colors.foreground }]}>
                  {f.title}
                </Text>
                <Text style={[styles.featureDesc, { color: colors.mutedForeground }]}>
                  {f.desc}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        <PrimaryButton
          testID="paywall-toggle-btn"
          label={isPremium ? STRINGS.premium.disableBtn : STRINGS.premium.unlockBtn}
          icon={isPremium ? 'lock' : 'unlock'}
          variant={isPremium ? 'secondary' : 'primary'}
          onPress={handleToggle}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 16 },
  heroCard: {
    borderWidth: 1.2,
    gap: 10,
    paddingVertical: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  featureList: {
    gap: 10,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  featureDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
});
