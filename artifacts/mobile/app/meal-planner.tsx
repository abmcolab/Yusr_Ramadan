import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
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
import { type GroceryCategory, requestAiMealPlan } from '@/lib/api';
import { Card, Chip, PrimaryButton, SectionHeader } from '@/components/UI';

const DIETS = ['Balanced', 'High Protein', 'Vegetarian', 'Low Carb'];
const BUDGETS = ['Budget-friendly', 'Moderate', 'Flexible'];
const CUISINES = [
  'Global',
  'South Asian',
  'Middle Eastern',
  'Mediterranean',
  'Southeast Asian',
  'East African',
];
const GROCERY_CATEGORIES: GroceryCategory[] = [
  'Produce',
  'Protein',
  'Pantry & Grains',
  'Dairy & Other',
];

export default function MealPlannerScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    isPremium,
    mealPlan,
    groceryItems,
    saveMealPlanAndGroceries,
    toggleGroceryItem,
    clearCheckedGroceries,
  } = useApp();

  const [tab, setTab] = useState<'plan' | 'grocery'>('plan');
  const [diet, setDiet] = useState('Balanced');
  const [budget, setBudget] = useState('Moderate');
  const [cuisine, setCuisine] = useState('Global');
  const [allergies, setAllergies] = useState('');
  const [pantry, setPantry] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkedCount = useMemo(
    () => groceryItems.filter((g) => g.checked).length,
    [groceryItems]
  );

  const groupedGroceries = useMemo(() => {
    return GROCERY_CATEGORIES.map((cat) => ({
      category: cat,
      items: groceryItems.filter((g) => g.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [groceryItems]);

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    Haptics.selectionAsync().catch(() => {});
    const res = await requestAiMealPlan({
      diet,
      allergies,
      budget,
      cuisine,
      pantry,
    });
    setLoading(false);
    if (res.error || res.days.length === 0) {
      setError(res.error ?? 'Could not generate a meal plan.');
      return;
    }
    saveMealPlanAndGroceries(res.days, res.groceries);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const handleShareGrocery = async () => {
    if (groceryItems.length === 0) return;
    Haptics.selectionAsync().catch(() => {});
    const lines: string[] = ['Ramadan Grocery List', ''];
    for (const group of groupedGroceries) {
      lines.push(`${group.category}:`);
      for (const item of group.items) {
        lines.push(`${item.checked ? '[x]' : '[ ]'} ${item.item}`);
      }
      lines.push('');
    }
    try {
      await Share.share({ message: lines.join('\n').trim() });
    } catch {
      // ignore cancelled share
    }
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
        <View style={styles.tabRow}>
          <Chip
            testID="meal-tab-plan"
            label={STRINGS.mealPlanner.planTab}
            selected={tab === 'plan'}
            onPress={() => setTab('plan')}
          />
          <Chip
            testID="meal-tab-grocery"
            label={`${STRINGS.mealPlanner.groceryTab}${groceryItems.length > 0 ? ` (${groceryItems.length})` : ''}`}
            selected={tab === 'grocery'}
            onPress={() => setTab('grocery')}
          />
        </View>

        {tab === 'plan' ? (
          <>
            <Card style={styles.formCard}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.dietLabel}
              </Text>
              <View style={styles.chipWrap}>
                {DIETS.map((d) => (
                  <Chip key={d} label={d} selected={diet === d} onPress={() => setDiet(d)} />
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.budgetLabel}
              </Text>
              <View style={styles.chipWrap}>
                {BUDGETS.map((b) => (
                  <Chip key={b} label={b} selected={budget === b} onPress={() => setBudget(b)} />
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.cuisineLabel}
              </Text>
              <View style={styles.chipWrap}>
                {CUISINES.map((c) => (
                  <Chip key={c} label={c} selected={cuisine === c} onPress={() => setCuisine(c)} />
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.allergiesLabel}
              </Text>
              <TextInput
                testID="meal-allergies-input"
                value={allergies}
                onChangeText={setAllergies}
                placeholder={STRINGS.mealPlanner.allergiesPlaceholder}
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

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.pantryLabel}
              </Text>
              <TextInput
                testID="meal-pantry-input"
                value={pantry}
                onChangeText={setPantry}
                placeholder={STRINGS.mealPlanner.pantryPlaceholder}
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

              <PrimaryButton
                testID="meal-generate-btn"
                label={
                  loading ? STRINGS.mealPlanner.generatingBtn : STRINGS.mealPlanner.generateBtn
                }
                icon="zap"
                onPress={handleGenerate}
                disabled={loading}
              />

              <Text style={[styles.privacyNote, { color: colors.mutedForeground }]}>
                {STRINGS.mealPlanner.privacyNote}
              </Text>

              {error ? (
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              ) : null}
            </Card>

            {loading ? (
              <View style={styles.loaderWrap}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : mealPlan && mealPlan.days.length > 0 ? (
              <View style={styles.dayList}>
                {mealPlan.days.map((d) => (
                  <Card key={d.day} style={styles.dayCard}>
                    <Text style={[styles.dayTitle, { color: colors.foreground }]}>{d.day}</Text>
                    <View style={styles.mealBlock}>
                      <Text style={[styles.mealTag, { color: colors.primary }]}>
                        {STRINGS.mealPlanner.suhurLabel}
                      </Text>
                      <Text style={[styles.mealText, { color: colors.foreground }]}>
                        {d.suhur}
                      </Text>
                    </View>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <View style={styles.mealBlock}>
                      <Text style={[styles.mealTag, { color: colors.gold }]}>
                        {STRINGS.mealPlanner.iftarLabel}
                      </Text>
                      <Text style={[styles.mealText, { color: colors.foreground }]}>
                        {d.iftar}
                      </Text>
                    </View>
                  </Card>
                ))}
              </View>
            ) : (
              <Card style={styles.emptyCard}>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {STRINGS.mealPlanner.emptyPlan}
                </Text>
              </Card>
            )}
          </>
        ) : (
          <>
            {groceryItems.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Feather name="shopping-bag" size={24} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {STRINGS.mealPlanner.emptyGrocery}
                </Text>
              </Card>
            ) : (
              <>
                <View style={styles.groceryActions}>
                  <Text style={[styles.checkedSummary, { color: colors.mutedForeground }]}>
                    {STRINGS.mealPlanner.checkedSummary(checkedCount, groceryItems.length)}
                  </Text>
                  <View style={styles.groceryBtnRow}>
                    {checkedCount > 0 ? (
                      <Pressable onPress={clearCheckedGroceries} style={styles.textBtn}>
                        <Text style={[styles.textBtnLabel, { color: colors.mutedForeground }]}>
                          {STRINGS.mealPlanner.clearCheckedBtn}
                        </Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      testID="grocery-share-btn"
                      onPress={handleShareGrocery}
                      style={[styles.sharePill, { backgroundColor: colors.primary }]}
                    >
                      <Feather name="share-2" size={13} color={colors.primaryForeground} />
                      <Text style={[styles.shareLabel, { color: colors.primaryForeground }]}>
                        {STRINGS.mealPlanner.shareBtn}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {groupedGroceries.map((group) => (
                  <View key={group.category}>
                    <SectionHeader title={group.category} />
                    <Card style={styles.groceryCard}>
                      {group.items.map((item, idx) => (
                        <Pressable
                          key={item.id}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            toggleGroceryItem(item.id);
                          }}
                          style={[
                            styles.groceryRow,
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
                                backgroundColor: item.checked ? colors.primary : 'transparent',
                                borderColor: item.checked ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            {item.checked ? (
                              <Feather name="check" size={13} color={colors.primaryForeground} />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.groceryText,
                              {
                                color: item.checked ? colors.mutedForeground : colors.foreground,
                                textDecorationLine: item.checked ? 'line-through' : 'none',
                              },
                            ]}
                          >
                            {item.item}
                          </Text>
                        </Pressable>
                      ))}
                    </Card>
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 44, gap: 14 },
  lockedWrap: { justifyContent: 'center', padding: 20 },
  lockedCard: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  lockedTitle: { fontSize: 18, fontWeight: '700' },
  lockedBody: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 4 },
  tabRow: { flexDirection: 'row', gap: 8 },
  formCard: { gap: 10 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  privacyNote: { fontSize: 11, lineHeight: 16 },
  errorText: { fontSize: 13, fontWeight: '600' },
  loaderWrap: { paddingVertical: 32, alignItems: 'center' },
  dayList: { gap: 10 },
  dayCard: { gap: 8 },
  dayTitle: { fontSize: 16, fontWeight: '700' },
  mealBlock: { gap: 2 },
  mealTag: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mealText: { fontSize: 14, lineHeight: 20 },
  divider: { height: StyleSheet.hairlineWidth },
  emptyCard: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  groceryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkedSummary: { fontSize: 13, fontWeight: '600' },
  groceryBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  textBtnLabel: { fontSize: 13, fontWeight: '600' },
  sharePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  shareLabel: { fontSize: 13, fontWeight: '700' },
  groceryCard: { padding: 0, overflow: 'hidden' },
  groceryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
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
  groceryText: { fontSize: 14, flex: 1, lineHeight: 20 },
});
