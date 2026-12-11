import React from 'react';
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
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import { Card, Chip, PrimaryButton, SectionHeader } from '@/components/UI';

const CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'PKR', 'INR', 'MYR', 'SAR', 'AED'];

export default function QadaScreen() {
  const colors = useColors();
  const { qada, updateQada, resetQada } = useApp();

  const remaining = Math.max(0, qada.missed - qada.madeUp);
  const perDayNum = parseFloat(qada.fidyaPerDay.replace(/[^0-9.]/g, '')) || 0;
  const runningTotal = qada.fidyaDays * perDayNum;

  const adjustMissed = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = Math.max(0, qada.missed + delta);
    updateQada({ missed: next, madeUp: Math.min(qada.madeUp, next) });
  };

  const adjustMadeUp = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = Math.max(0, Math.min(qada.missed, qada.madeUp + delta));
    updateQada({ madeUp: next });
  };

  const adjustFidyaDays = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    updateQada({ fidyaDays: Math.max(0, qada.fidyaDays + delta) });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {STRINGS.qada.subtitle}
        </Text>

        {/* Remaining summary */}
        <Card style={styles.summaryCard}>
          <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
            {STRINGS.qada.remainingFasts}
          </Text>
          <Text
            testID="qada-remaining"
            style={[styles.summaryValue, { color: colors.primary }]}
          >
            {remaining}
          </Text>
          <PrimaryButton
            testID="qada-mark-made-up"
            label={STRINGS.qada.markOneMadeUp}
            icon="check"
            disabled={remaining === 0}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              adjustMadeUp(1);
            }}
          />
        </Card>

        {/* Missed & Made-up counters */}
        <Card style={styles.countersCard}>
          <View style={styles.counterRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.counterLabel, { color: colors.foreground }]}>
                {STRINGS.qada.missedFasts}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                testID="qada-missed-dec"
                onPress={() => adjustMissed(-1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="minus" size={16} color={colors.foreground} />
              </Pressable>
              <Text style={[styles.counterVal, { color: colors.foreground }]}>
                {qada.missed}
              </Text>
              <Pressable
                testID="qada-missed-inc"
                onPress={() => adjustMissed(1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="plus" size={16} color={colors.foreground} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.counterRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.counterLabel, { color: colors.foreground }]}>
                {STRINGS.qada.madeUpFasts}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                testID="qada-madeup-dec"
                onPress={() => adjustMadeUp(-1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="minus" size={16} color={colors.foreground} />
              </Pressable>
              <Text style={[styles.counterVal, { color: colors.foreground }]}>
                {qada.madeUp}
              </Text>
              <Pressable
                testID="qada-madeup-inc"
                onPress={() => adjustMadeUp(1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="plus" size={16} color={colors.foreground} />
              </Pressable>
            </View>
          </View>
        </Card>

        {/* Fidya Calculator */}
        <SectionHeader title={STRINGS.qada.fidyaSection} />
        <Card style={styles.fidyaCard}>
          <View style={styles.counterRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.counterLabel, { color: colors.foreground }]}>
                {STRINGS.qada.fidyaDaysLabel}
              </Text>
              {remaining > 0 && qada.fidyaDays !== remaining ? (
                <Pressable onPress={() => updateQada({ fidyaDays: remaining })}>
                  <Text style={[styles.matchLink, { color: colors.primary }]}>
                    {STRINGS.qada.useRemaining} ({remaining})
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.stepper}>
              <Pressable
                testID="fidya-days-dec"
                onPress={() => adjustFidyaDays(-1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="minus" size={16} color={colors.foreground} />
              </Pressable>
              <Text style={[styles.counterVal, { color: colors.foreground }]}>
                {qada.fidyaDays}
              </Text>
              <Pressable
                testID="fidya-days-inc"
                onPress={() => adjustFidyaDays(1)}
                style={[styles.stepBtn, { backgroundColor: colors.secondary }]}
              >
                <Feather name="plus" size={16} color={colors.foreground} />
              </Pressable>
            </View>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            {STRINGS.qada.amountPerDay}
          </Text>
          <TextInput
            testID="fidya-amount-input"
            value={qada.fidyaPerDay}
            onChangeText={(txt) => updateQada({ fidyaPerDay: txt })}
            keyboardType="decimal-pad"
            placeholder="0"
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
            {STRINGS.qada.currencyLabel}
          </Text>
          <View style={styles.chipWrap}>
            {CURRENCIES.map((cur) => (
              <Chip
                key={cur}
                label={cur}
                selected={qada.currency === cur}
                onPress={() => updateQada({ currency: cur })}
              />
            ))}
          </View>

          <View style={[styles.totalBox, { backgroundColor: colors.goldMuted }]}>
            <Text style={[styles.totalLabel, { color: colors.gold }]}>
              {STRINGS.qada.runningTotal}
            </Text>
            <Text
              testID="fidya-total"
              style={[styles.totalVal, { color: colors.foreground }]}
            >
              {qada.currency} {runningTotal.toFixed(2)}
            </Text>
          </View>
        </Card>

        <Text style={[styles.neutralNote, { color: colors.mutedForeground }]}>
          {STRINGS.qada.neutralNote}
        </Text>

        <PrimaryButton
          label={STRINGS.qada.reset}
          variant="secondary"
          icon="rotate-ccw"
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            resetQada();
          }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 14 },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  summaryCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countersCard: {
    gap: 12,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  counterLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  matchLink: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterVal: {
    fontSize: 18,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  fidyaCard: {
    gap: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  totalVal: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  neutralNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});
