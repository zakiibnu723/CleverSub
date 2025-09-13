import React, { forwardRef } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Video from 'react-native-video';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const { width, height } = Dimensions.get('window');

const VideoPlayer = forwardRef(({ 
  videoUri, 
  isPlaying, 
  onLoad, 
  onProgress, 
  onEnd, 
  currentSubtitle,
  subtitlePosition = { x: 0.5, y: 0.85 },
  subtitleScale = 1,
  videoDimensions = null
}, ref) => {
  
  const getSubtitleStyle = () => {
    const isPortrait = videoDimensions ? videoDimensions.height > videoDimensions.width : height > width;
    
    // Default positioning: center x, appropriate y for orientation
    const defaultY = isPortrait ? 0.6 : 0.75; // 40% from bottom for portrait, 25% for landscape
    const actualY = subtitlePosition.y || defaultY;
    const actualX = subtitlePosition.x || 0.5; // Center by default
    
    return {
      position: 'absolute',
      left: '8%',
      right: '8%',
      bottom: `${(1 - actualY) * 100}%`,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ scale: Math.max(0.8, Math.min(1.5, subtitleScale)) }],
    };
  };

  const getSubtitleTextStyle = () => {
    const isPortrait = videoDimensions ? videoDimensions.height > videoDimensions.width : height > width;
    
    return {
      ...TextStyles.subtitle,
      color: Colors.textPrimary,
      backgroundColor: 'rgba(0,0,0,0.85)',
      paddingVertical: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.sm,
      textAlign: 'center',
      fontSize: isPortrait ? 15 : 17,
      fontWeight: '700',
      lineHeight: isPortrait ? 20 : 24,
      maxWidth: '100%',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 5,
    };
  };

  return (
    <View style={styles.container}>
      <Video
        ref={ref}
        source={{ uri: videoUri }}
        style={styles.video}
        resizeMode="contain"
        paused={!isPlaying}
        onLoad={onLoad}
        onProgress={onProgress}
        onEnd={onEnd}
        // 30 FPS update cadence for smoother but efficient UI
        progressUpdateInterval={33}
        // Improve rendering stability on Android
        useTextureView={false}
        // Avoid resetting on layout changes
        repeat={false}
      />
      
      {/* Dynamic Subtitle Overlay */}
      {currentSubtitle && (
        <View style={getSubtitleStyle()}>
          <Text style={getSubtitleTextStyle()}>
            {currentSubtitle.text}
          </Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
    // Increase height to make timeline & seek operations clearer
    height: 220,
  },
  video: {
    width: '100%',
    height: '100%',
  },
});

export default VideoPlayer;
