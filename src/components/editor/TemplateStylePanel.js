import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Slider from '@react-native-community/slider';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';
import ColorPicker from './ColorPicker';
import Select from './Select';

// Minimal select: just three preset font families for now
const FONT_FAMILIES = ['System', 'Inter', 'Roboto'];

const Segmented = ({ options, value, onChange }) => (
  <View style={styles.segmented}>
    {options.map((opt) => (
      <TouchableOpacity
        key={opt}
        style={[styles.segmentBtn, value === opt && styles.segmentBtnActive]}
        onPress={() => onChange(opt)}
      >
        <Text style={[styles.segmentText, value === opt && styles.segmentTextActive]}>{opt}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const AlignPicker = ({ value, onChange }) => (
  <View style={styles.alignRow}>
    {['left','center','right'].map((al) => (
      <TouchableOpacity key={al} style={[styles.alignBtn, value === al && styles.alignBtnActive]} onPress={() => onChange(al)}>
        <Icon name={al === 'left' ? 'format-align-left' : al === 'right' ? 'format-align-right' : 'format-align-center'} size={18} color={value === al ? Colors.textSecondary : Colors.textSecondary} />
        <Text style={[styles.alignText, value === al && { color: Colors.textSecondary }]}>{al}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const TemplateStylePanel = ({ value, onChange, onBack, linebreakValue, onLinebreakChange, onScaleChange, currentScale, templateId }) => {
  const state = value || {};
  const update = (patch) => onChange?.({ ...state, ...patch });
  const lb = linebreakValue || {};
  const updateLB = (patch) => onLinebreakChange?.({ ...lb, ...patch });
  const initialWps = Math.min(16, Math.max(2, Math.round(lb.maxWordsPerSegment ?? lb.targetWordsPerSegment ?? 8)));
  const [localWps, setLocalWps] = React.useState(initialWps);
  // Effective shadow state: default ON unless explicitly disabled
  const effectiveShadowOn = state.boxShadowEnabled !== false;
  // Sync local slider value whenever template or external lb changes
  React.useEffect(() => {
    const next = Math.min(16, Math.max(2, Math.round((linebreakValue?.maxWordsPerSegment ?? linebreakValue?.targetWordsPerSegment ?? 8))));
    setLocalWps(next);
  }, [templateId, linebreakValue?.maxWordsPerSegment, linebreakValue?.targetWordsPerSegment]);

  // Piecewise mapping helpers: [-100,0] -> [0.5,1.0], [0,100] -> [1.0,2.0]
  const toSliderValue = (scale) => {
    const s = typeof scale === 'number' && !isNaN(scale) ? scale : 1;
    if (s >= 1) return Math.round((s - 1) * 100);
    return Math.round((s - 1) * 200);
  };
  const fromSliderValue = (v) => {
    if (v >= 0) return 1 + (v / 100);
    return 1 + (v / 200);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.headerRow}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Icon name="arrow-back" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        ) : <View style={{ width: 24 }} />}
        <Text style={styles.panelTitle}>Template Style</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.rowWrap}>
        <View style={styles.flexItem}><Select label="Font Family" value={state.fontFamily || 'System'} options={FONT_FAMILIES} onChange={(v) => update({ fontFamily: v })} /></View>
        <View style={styles.flexItemSmall}><ColorPicker label="Font Color" value={state.fontColor || '#FFFFFF'} onChange={(v) => update({ fontColor: v })} /></View>
      </View>


        <View style={styles.rowWrap}>
          <View style={styles.flexItemSmall}>
            <Text style={styles.label}>Text Scale ({toSliderValue(currentScale ?? 1)}%)</Text>
            <Slider
              style={{ width: '100%', height: 24 }}
              minimumValue={-100}
              maximumValue={100}
              value={toSliderValue(currentScale ?? 1)}
              onValueChange={(v) => {
                const scale = fromSliderValue(v);
                onScaleChange?.(Math.max(0.5, Math.min(2.0, scale)));
              }}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.border}
              thumbTintColor={Colors.primaryDark}
              step={1}
            />
          </View>

          <View style={styles.block}>
            <Text style={styles.label}>Text Bold</Text>
            <TouchableOpacity
              onPress={() => update({ fontWeight: (state.fontWeight === '700' || state.fontWeight === '800') ? '400' : '700' })}
              style={[styles.toggleBtn, (state.fontWeight === '700' || state.fontWeight === '800') ? styles.toggleOn : styles.toggleOff]}
            >
              <Text style={styles.toggleText}>{(state.fontWeight === '700' || state.fontWeight === '800') ? 'On' : 'Off'}</Text>
            </TouchableOpacity>
          </View>
        </View>

      {/* Background color for all templates */}
      <View style={styles.rowWrap}>
        <View style={styles.flexItemSmall}>
          <ColorPicker
            label="Background Color"
            value={state.backgroundColor ?? '#00000000'}
            onChange={(v) => update({ backgroundColor: v })}
          />
        </View>
        <View style={[styles.block]}>
          <Text style={styles.label}>Box Shadow</Text>
          <TouchableOpacity
            onPress={() => update({ boxShadowEnabled: !effectiveShadowOn })}
            style={[styles.toggleBtn, effectiveShadowOn ? styles.toggleOn : styles.toggleOff]}
          >
            <Text style={styles.toggleText}>{effectiveShadowOn ? 'On' : 'Off'}</Text>
          </TouchableOpacity>
        </View>
      </View>



      {/* <View style={styles.block}>
        <Text style={styles.label}>Alignment</Text>
        <AlignPicker value={state.textAlign || 'center'} onChange={(v) => update({ textAlign: v })} />
      </View> */}

      <View style={styles.rowWrap}>
      </View>

      {/* Words per segment (strict cap) */}
      <View style={styles.block}>
        <View style={styles.rowWrap}> 
          <View style={styles.flexItemSmall}> 
            <Text style={styles.label}>Max Words Persegment</Text>
            <Slider
              key={`wps-${templateId || 'none'}-${lb.maxWordsPerSegment ?? lb.targetWordsPerSegment ?? 'na'}`}
              style={{ width: '100%', height: 24 }}
              minimumValue={1}
              maximumValue={16}
              step={1}
              value={localWps}
              onValueChange={(v) => setLocalWps(Math.round(v))}
              onSlidingComplete={(v) => updateLB({ maxWordsPerSegment: Math.round(v), targetWordsPerSegment: Math.round(v) })}
              minimumTrackTintColor={Colors.primary}
              maximumTrackTintColor={Colors.border}
              thumbTintColor={Colors.primaryDark}
            />
            <Text style={{ ...TextStyles.caption, color: Colors.textMuted, marginTop: 6 }}>
              {localWps} words
            </Text>
          </View>
          {/* Line Break toggle: ON = lineBreakEnabled true */}
          <View style={styles.block}>
            <Text style={styles.label}>Line Break</Text>
            <TouchableOpacity
              onPress={() => updateLB({ lineBreakEnabled: !lb.lineBreakEnabled })}
              style={[styles.toggleBtn, lb.lineBreakEnabled ? styles.toggleOn : styles.toggleOff]}
            >
              <Text style={styles.toggleText}>{lb.lineBreakEnabled ? 'On' : 'Off'}</Text>
            </TouchableOpacity>
          </View>
        </View>

      </View>


      {/* <View style={styles.block}>
        <View style={styles.flexItem}><ColorPicker label="Stroke Color" value={state.strokeColor || '#000000'} onChange={(v) => update({ strokeColor: v })} /></View>
        <Text style={styles.label}>Stroke Width ({state.strokeWidth ?? 2})</Text>
        <Slider
          style={{ width: '100%', height: 24, }}
          minimumValue={0}
          maximumValue={6}
          value={state.strokeWidth ?? 2}
          onValueChange={(v) => update({ strokeWidth: Math.round(v) })}
          minimumTrackTintColor={Colors.primary}
          maximumTrackTintColor={Colors.border}
          thumbTintColor={Colors.primaryDark}
          step={1}
        />
      </View> */}

      <View style={styles.colorPalette}>
        <View style={styles.flexItem}><ColorPicker label="Main Color" value={state.mainColor || '#FFFFFF'} onChange={(v) => update({ mainColor: v })} /></View>
        <View style={styles.flexItem}><ColorPicker label="Second Color" value={state.secondColor || '#000000'} onChange={(v) => update({ secondColor: v })} /></View>
        <View style={styles.flexItem}><ColorPicker label="Third Color" value={state.thirdColor || '#FFD700'} onChange={(v) => update({ thirdColor: v })} /></View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    marginVertical: Spacing.md,
    marginHorizontal: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.backgroundLight,
    // subtle shadow instead of border
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 3,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.lg },
  panelTitle: { ...TextStyles.h6, color: Colors.textPrimary, fontWeight: '700' },
  backBtn: { padding: 4, borderRadius: 8 },
  rowWrap: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm, flexWrap: 'wrap' },
  block: { marginBottom: Spacing.md },
  flexItem: { flexBasis: '48%', flexGrow: 1, marginBottom: Spacing.xs },
  flexItemSmall: { flexBasis: '30%', flexGrow: 1, marginBottom: Spacing.xs },
  label: { ...TextStyles.label, color: Colors.textSecondary, marginBottom: Spacing.sm },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
    padding: 4,
    gap: 4,
    // light shadow
    // shadowColor: '#000',
    // shadowOpacity: 0.04,
    // shadowOffset: { width: 0, height: 2 },
    // shadowRadius: 6,
    elevation: 2,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentBtnActive: { backgroundColor: Colors.primary + '10' },
  segmentText: { ...TextStyles.caption, color: Colors.textSecondary, fontWeight: '600' },
  segmentTextActive: { color: Colors.primary },
  alignRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap', marginTop: Spacing.xs },
  alignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.backgroundLight,
    borderWidth: 1,
    borderColor: Colors.grayDark,
    // subtle shadow
    // no borders, add subtle shadow
    // shadowColor: '#000',
    // shadowOpacity: 0.04,
    // shadowOffset: { width: 0, height: 2 },
    // shadowRadius: 6,
    // elevation: 2,
  },
  alignBtnActive: { backgroundColor: Colors.primary, borderWidth: 0 },
  alignText: { ...TextStyles.body, color: Colors.textSecondary },
  colorPalette: {
    width: '100%',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    flexDirection: 'row',
    marginVertical: Spacing.lg,
  },
  // Toggle styles for Line Break switch
  toggleBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.backgroundLight,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  toggleOff: {
    backgroundColor: Colors.backgroundLight,
    borderColor: Colors.border,
  },
  toggleText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.xs },
  // Bold toggle styles
  boldToggle: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.backgroundLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  boldToggleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  boldToggleText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  boldToggleTextActive: {
    color: Colors.textPrimary,
  },
});

export default TemplateStylePanel;
