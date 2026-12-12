import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useColors } from '@/hooks/useColors';

const launchVideo = require('../assets/videos/ramadan-launch.mp4');

interface LaunchVideoScreenProps {
  onComplete: () => void;
}

export function LaunchVideoScreen({ onComplete }: LaunchVideoScreenProps) {
  const colors = useColors();
  const player = useVideoPlayer(launchVideo);

  useEffect(() => {
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      onComplete();
    };

    const playbackFinished = player.addListener('playToEnd', finish);
    const playbackFailed = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') finish();
    });

    player.loop = false;
    player.muted = true;
    if (player.status === 'error') {
      finish();
    } else {
      player.play();
    }

    const fallback = setTimeout(finish, 10_000);

    return () => {
      clearTimeout(fallback);
      playbackFinished.remove();
      playbackFailed.remove();
      player.pause();
    };
  }, [onComplete, player]);

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <StatusBar style="light" />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
        playsInline
      />
    </View>
  );
}
