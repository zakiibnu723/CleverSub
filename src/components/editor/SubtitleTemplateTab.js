import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const SubtitleTemplateTab = ({ 
  subtitlePosition, 
  subtitleScale, 
  onPositionChange, 
  onScaleChange, 
  onTemplateSelect 
}) => {
  
  const handlePositionChange = (newPosition) => {
    console.log('📍 SubtitleTemplateTab: Position changed to:', newPosition);
    onPositionChange && onPositionChange(newPosition);
  };
  
  const handleScaleChange = (newScale) => {
    console.log('🔍 SubtitleTemplateTab: Scale changed to:', newScale);
    onScaleChange && onScaleChange(newScale);
  };
  
  const templates = [
    { id: 1, name: 'Social Media', icon: 'smartphone', position: { x: 0.5, y: 0.85 }, scale: 1 },
    { id: 2, name: 'Cinema', icon: 'movie', position: { x: 0.5, y: 0.9 }, scale: 1.2 },
    { id: 3, name: 'YouTube', icon: 'play-circle-outline', position: { x: 0.5, y: 0.88 }, scale: 1.1 },
    { id: 4, name: 'Documentary', icon: 'article', position: { x: 0.5, y: 0.82 }, scale: 0.9 },
    { id: 5, name: 'Gaming', icon: 'sports-esports', position: { x: 0.5, y: 0.75 }, scale: 0.8 },
    { id: 6, name: 'Educational', icon: 'school', position: { x: 0.5, y: 0.85 }, scale: 1 },
  ];

  const handleTemplatePress = (template) => {
    onPositionChange(template.position);
    onScaleChange(template.scale);
    onTemplateSelect?.(template);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Template Grid */}
      <View style={styles.section}>
        {/* <Text style={styles.sectionTitle}>Subtitle Templates</Text>
        <Text style={styles.sectionDescription}>
          Choose from predefined subtitle styles for different content types
        </Text> */}
        
        <View style={styles.templateGrid}>
          {templates.map((template) => (
            <TouchableOpacity
              key={template.id}
              style={styles.templateCard}
              onPress={() => handleTemplatePress(template)}
            >
              <View style={styles.templateIcon}>
                <Icon name={template.icon} size={24} color={Colors.primary} />
              </View>
              <Text style={styles.templateName}>{template.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Position Controls */}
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

      {/* Scale Control */}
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

      {/* Reset Button */}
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  section: {
    paddingHorizontal: Spacing.lg,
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
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  templateCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    width: '31%',
    minWidth: 90,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  templateIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  templateName: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontWeight: '500',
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
