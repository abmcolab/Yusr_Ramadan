import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { type HalalCheckResult, requestAiHalalCheck } from '@/lib/api';
import { Card, PrimaryButton, SectionHeader } from '@/components/UI';

export default function HalalCheckScreen() {
  const colors = useColors();
  const router = useRouter();
  const { isPremium } = useApp();

  const [dish, setDish] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HalalCheckResult | null>(null);
  const [checkedDish, setCheckedDish] = useState<string | null>(null);

  const handleCheck = async () => {
    const trimmed = dish.trim();
    if (!trimmed) return;
    Haptics.selectionAsync().catch(() => {});
    setLoading(true);
    const res = await requestAiHalalCheck(trimmed);
    setResult(res);
    setCheckedDish(trimmed);
    setLoading(false);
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
          {STRINGS.halalCheck.subtitle}
        </Text>

        <Card style={styles.formCard}>
          <TextInput
            testID="halal-dish-input"
            value={dish}
            onChangeText={setDish}
            placeholder={STRINGS.halalCheck.placeholder}
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="search"
            onSubmitEditing={handleCheck}
            style={[
              styles.input,
              {
                backgroundColor: colors.secondary,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />
          <PrimaryButton
            testID="halal-check-btn"
            label={loading ? STRINGS.halalCheck.checkingBtn : STRINGS.halalCheck.checkBtn}
            icon="search"
            onPress={handleCheck}
            disabled={loading || !dish.trim()}
          />
        </Card>

        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : result ? (
          <>
            <SectionHeader
              title={STRINGS.halalCheck.flagsTitle}
              rightText={checkedDish ?? undefined}
            />

            {result.flags.length === 0 ? (
              <Card style={styles.emptyFlagCard}>
                <Feather name="check-circle" size={20} color={colors.primary} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.flagTitle, { color: colors.foreground }]}>
                    {STRINGS.halalCheck.noFlagsTitle}
                  </Text>
                  <Text style={[styles.flagNote, { color: colors.mutedForeground }]}>
                    {STRINGS.halalCheck.noFlagsBody}
                  </Text>
                </View>
              </Card>
            ) : (
              <View style={styles.flagList}>
                {result.flags.map((f, idx) => (
                  <Card
                    key={`${f.category}-${idx}`}
                    style={[styles.flagCard, { borderColor: colors.gold }]}
                  >
                    <View style={[styles.catBadge, { backgroundColor: colors.goldMuted }]}>
                      <Text style={[styles.catBadgeText, { color: colors.gold }]}>
                        {STRINGS.halalCheck.categories[f.category]}
                      </Text>
                    </View>
                    <Text style={[styles.flagTitle, { color: colors.foreground }]}>
                      {f.ingredient}
                    </Text>
                    {f.note ? (
                      <Text style={[styles.flagNote, { color: colors.mutedForeground }]}>
                        {f.note}
                      </Text>
                    ) : null}
                  </Card>
                ))}
              </View>
            )}

            {result.typicalIngredients.length > 0 ? (
              <>
                <SectionHeader title={STRINGS.halalCheck.typicalTitle} />
                <Card>
                  <View style={styles.ingWrap}>
                    {result.typicalIngredients.map((ing) => (
                      <View
                        key={ing}
                        style={[styles.ingPill, { backgroundColor: colors.secondary }]}
                      >
                        <Text style={[styles.ingText, { color: colors.foreground }]}>{ing}</Text>
                      </View>
                    ))}
                  </View>
                </Card>
              </>
            ) : null}
          </>
        ) : null}

        <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
          {STRINGS.halalCheck.disclaimer}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  lockedWrap: { justifyContent: 'center', padding: 20 },
  lockedCard: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  lockedTitle: { fontSize: 18, fontWeight: '700' },
  lockedBody: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 4 },
  subtitle: { fontSize: 13, lineHeight: 19 },
  formCard: { gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  loaderWrap: { paddingVertical: 32, alignItems: 'center' },
  emptyFlagCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  flagList: { gap: 10 },
  flagCard: { gap: 6, borderWidth: 1 },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  flagTitle: { fontSize: 15, fontWeight: '700' },
  flagNote: { fontSize: 13, lineHeight: 19 },
  ingWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ingPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ingText: { fontSize: 13, fontWeight: '500' },
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
    textAlign: 'center',
  },
});
