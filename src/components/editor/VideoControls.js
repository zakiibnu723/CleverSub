import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const VideoControls = ({ 
  isPlaying, 
  currentTime = 0, 
  videoDuration = 0, 
  onPlayPause, 
  onSeek,
  onRestart,
  formatTime = (t)=>'0:00' 
}) => {

  // Local slider state to avoid flicker while external time updates
  const [sliderValue, setSliderValue] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  const lastExternalTimeRef = useRef(currentTime);

  // Sync local slider when not sliding
  useEffect(() => {
    if (!isSliding && lastExternalTimeRef.current !== currentTime) {
      // Pastikan currentTime valid
      if (!isNaN(currentTime) && isFinite(currentTime)) {
        setSliderValue(currentTime);
        lastExternalTimeRef.current = currentTime;
      }
    }
  }, [currentTime, isSliding]);

  // Safe wrapper to avoid TypeError when parent forgets to pass onSeek
  const safeSeek = (target) => {
    if (typeof onSeek !== 'function') {
      console.warn('[VideoControls] onSeek prop is missing or not a function');
      return;
    }

    // If duration belum diketahui (0), izinkan loncat relatif tetap bekerja
    if (!videoDuration || videoDuration <= 0) {
      const t = Math.max(0, target);
      onSeek(t);
      return;
    }

    // Clamp normal ketika duration valid
    const clamped = Math.max(0, Math.min(videoDuration, target));
    onSeek(clamped);
  };

  const handlePlayPress = () => {
    if (!isPlaying && videoDuration > 0 && currentTime >= videoDuration - 0.1) {
      // Video ended, restart from beginning
      if (typeof onRestart === 'function') onRestart();
    } else if (typeof onPlayPause === 'function') {
      onPlayPause();
    }
  };


  const handleSlidingStart = () => {
    setIsSliding(true);
    // Debug log
    console.log('[VideoControls] Sliding start');
  };

  const handleValueChange = (val) => {
    setSliderValue(val);
    // Debug log
    console.log('[VideoControls] Value change:', val);
  };

  const handleSlidingComplete = (val) => {
    setIsSliding(false);
    // Debug log
    console.log('[VideoControls] Sliding complete:', val);
    safeSeek(val);
  };

  // displayedTime harus valid
  const displayedTime = isSliding ? sliderValue : currentTime;

  // Pastikan maximumValue minimal 1, value tidak NaN
  const maxValue = videoDuration && videoDuration > 0 ? videoDuration : 1;
  const sliderVal = Math.max(0, Math.min(isSliding ? sliderValue : currentTime, maxValue));

  // Layout: controls row (mini) at top center, slider below, time at bottom right
  return (
    <View style={styles.container}>
      {/* Mini Controls Row - top center */}
      <View style={styles.controlsRowMini}>
        <TouchableOpacity 
          style={styles.miniButton}
          onPress={() => {
            const target = (isSliding ? sliderValue : currentTime) - 10;
            setSliderValue(Math.max(0, target));
            safeSeek(target);
          }}
          accessibilityLabel="Mundur 10 detik"
        >
          <Icon name="replay-10" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.miniButton}
          onPress={handlePlayPress}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          <Icon 
            name={
              currentTime >= videoDuration - 0.1 
                ? "replay" 
                : isPlaying 
                  ? "pause" 
                  : "play-arrow"
            } 
            size={20} 
            color={Colors.primary} 
          />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.miniButton}
          onPress={() => {
            const base = isSliding ? sliderValue : currentTime;
            const target = base + 10;
            setSliderValue(Math.min(maxValue, target));
            safeSeek(target);
          }}
          accessibilityLabel="Maju 10 detik"
        >
          <Icon name="forward-10" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Timeline Slider - aesthetic, below controls */}
      <View style={styles.sliderContainerMini}>
        <Slider
          style={styles.sliderMini}
          minimumValue={0}
          maximumValue={maxValue}
          value={isNaN(sliderVal) ? 0 : sliderVal}
          onSlidingStart={handleSlidingStart}
          onValueChange={handleValueChange}
          onSlidingComplete={handleSlidingComplete}
          minimumTrackTintColor={Colors.primary}
          maximumTrackTintColor={Colors.border}
          thumbStyle={styles.sliderThumbMini}
          trackStyle={styles.sliderTrackMini}
          pointerEvents="auto"
        />
      </View>

      {/* Time - bottom right */}
      <View style={styles.timeRowMini}>
        <Text style={styles.timeTextMini}>{formatTime(displayedTime)} / {formatTime(videoDuration)}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    // paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: -20,
    marginBottom: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    minHeight: 80,
    justifyContent: 'center',
  },
  controlsRowMini: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginBottom: -4,
    marginTop: 2,
  },
  miniButton: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 6,
    marginHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 32,
    minHeight: 32,
    // shadowColor: Colors.primary,
    // shadowOffset: { width: 0, height: 1 },
    // shadowOpacity: 0.08,
    // shadowRadius: 2,
    elevation: 1,
  },
  sliderContainerMini: {
    marginTop: 2,
    marginBottom: 2,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sliderMini: {
    width: '100%',
    height: 28,
  },
  sliderThumbMini: {
    backgroundColor: Colors.primary,
    width: 12,
    height: 12,
    borderRadius: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  sliderTrackMini: {
    height: 3,
    borderRadius: 2,
  },
  timeRowMini: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: -8,
    marginRight: Spacing.md,
  },
  timeTextMini: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
    fontSize: 12,
    fontWeight: '500',
  },
});

export default VideoControls;
