import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { STRINGS } from '@/constants/strings';
import { useApp } from '@/context/AppContext';
import { getQiblaBearing } from '@/lib/prayer';
import { Card, PrimaryButton } from '@/components/UI';

export default function QiblaScreen() {
  const colors = useColors();
  const { city } = useApp();

  const [heading, setHeading] = useState<number | null>(null);
  const [permGranted, setPermGranted] = useState<boolean>(Platform.OS === 'web');
  const [sensorError, setSensorError] = useState<string | null>(null);
  const wasAlignedRef = useRef(false);

  const qiblaBearing = useMemo(
    () => getQiblaBearing(city.lat, city.lng),
    [city.lat, city.lng]
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let active = true;

    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!active) return;
        if (!perm.granted) {
          setPermGranted(false);
          return;
        }
        setPermGranted(true);
        sub = await Location.watchHeadingAsync((data) => {
          if (!active) return;
          const deg = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
          if (Number.isFinite(deg)) {
            setHeading(deg);
          }
        });
      } catch {
        if (active) setSensorError(STRINGS.qibla.sensorUnavailable);
      }
    })();

    return () => {
      active = false;
      sub?.remove();
    };
  }, [permGranted]);

  const requestCompassPermission = async () => {
    if (Platform.OS === 'web') return;
    try {
      const req = await Location.requestForegroundPermissionsAsync();
      setPermGranted(req.granted);
    } catch {
      setSensorError(STRINGS.qibla.sensorUnavailable);
    }
  };

  // Angle to rotate the Qibla needle relative to phone's top edge
  const relativeAngle =
    heading !== null ? (qiblaBearing - heading + 360) % 360 : qiblaBearing;
  const signedDelta = relativeAngle > 180 ? relativeAngle - 360 : relativeAngle;
  const isAligned = heading !== null && Math.abs(signedDelta) <= 5;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const guidanceText =
    heading === null
      ? `${Math.round(qiblaBearing)}° ${STRINGS.qibla.fromNorth}`
      : isAligned
        ? STRINGS.qibla.aligned
        : signedDelta > 0
          ? `${STRINGS.qibla.turnRight} ${Math.round(Math.abs(signedDelta))}°`
          : `${STRINGS.qibla.turnLeft} ${Math.round(Math.abs(signedDelta))}°`;

  const dialSize = 260;
  const center = dialSize / 2;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.cityLabel, { color: colors.mutedForeground }]}>
          {city.name}, {city.country}
        </Text>

        {/* Compass Dial */}
        <Card style={styles.compassCard}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isAligned ? colors.primary : colors.secondary,
              },
            ]}
          >
            <Feather
              name={isAligned ? 'check-circle' : 'compass'}
              size={15}
              color={isAligned ? colors.primaryForeground : colors.foreground}
            />
            <Text
              style={[
                styles.statusText,
                {
                  color: isAligned ? colors.primaryForeground : colors.foreground,
                },
              ]}
            >
              {guidanceText}
            </Text>
          </View>

          <View style={styles.svgWrap}>
            <Svg width={dialSize} height={dialSize} viewBox={`0 0 ${dialSize} ${dialSize}`}>
              {/* Outer ring */}
              <Circle
                cx={center}
                cy={center}
                r={118}
                stroke={isAligned ? colors.primary : colors.border}
                strokeWidth={isAligned ? 3 : 2}
                fill={colors.background}
              />
              <Circle
                cx={center}
                cy={center}
                r={92}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="3 5"
                fill="none"
              />

              {/* Cardinal points rotated opposite to device heading so N stays true North */}
              {[
                { label: 'N', angle: 0, color: colors.destructive },
                { label: 'E', angle: 90, color: colors.mutedForeground },
                { label: 'S', angle: 180, color: colors.mutedForeground },
                { label: 'W', angle: 270, color: colors.mutedForeground },
              ].map((pt) => {
                const rad = (((pt.angle - (heading ?? 0)) - 90) * Math.PI) / 180;
                const x = center + Math.cos(rad) * 103;
                const y = center + Math.sin(rad) * 103 + 5;
                return (
                  <SvgText
                    key={pt.label}
                    x={x}
                    y={y}
                    fill={pt.color}
                    fontSize={13}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {pt.label}
                  </SvgText>
                );
              })}

              {/* Qibla needle */}
              {(() => {
                const rad = ((relativeAngle - 90) * Math.PI) / 180;
                const tipX = center + Math.cos(rad) * 84;
                const tipY = center + Math.sin(rad) * 84;
                const leftRad = rad + Math.PI / 2;
                const base1X = center + Math.cos(leftRad) * 9;
                const base1Y = center + Math.sin(leftRad) * 9;
                const base2X = center - Math.cos(leftRad) * 9;
                const base2Y = center - Math.sin(leftRad) * 9;
                const tailX = center - Math.cos(rad) * 32;
                const tailY = center - Math.sin(rad) * 32;
                return (
                  <>
                    <Line
                      x1={center}
                      y1={center}
                      x2={tailX}
                      y2={tailY}
                      stroke={colors.mutedForeground}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    <Polygon
                      points={`${tipX},${tipY} ${base1X},${base1Y} ${base2X},${base2Y}`}
                      fill={isAligned ? colors.primary : colors.gold}
                    />
                    <Circle cx={center} cy={center} r={7} fill={colors.foreground} />
                  </>
                );
              })()}
            </Svg>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
                {STRINGS.qibla.bearingLabel}
              </Text>
              <Text style={[styles.metricVal, { color: colors.foreground }]}>
                {qiblaBearing.toFixed(1)}°
              </Text>
            </View>
            <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />
            <View style={styles.metricBox}>
              <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
                {STRINGS.qibla.headingLabel}
              </Text>
              <Text style={[styles.metricVal, { color: colors.foreground }]}>
                {heading !== null ? `${Math.round(heading)}°` : '—'}
              </Text>
            </View>
          </View>
        </Card>

        {!permGranted && Platform.OS !== 'web' ? (
          <Card style={styles.hintCard}>
            <Text style={[styles.hintText, { color: colors.foreground }]}>
              {STRINGS.qibla.permissionNeeded}
            </Text>
            <PrimaryButton
              label={STRINGS.qibla.grantPermission}
              icon="compass"
              onPress={requestCompassPermission}
            />
          </Card>
        ) : null}

        {Platform.OS === 'web' ? (
          <Card style={[styles.hintCard, { backgroundColor: colors.accent }]}>
            <Text style={[styles.hintText, { color: colors.accentForeground }]}>
              {STRINGS.qibla.webFallback}
            </Text>
          </Card>
        ) : sensorError ? (
          <Card style={styles.hintCard}>
            <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
              {sensorError}
            </Text>
          </Card>
        ) : null}

        <Card style={styles.hintCard}>
          <View style={styles.calRow}>
            <Feather name="rotate-cw" size={16} color={colors.primary} />
            <Text style={[styles.hintText, { color: colors.mutedForeground, flex: 1 }]}>
              {STRINGS.qibla.calibrationHint}
            </Text>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 14 },
  cityLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  compassCard: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 16,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    width: '100%',
    paddingTop: 8,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 32,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  hintCard: {
    gap: 10,
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  hintText: {
    fontSize: 13,
    lineHeight: 19,
  },
});
