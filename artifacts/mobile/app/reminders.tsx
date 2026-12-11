import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import {
  type ReminderEventKey,
  getNotificationPermissionStatus,
  requestNotificationPermission,
} from '@/lib/notifications';
import { Card, Chip, PrimaryButton, SectionHeader } from '@/components/UI';

const SUHUR_MARGINS = [15, 30, 45, 60, 90];
const EVENT_ORDER: ReminderEventKey[] = ['suhur', 'fajr', 'dhuhr', 'asr', 'iftar', 'isha'];

export default function RemindersScreen() {
  const colors = useColors();
  const {
    reminderSettings,
    scheduledCount,
    toggleReminder,
    setSuhurMargin,
    rescheduleNow,
  } = useApp();

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'undetermined' | 'web'>(
    Platform.OS === 'web' ? 'web' : 'undetermined'
  );

  useEffect(() => {
    getNotificationPermissionStatus().then(setPermStatus);
  }, []);

  const handleEnableNotifications = async () => {
    const status = await requestNotificationPermission();
    setPermStatus(status);
    if (status === 'granted') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await rescheduleNow();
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
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {STRINGS.reminders.subtitle}
        </Text>

        {/* Permission status card */}
        {permStatus === 'web' ? (
          <Card style={[styles.infoCard, { backgroundColor: colors.accent }]}>
            <Feather name="info" size={18} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.accentForeground }]}>
              {STRINGS.reminders.webNote}
            </Text>
          </Card>
        ) : permStatus !== 'granted' ? (
          <Card style={styles.permCard}>
            <View style={styles.permRow}>
              <Feather name="bell-off" size={20} color={colors.gold} />
              <Text style={[styles.permTitle, { color: colors.foreground }]}>
                {STRINGS.reminders.permissionNeeded}
              </Text>
            </View>
            <Text style={[styles.permBody, { color: colors.mutedForeground }]}>
              {permStatus === 'denied'
                ? STRINGS.reminders.permissionDenied
                : STRINGS.reminders.permissionBody}
            </Text>
            {permStatus === 'denied' ? (
              <PrimaryButton
                label={STRINGS.settings.openSettings}
                icon="settings"
                onPress={openSystemSettings}
              />
            ) : (
              <PrimaryButton
                testID="reminders-enable-btn"
                label={STRINGS.reminders.enableNotifications}
                icon="bell"
                onPress={handleEnableNotifications}
              />
            )}
          </Card>
        ) : (
          <Card style={[styles.infoCard, { backgroundColor: colors.accent }]}>
            <Feather name="check-circle" size={18} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.accentForeground }]}>
              {STRINGS.reminders.scheduledCount(scheduledCount)}
            </Text>
          </Card>
        )}

        {/* Suhur lead time */}
        <SectionHeader
          title={STRINGS.reminders.suhurMarginTitle}
          rightText={`${reminderSettings.suhurMarginMinutes} ${STRINGS.reminders.suhurMarginUnit}`}
        />
        <Card>
          <View style={styles.chipRow}>
            {SUHUR_MARGINS.map((m) => (
              <Chip
                key={m}
                testID={`suhur-margin-${m}`}
                label={`${m} min`}
                selected={reminderSettings.suhurMarginMinutes === m}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSuhurMargin(m);
                }}
              />
            ))}
          </View>
        </Card>

        {/* Toggleable events */}
        <SectionHeader title={STRINGS.reminders.eventsSection} />
        <Card style={styles.listCard}>
          {EVENT_ORDER.map((key, idx) => (
            <View
              key={key}
              style={[
                styles.eventRow,
                idx > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.eventLabel, { color: colors.foreground }]}>
                {STRINGS.reminders.events[key]}
              </Text>
              <Switch
                testID={`reminder-toggle-${key}`}
                value={reminderSettings.enabled[key]}
                onValueChange={() => {
                  Haptics.selectionAsync().catch(() => {});
                  toggleReminder(key);
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.primaryForeground}
              />
            </View>
          ))}
        </Card>

        {permStatus === 'granted' ? (
          <View style={{ marginTop: 16 }}>
            <PrimaryButton
              testID="reminders-refresh-btn"
              label={STRINGS.reminders.rescheduleNow}
              icon="refresh-cw"
              variant="secondary"
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                rescheduleNow();
              }}
            />
          </View>
        ) : null}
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
    marginBottom: 14,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  permCard: {
    gap: 10,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  permTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  permBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  listCard: {
    padding: 0,
    overflow: 'hidden',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  eventLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
