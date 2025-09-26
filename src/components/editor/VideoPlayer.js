import React, { forwardRef, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, Platform } from 'react-native';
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
  subtitleStyle,
  currentTime = 0,
  perWordHighlightConfig = null,
  subtitlePosition = { x: 0.5, y: 0.85 },
  subtitleScale = 1,
  videoDimensions = null,
  activeWordIndex = -1,
  linebreakConfig = null,
}, ref) => {
  // Animated state for pop animation (native driver) to avoid per-frame JS re-renders
  const boxScaleAnim = useRef(new Animated.Value(1)).current;
  const activeWordIndexRef = useRef(-1);
  const lastSubtitleIdRef = useRef(null);
  // Measure flexibleBox row widths to emulate Text alignment behavior (block width = widest row)
  const row1WidthRef = useRef(0);
  const row2WidthRef = useRef(0);
  const [layoutTick, setLayoutTick] = React.useState(0);
  // Reset measurements when subtitle changes to avoid carrying width across segments
  useEffect(() => {
    row1WidthRef.current = 0;
    row2WidthRef.current = 0;
    setLayoutTick(t => t + 1);
  }, [currentSubtitle?.id]);
  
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
      // Keep overlay centered; internal containers handle alignment
      alignItems: 'center',
      justifyContent: 'center',
      // Allow full UI range 0.5–2.0; clamp gently just in case
      transform: [{ scale: Math.max(0.5, Math.min(2.0, subtitleScale)) }],
    };
  };

  const getSubtitleTextStyle = () => {
    const isPortrait = videoDimensions ? videoDimensions.height > videoDimensions.width : height > width;
    // Map template style to RN Text style
    const s = subtitleStyle || {};
    const fontColor = s.fontColor || Colors.textPrimary;
  const bg = s.backgroundColor != null ? s.backgroundColor : 'rgba(0,0,0,0.85)';
    const align = s.textAlign || 'center';
    const fSize = s.fontSize || (isPortrait ? 15 : 17);
    const fWeight = s.fontWeight || '700';
    const fFamily = s.fontFamily || undefined;
    const lineH = Math.round((isPortrait ? 20 : 24) * (fSize / (isPortrait ? 15 : 17)));
    const base = {
      ...TextStyles.subtitle,
      color: fontColor,
      backgroundColor: bg,
      paddingVertical: 2,
      paddingHorizontal: 4,
      borderRadius: 2,
      textAlign: align,
      fontSize: fSize,
      fontWeight: fWeight,
      lineHeight: lineH,
      maxWidth: '100%',
    };
    if (fFamily) base.fontFamily = fFamily;
    // Text shadow handling: Base Style shadow color is using secondColor template
    const shadowColor = s.secondColor || '#000000';
    const shadowOn = s.boxShadowEnabled !== false; // Enable shadow by default unless explicitly disabled
    
    if (shadowOn) {
      // Only shadow: extremely thick and extensive text shadow with darker color
      base.textShadowColor = shadowColor;
      base.textShadowOffset = { width: 0, height: 0 };
      base.textShadowRadius = 12; // Double the radius for maximum spread
    } else {
      // No shadow or stroke
      base.textShadowColor = 'transparent';
      base.textShadowOffset = { width: 0, height: 0 };
      base.textShadowRadius = 0;
    }
    
    // Remove box shadow properties - we use only textShadow now
    return base;
  };

  const toRgba = (hex, alpha=1) => {
    if (!hex || typeof hex !== 'string') return `rgba(255,255,255,${alpha})`;
    const m = hex.match(/^#([0-9a-fA-F]{6})$/);
    if (!m) return `rgba(255,255,255,${alpha})`;
    const intVal = parseInt(m[1], 16);
    const r = (intVal >> 16) & 255;
    const g = (intVal >> 8) & 255;
    const b = intVal & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  };

  // Resolve token like $main or $second@0.15 to actual rgba from template style
  const resolveTokenColor = (token, s) => {
    if (!token || typeof token !== 'string') return token;
    if (!token.startsWith('$')) return token;
    const [name, alphaPart] = token.slice(1).split('@');
    const alpha = alphaPart ? Math.max(0, Math.min(1, parseFloat(alphaPart))) : undefined;
    let baseColor = null;
    switch (name) {
      case 'main': baseColor = s.mainColor; break;
      case 'second': baseColor = s.secondColor; break;
      case 'third': baseColor = s.thirdColor; break;
      case 'fourth': baseColor = s.fourthColor; break;
      case 'font': baseColor = s.fontColor; break;
      case 'stroke': baseColor = s.strokeColor; break;
      default: baseColor = s[name] || s.fontColor; break;
    }
    if (!baseColor) return token;
    if (alpha != null) return toRgba(baseColor, isNaN(alpha) ? 1 : alpha);
    return baseColor;
  };

  const buildPerWordStyle = (baseStyle, pw) => {
    const s = subtitleStyle || {};
    const st = pw?.style || {};
    const resolved = {
      color: resolveTokenColor(st.color ?? '$main', s),
      backgroundColor: resolveTokenColor(st.backgroundColor ?? 'transparent', s),
      textShadowColor: resolveTokenColor(st.shadowColor ?? 'transparent', s),
      // textShadowRadius: 4,
      // textShadowOffset: { width: st.shadowOffsetX ?? 0, height: st.shadowOffsetY ?? 0 },
      // borderRadius: st.borderRadius ?? baseStyle.borderRadius,
      // paddingHorizontal: st.paddingHorizontal ?? 0,
      // paddingVertical: st.paddingVertical ?? 0,
    };
    // Stroke approximation using textShadow with extra radius if strokeWidth > 0
    // Now gated by global boxShadowEnabled toggle so user can disable both shadow and stroke effect
    const globalShadowOn = (subtitleStyle?.boxShadowEnabled !== false); // default ON
    if (globalShadowOn && (st.strokeWidth ?? 0) > 0) {
      resolved.textShadowColor = resolveTokenColor(st.strokeColor ?? '$stroke', s);
      resolved.textShadowRadius = Math.min(6, (st.strokeWidth || 1) * 1.2 + 0.8);
      resolved.textShadowOffset = { width: 0, height: 0 };
    } else if (!globalShadowOn) {
      // Ensure shadow fully removed when toggled off
      resolved.textShadowColor = 'transparent';
      resolved.textShadowRadius = 0;
      resolved.textShadowOffset = { width: 0, height: 0 };
    }
    return resolved;
  };

  const renderKaraokeText = () => {
    const baseStyle = getSubtitleTextStyle();
    const s = subtitleStyle || {};
    const pw = perWordHighlightConfig || { enabled: false };
    const windowPre = Math.max(0, parseFloat(pw?.window?.pre ?? 0.0));
    const windowPost = Math.max(0, parseFloat(pw?.window?.post ?? 0.0));
    const dimOpacity = Math.max(0, Math.min(1, pw?.style?.dimOpacity ?? 0.4));
    const activeStyle = buildPerWordStyle(baseStyle, pw);
    const mainColor = activeStyle.color || s.mainColor || s.fontColor || '#FFFFFF';
    const dimColor = toRgba(s.fontColor || '#FFFFFF', dimOpacity);
    const words = Array.isArray(currentSubtitle?.words) ? currentSubtitle.words : [];
    
    if (!words.length) {
      // Respect forced newline when lineBreakEnabled for karaoke presets
      let textOut = currentSubtitle?.text || '';
      if (linebreakConfig?.lineBreakEnabled && textOut.indexOf('\n') === -1) {
        // Try to split by middle word for two lines with slight bias to first longer
        const parts = textOut.split(/\s+/).filter(Boolean);
        if (parts.length > 1) {
          const mid = Math.ceil(parts.length / 2);
          const firstLen = parts.slice(0, mid).join(' ').length;
          const secondLen = parts.slice(mid).join(' ').length;
          const splitIdx = firstLen >= secondLen ? mid : Math.max(1, mid - 1);
          textOut = parts.slice(0, splitIdx).join(' ') + '\n' + parts.slice(splitIdx).join(' ');
        }
      }
      return <Text style={baseStyle}>{textOut}</Text>;
    }

    // Check if we should use flexible box rendering
    if (pw?.renderMode === 'flexibleBox') {
      return renderFlexibleBoxText(words, baseStyle, pw, windowPre, windowPost, dimOpacity, activeStyle, dimColor);
    }

    // Default per-word text rendering (index-driven for performance)
    const children = [];
    
    // Build active and inactive word styles
    const activeWordStyle = buildPerWordStyle(baseStyle, { style: pw?.style?.activeWord || {} });
    const inactiveWordStyle = buildPerWordStyle(baseStyle, { style: pw?.style?.inactiveWord || {} });
    
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      // Safety checks for word timing - log and skip words with invalid timing
      if (typeof w.start !== 'number' || typeof w.end !== 'number' || w.start < 0 || w.end < 0 || w.end <= w.start) {
        console.warn('[VideoPlayer] Invalid word timing:', w);
        // Render word as dimmed to avoid skipping it entirely
        children.push(
          <Text key={`w-${i}`} style={[baseStyle, { color: dimColor, backgroundColor: 'transparent', opacity: dimOpacity }]}>
            {w.text || ''}
          </Text>
        );
        if (i < words.length - 1) children.push(' ');
        continue;
      }
      
      // Drive active state purely from activeWordIndex for smooth, low-overhead updates
      const isOn = (i === activeWordIndex);
      // Keep simple opacity step to avoid per-frame recomputation
      const opacity = isOn ? 1 : dimOpacity;
      
      // Apply active or inactive word styling
      const wordStyle = isOn 
        ? { ...activeWordStyle, opacity }
        : { ...inactiveWordStyle, opacity };
      
      children.push(
        <Text key={`w-${i}`} style={[baseStyle, wordStyle]}>
          {w.text}
        </Text>
      );
      // Add space except after last word
      if (i < words.length - 1) children.push(' ');
    }
    // If lineBreakEnabled, wrap words into two centered lines by injecting a break near the middle
    if (linebreakConfig?.lineBreakEnabled) {
      // Build two arrays of children split around midpoint by word count
      const mid = Math.ceil(words.length / 2);
      const first = children.slice(0, (mid * 2) - 1); // account for spaces inserted between words
      const second = children.slice((mid * 2) - 1);
      return (
        <Text style={baseStyle}>
          {first}
          {'\n'}
          {second}
        </Text>
      );
    }
    return <Text style={baseStyle}>{children}</Text>;
  };

  const renderFlexibleBoxText = (words, baseStyle, pw, windowPre, windowPost, dimOpacity, activeStyle, dimColor) => {
    const leadMs = 30; // ms ahead to compensate for render pipeline lag
    const adjustedTime = currentTime + (leadMs / 1000);
    const s = subtitleStyle || {};

    // Build base box color/shadow from config with full configurability
    const resolvedBoxBg = resolveTokenColor(pw?.style?.boxBackgroundColor || '$second@0.85', s);
    const boxBorderRadius = pw?.style?.boxBorderRadius ?? 8;
    const boxPadH = pw?.style?.boxPaddingHorizontal ?? 4;
    const boxPadV = pw?.style?.boxPaddingVertical ?? 2;
    const boxShadowColor = resolveTokenColor(pw?.style?.boxShadowColor || '$second@0.3', s);
    const boxShadowRadius = pw?.style?.boxShadowRadius ?? 6;
    const boxShadowOffsetX = pw?.style?.boxShadowOffsetX ?? 0;
    const boxShadowOffsetY = pw?.style?.boxShadowOffsetY ?? 1;
    const boxShadowOpacity = pw?.style?.boxShadowOpacity ?? 0.8;
    const boxBorderWidth = pw?.style?.boxBorderWidth ?? 0;
    const boxBorderColor = resolveTokenColor(pw?.style?.boxBorderColor || 'transparent', s);
    const boxMarginH = pw?.style?.boxMarginHorizontal ?? 0;
    const boxMarginV = pw?.style?.boxMarginVertical ?? 0;

  // Animation config with pop scale - use more responsive timing
  const animConfig = pw?.animation || {};
  const scaleFrom = animConfig.scaleFrom || 0.85;
  const scaleTo = animConfig.scaleTo || 1.03;
  const scaleBack = animConfig.scaleBack || 1.0;
  const inMs = Math.max(30, parseFloat(animConfig.inMs || 150)); // ms
  const outMs = Math.max(30, parseFloat(animConfig.outMs || 120)); // ms

    // Check active and inactive word styles
    const activeWordStyle = buildPerWordStyle(baseStyle, { style: pw?.style?.activeWord || {} });
    const inactiveWordStyle = buildPerWordStyle(baseStyle, { style: pw?.style?.inactiveWord || {} });

    // Use a clean text style that preserves font properties but removes spacing/padding
    const cleanTextStyle = {
      fontSize: baseStyle.fontSize,
      fontWeight: baseStyle.fontWeight,
      fontFamily: baseStyle.fontFamily,
      lineHeight: baseStyle.lineHeight,
      textAlign: baseStyle.textAlign,
      backgroundColor: 'transparent',
    };
    // Honor global shadow (secondColor) also in flexibleBox mode (previously lost)
    const globalShadowOn = (subtitleStyle?.boxShadowEnabled !== false);
    if (globalShadowOn) {
      cleanTextStyle.textShadowColor = subtitleStyle?.secondColor || '#000000';
      cleanTextStyle.textShadowRadius = 12; // same spread as base style
      cleanTextStyle.textShadowOffset = { width: 0, height: 0 };
    }
    // Capture template backgroundColor (was ignored in flexibleBox). Only apply if not transparent.
    const templateBg = subtitleStyle?.backgroundColor && subtitleStyle.backgroundColor !== 'transparent'
      ? subtitleStyle.backgroundColor
      : null;

  const children = [];
  // Fit-content container with alignSelf based on textAlign to avoid stretching to edges
  const align = (subtitleStyle?.textAlign || 'center');
  const mappedAlignSelf = align === 'left' ? 'flex-start' : (align === 'right' ? 'flex-end' : 'center');
  const inlineContainerStyle = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    alignSelf: mappedAlignSelf,
  };

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      
      // Safety check
      if (typeof w.start !== 'number' || typeof w.end !== 'number' || w.start < 0 || w.end < 0 || w.end <= w.start) {
        children.push(
          <Text key={`word-${i}`} style={[cleanTextStyle, { color: dimColor, opacity: dimOpacity }]}>
            {w.text || ''}
          </Text>
        );
        if (i < words.length - 1) children.push(' ');
        continue;
      }

    // Determine active word via prop (computed upstream for smoother updates)
    const isOn = i === activeWordIndex;

      // Text color based on state - use active/inactive word styles
      const textColor = isOn
        ? (activeWordStyle.color || cleanTextStyle.color || baseStyle.color)
        : (inactiveWordStyle.color || dimColor);

      // Wrap each word in a relative container to position the box exactly behind it
      children.push(
        <View key={`wc-${i}`} style={{ position: 'relative' }}>
          {/* Box element positioned absolutely behind the text */}
          {isOn && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: -boxPadH - boxMarginH,
                right: -boxPadH - boxMarginH,
                top: -boxPadV - boxMarginV,
                bottom: -boxPadV - boxMarginV,
                backgroundColor: resolvedBoxBg,
                borderRadius: boxBorderRadius,
                borderWidth: boxBorderWidth,
                borderColor: boxBorderColor,
                shadowColor: boxShadowColor,
                shadowRadius: boxShadowRadius,
                shadowOffset: { width: boxShadowOffsetX, height: boxShadowOffsetY },
                shadowOpacity: boxShadowOpacity,
                elevation: 3,
                opacity: 1,
                transform: [{ scale: boxScaleAnim }],
                // Hint GPU compositing for Android
                renderToHardwareTextureAndroid: true,
                // iOS rasterization may help when scaling
                ...(Platform.OS === 'ios' ? { shouldRasterizeIOS: true } : {}),
              }}
            />
          )}
          <Text style={[cleanTextStyle, { color: textColor, opacity: isOn ? 1 : dimOpacity }]}>
            {w.text || ''}
          </Text>
        </View>
      );
      
      // Add space except after last word - use Text component to maintain consistent spacing
      if (i < words.length - 1) {
        children.push(
          <Text key={`sp-${i}`} style={cleanTextStyle}>{' '}</Text>
        );
      }
    }

    // For flexibleBox mode, if lineBreakEnabled, split into two rows visually
    if (linebreakConfig?.lineBreakEnabled && words.length > 1) {
      const mid = Math.ceil(words.length / 2);
      const firstRow = children.slice(0, (mid * 2) - 1);
      const secondRow = children.slice((mid * 2) - 1);
      // Measure row widths and use the max as block width to emulate Text two-line alignment
      let measuring = false;
      const onRow1Layout = (e) => {
        const w = e?.nativeEvent?.layout?.width || 0;
        if (Math.abs(w - row1WidthRef.current) > 0.5) { row1WidthRef.current = w; if (!measuring) { measuring = true; requestAnimationFrame(() => { setLayoutTick(t => t + 1); measuring = false; }); } }
      };
      const onRow2Layout = (e) => {
        const w = e?.nativeEvent?.layout?.width || 0;
        if (Math.abs(w - row2WidthRef.current) > 0.5) { row2WidthRef.current = w; if (!measuring) { measuring = true; requestAnimationFrame(() => { setLayoutTick(t => t + 1); measuring = false; }); } }
      };
      const blockW = Math.max(row1WidthRef.current || 0, row2WidthRef.current || 0);
      const alignItemsRow = align === 'left' ? 'flex-start' : (align === 'right' ? 'flex-end' : 'center');
      return (
        <View style={{ alignItems: 'center' }}>
          <View style={[ templateBg ? { backgroundColor: templateBg, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 } : null ]}>
            <View
              onLayout={onRow1Layout}
              style={[{ minWidth: blockW > 0 ? blockW : undefined, alignItems: alignItemsRow, marginBottom: 2 }]}
            >
              <View style={inlineContainerStyle}>{firstRow}</View>
            </View>
            <View
              onLayout={onRow2Layout}
              style={[{ minWidth: blockW > 0 ? blockW : undefined, alignItems: alignItemsRow }]}
            >
              <View style={inlineContainerStyle}>{secondRow}</View>
            </View>
          </View>
        </View>
      );
    }
    // Single-line or non-forced-break: fit-content container aligned by textAlign
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={[ templateBg ? { backgroundColor: templateBg, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 } : null, { alignItems: align === 'left' ? 'flex-start' : (align === 'right' ? 'flex-end' : 'center') } ]}>
          <View style={inlineContainerStyle}>{children}</View>
        </View>
      </View>
    );
  };

  // Exponential ease out for ultra-smooth animations
  const easeOutExpo = (x) => {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  };

  // Smooth easing function for better animation
  const smoothEase = (t) => {
    // Use easeOutExpo for smoother animation
    return easeOutExpo(t);
  };

  // Ease in/out function for smooth animation
  const easeInOut = (t) => {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  };

  // Drive native pop animation when active word changes (flexibleBox mode)
  useEffect(() => {
    const pw = perWordHighlightConfig || {};
    if (!pw.enabled || pw.renderMode !== 'flexibleBox') return;
    // Animation config
    const animConfig = pw?.animation || {};
    const scaleFrom = animConfig.scaleFrom || 0.85;
    const scaleTo = animConfig.scaleTo || 1.03;
    const scaleBack = animConfig.scaleBack || 1.0;
    const inMs = Math.max(30, parseFloat(animConfig.inMs || 150));
    const outMs = Math.max(30, parseFloat(animConfig.outMs || 120));
    const newIdx = activeWordIndex;
    if (newIdx !== activeWordIndexRef.current || lastSubtitleIdRef.current !== currentSubtitle?.id) {
      activeWordIndexRef.current = newIdx;
      lastSubtitleIdRef.current = currentSubtitle?.id;
      if (newIdx >= 0 && animConfig.type === 'pop') {
        // Restart native-driven pop animation
        boxScaleAnim.stopAnimation();
        boxScaleAnim.setValue(scaleFrom);
        Animated.sequence([
          Animated.timing(boxScaleAnim, { toValue: scaleTo, duration: inMs, useNativeDriver: true, easing: (t) => easeOutExpo(t) }),
          Animated.timing(boxScaleAnim, { toValue: scaleBack, duration: outMs, useNativeDriver: true, easing: (t) => easeOutExpo(t) }),
        ]).start();
      }
    }
  }, [activeWordIndex, perWordHighlightConfig, currentSubtitle?.id]);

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
        // Ultra-smooth progress updates for responsive timer
        progressUpdateInterval={8}
        // Use TextureView for smoother composition with overlays on Android
        useTextureView={true}
        // Avoid resetting on layout changes
        repeat={false}
      />
      
      {/* Dynamic Subtitle Overlay */}
      {currentSubtitle && (
        <View style={getSubtitleStyle()} pointerEvents="none">
          {(perWordHighlightConfig?.enabled) ? renderKaraokeText() : (
            <Text style={getSubtitleTextStyle()}>
              {currentSubtitle.text}
            </Text>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundLight,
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

export default React.memo(VideoPlayer, (prev, next) => {
  // Always pass-through if playback state changed or different subtitle id (content changed)
  if (prev.isPlaying !== next.isPlaying) return false;
  if ((prev.currentSubtitle?.id ?? null) !== (next.currentSubtitle?.id ?? null)) return false;
  
  // Fast shallow comparison helper to avoid expensive JSON.stringify
  const shallowEqual = (obj1, obj2) => {
    if (obj1 === obj2) return true;
    if (!obj1 || !obj2) return obj1 === obj2;
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    if (keys1.length !== keys2.length) return false;
    for (let key of keys1) {
      if (obj1[key] !== obj2[key]) return false;
    }
    return true;
  };
  
  // If per-word mode is enabled, let parent drive activeWordIndex; avoid re-rendering for currentTime changes
  const prevPw = prev.perWordHighlightConfig || {};
  const nextPw = next.perWordHighlightConfig || {};
  const anyPerWordPrev = !!(prevPw.enabled);
  const anyPerWordNext = !!(nextPw.enabled);
  if (anyPerWordPrev || anyPerWordNext) {
    // For per-word, ignore currentTime changes to keep timer smooth; react on activeWordIndex
    if (prev.activeWordIndex !== next.activeWordIndex) return false;
    if (!shallowEqual(prev.perWordHighlightConfig || {}, next.perWordHighlightConfig || {})) return false;
    // Check style/position/scale changes with fast comparison
    if (prev.subtitleScale !== next.subtitleScale) return false;
    if (prev.subtitlePosition?.x !== next.subtitlePosition?.x || prev.subtitlePosition?.y !== next.subtitlePosition?.y) return false;
    if (!shallowEqual(prev.subtitleStyle || {}, next.subtitleStyle || {})) return false;
    if (!shallowEqual(prev.linebreakConfig || {}, next.linebreakConfig || {})) return false;
    if (prev.videoUri !== next.videoUri) return false;
    // Otherwise, treat as equal even if currentTime differs
    return true;
  }
  // Non per-word rendering: ignore currentTime as text doesn't depend on it
  if (prev.subtitleScale !== next.subtitleScale) return false;
  if (prev.subtitlePosition?.x !== next.subtitlePosition?.x || prev.subtitlePosition?.y !== next.subtitlePosition?.y) return false;
  if (!shallowEqual(prev.subtitleStyle || {}, next.subtitleStyle || {})) return false;
  if (!shallowEqual(prev.linebreakConfig || {}, next.linebreakConfig || {})) return false;
  if (!shallowEqual(prev.perWordHighlightConfig || {}, next.perWordHighlightConfig || {})) return false;
  if (prev.videoUri !== next.videoUri) return false;
  return true;
});
