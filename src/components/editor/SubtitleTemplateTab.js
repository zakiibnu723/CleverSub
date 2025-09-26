import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';
import TemplateStylePanel from './TemplateStylePanel';
import { listTemplates, applyTemplate } from '../../templates';

const SubtitleTemplateTab = ({ 
  subtitlePosition, 
  subtitleScale, 
  onPositionChange, 
  onScaleChange, 
  onTemplateSelect,
  onStyleChange,
  activeTemplateId,
  styleValue,
  linebreakValue,
  onLinebreakChange,
}) => {
  const [activeId, setActiveId] = React.useState(activeTemplateId || null);
  const [currentStyle, setCurrentStyle] = React.useState(styleValue || null);
  React.useEffect(() => { setActiveId(activeTemplateId || null); }, [activeTemplateId]);
  React.useEffect(() => { setCurrentStyle(styleValue || null); }, [styleValue]);
  const [editorVisible, setEditorVisible] = React.useState(false);
  const slideAnim = React.useRef(new Animated.Value(0)).current; // 0:grid, 1:editor
  
  const handlePositionChange = (newPosition) => {
    console.log('📍 SubtitleTemplateTab: Position changed to:', newPosition);
    onPositionChange && onPositionChange(newPosition);
  };
  
  const handleScaleChange = (newScale) => {
    console.log('🔍 SubtitleTemplateTab: Scale changed to:', newScale);
    onScaleChange && onScaleChange(newScale);
  };
  
  const templates = React.useMemo(() => listTemplates(), []);

  const handleTemplatePress = (template) => {
    const result = applyTemplate(template.id); // { templateId, style, linebreak }
    setActiveId(template.id);
    setCurrentStyle(result.style);
    onTemplateSelect?.(result);
  };

  const openEditor = () => {
    if (!activeId) return;
    setEditorVisible(true);
    Animated.timing(slideAnim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  };
  const closeEditor = () => {
    Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setEditorVisible(false);
    });
  };

  const handleApplyStyle = (style) => {
    setCurrentStyle(style);
    onStyleChange?.(style);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Template Grid */}
      {!editorVisible && (
        <Animated.View style={{ opacity: slideAnim.interpolate({ inputRange: [0,1], outputRange: [1,0] }) }}>
          <View style={styles.section}>
            <View style={styles.grid4}>
              {templates.map((t) => (
                <View key={t.id} style={styles.gridItem}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={[styles.cardBox, activeId === t.id && styles.cardBoxActive]}
                    onPress={() => handleTemplatePress(t)}
                    onLongPress={() => { setActiveId(t.id); openEditor(); }}
                  >
                    {/* GIF preview placeholder (replace source later) */}
                    {t.preview ? (
                      <Image source={t.preview} style={styles.cardImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.placeholder}>
                        <Icon name="movie" size={28} color={Colors.textMuted} />
                      </View>
                    )}
                    {activeId === t.id && (
                      <View style={styles.activeOverlay}>
                        <TouchableOpacity onPress={openEditor} style={styles.editCenterBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Icon name="edit" size={20} color={Colors.textPrimary} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </TouchableOpacity>
                  <Text style={styles.cardLabel} numberOfLines={1}>{t.name}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      )}

      {/* Position Controls */}
      {!editorVisible && (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Position</Text>
        
        <View style={styles.controlGroup}>
          <Text style={styles.controlLabel}>Horizontal (X)</Text>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderValue}>0</Text>
            <Slider
              style={styles.controlSlider}
              minimumValue={0}
              maximumValue={1}
              value={subtitlePosition.x}
              onValueChange={(value) => handlePositionChange({ ...subtitlePosition, x: value })}
              onSlidingStart={() => console.log('X Position sliding started')}
              onSlidingComplete={() => console.log('X Position sliding completed')}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.border}
              thumbStyle={styles.miniThumb}
              step={0.01}
              disabled={false}
            />
            <Text style={styles.sliderValue}>1</Text>
          </View>
        </View>

        <View style={styles.controlGroup}>
          <Text style={styles.controlLabel}>Vertical (Y)</Text>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderValue}>0</Text>
            <Slider
              style={styles.controlSlider}
              minimumValue={0}
              maximumValue={1}
              value={subtitlePosition.y}
              onValueChange={(value) => handlePositionChange({ ...subtitlePosition, y: value })}
              onSlidingStart={() => console.log('Y Position sliding started')}
              onSlidingComplete={() => console.log('Y Position sliding completed')}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.border}
              thumbStyle={styles.miniThumb}
              step={0.01}
              disabled={false}
            />
            <Text style={styles.sliderValue}>1</Text>
          </View>
        </View>
  </View>
  )}

      {/* Scale Control */}
      {!editorVisible && (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Size</Text>
        
        <View style={styles.controlGroup}>
          <Text style={styles.controlLabel}>Scale ({(subtitleScale * 100).toFixed(0)}%)</Text>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderValue}>50%</Text>
            <Slider
              style={styles.controlSlider}
              minimumValue={0.5}
              maximumValue={2}
              value={subtitleScale}
              onValueChange={handleScaleChange}
              onSlidingStart={() => console.log('Scale sliding started')}
              onSlidingComplete={() => console.log('Scale sliding completed')}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.border}
              thumbStyle={styles.miniThumb}
              step={0.01}
              disabled={false}
            />
            <Text style={styles.sliderValue}>200%</Text>
          </View>
        </View>
  </View>
  )}

      {/* Reset Button */}
      {!editorVisible && (
        <TouchableOpacity 
          style={styles.resetButton}
          onPress={() => {
            onPositionChange({ x: 0.5, y: 0.85 });
            onScaleChange(1);
          }}
        >
          <Icon name="refresh" size={16} color={Colors.textSecondary} />
          <Text style={styles.resetText}>Reset to Default</Text>
        </TouchableOpacity>
      )}

      {/* Slide-in Editor */}
      {activeId && (
        <Animated.View
          pointerEvents={editorVisible ? 'auto' : 'none'}
          style={{
            transform: [{ translateX: slideAnim.interpolate({ inputRange: [0,1], outputRange: [50,0] }) }],
            opacity: slideAnim.interpolate({ inputRange: [0,1], outputRange: [0,1] }),
          }}
        >
          {editorVisible && (
            <TemplateStylePanel
              key={`panel-${activeId}-${(linebreakValue && (linebreakValue.maxWordsPerSegment ?? linebreakValue.targetWordsPerSegment ?? 'na'))}`}
              value={currentStyle}
              onChange={handleApplyStyle}
              onBack={closeEditor}
              linebreakValue={linebreakValue}
              onLinebreakChange={onLinebreakChange}
              onScaleChange={onScaleChange}
              currentScale={subtitleScale}
              templateId={activeId}
            />
          )}
        </Animated.View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  section: {
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  sectionDescription: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  grid4: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -Spacing.sm },
  gridItem: { width: '25%', paddingHorizontal: Spacing.sm, marginBottom: Spacing.lg },
  cardBox: {
    aspectRatio: 1,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
  },
  cardBoxActive: {
    borderColor: Colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  cardImage: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  activeOverlay: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  editCenterBtn: {
    width: 38,
    height: 38,
    borderRadius: 24,
    // backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  activeDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  cardLabel: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: Spacing.sm,
    fontWeight: '600',
  },
  controlGroup: {
    marginBottom: Spacing.lg,
  },
  controlLabel: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 4, // Extra padding for better touch area
  },
  controlSlider: {
    flex: 1,
    height: 36, // Increased height for better touch detection
    paddingVertical: 4,
  },
  sliderValue: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    minWidth: 32,
    textAlign: 'center',
    fontSize: 11,
  },
  miniThumb: {
    backgroundColor: Colors.primary,
    width: 16,
    height: 16,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
  },
});

export default SubtitleTemplateTab;
