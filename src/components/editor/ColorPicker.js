import React from 'react';
import { View, Text, TextInput, StyleSheet, Modal, TouchableOpacity, Dimensions, Pressable } from 'react-native';
import RNColorPicker, { Panel1, Preview, OpacitySlider, HueSlider, Swatches } from 'reanimated-color-picker';
import { runOnJS } from 'react-native-reanimated';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

// Compact color picker: Panel1 + Hue + Opacity, with preview and hex input
const ColorPicker = ({ label, value, onChange, swatches = ['#FFFFFF','#000000','#FF4757','#1E90FF','#2ED573','#FFA502','#A55EEA'] }) => {
  const normalizeHex = (input) => {
    if (!input) return '#FFFFFF';
    if (typeof input !== 'string') return '#FFFFFF';
    const v = input.trim();
    if (v.toLowerCase() === 'transparent') return '#00000000';
    if (v[0] !== '#') {
      // if looks like hex without '#', add it
      if (/^([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(v)) return `#${v.toUpperCase()}`;
      return '#FFFFFF';
    }
    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(v)) return v.toUpperCase();
    return '#FFFFFF';
  };

  const [hex, setHex] = React.useState(normalizeHex(value));
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef(null);
  const [anchor, setAnchor] = React.useState({ x: 0, y: 0, w: 0, h: 0 });
  const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

  React.useEffect(() => {
    const n = normalizeHex(value);
    if (n !== hex) setHex(n);
  }, [value]);

  const handleCompleteJS = (c) => {
    const raw = c?.hex || '#FFFFFF';
    const h = normalizeHex(raw);
    setHex(h);
    onChange?.(h);
  };

  const handleHexBlur = () => {
    // Basic validation; accept #RGB, #RRGGBB, #RRGGBBAA
    const cleaned = hex.trim();
    if (!/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(cleaned)) {
      // Revert to last valid value
      setHex(value || '#FFFFFF');
    } else {
      onChange?.(cleaned.toUpperCase());
    }
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        ref={triggerRef}
        style={styles.field}
        activeOpacity={0.85}
        onPress={() => {
          try {
            triggerRef.current?.measureInWindow?.((x, y, w, h) => {
              setAnchor({ x, y, w, h });
              setOpen(true);
            });
          } catch {
            setOpen(true);
          }
        }}
      >
        <View style={[styles.colorPreview, { backgroundColor: hex }]} />
        <TextInput
          style={styles.hexInputInline}
          value={hex}
          onChangeText={setHex}
          onBlur={handleHexBlur}
          placeholder="#RRGGBB"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => { onChange?.(hex); setOpen(false); }}>
        {/* Tap outside to close and commit */}
        <Pressable style={styles.modalOverlay} onPress={() => { onChange?.(hex); setOpen(false); }} />
        <View
          style={[
            styles.popover,
            {
              width: 320,
              left: Math.min(Math.max(anchor.x, 8), SCREEN_W - 328),
              top: Math.min(anchor.y + anchor.h + 6, SCREEN_H - 8 - 280),
            },
          ]}
        >
          <RNColorPicker
            style={{ width: '100%' }}
            value={hex}
            onComplete={(c) => {
              'worklet';
              runOnJS(handleCompleteJS)(c);
            }}
          >
            <Preview style={styles.preview} />
            <Panel1 style={styles.panel} />
            <HueSlider style={styles.slider} thumbShape="pill" />
            <OpacitySlider style={styles.slider} thumbShape="pill" />
          </RNColorPicker>
        </View>
      </Modal>
    </View>
  );
};
        

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  label: { ...TextStyles.label, color: Colors.textSecondary, marginBottom: Spacing.sm },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.backgroundLight, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: 0,
    // subtle shadow
    // shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
    borderWidth: 1, borderColor: Colors.grayDark,
  },
  colorPreview: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: Colors.border },
  hexInputInline: { ...TextStyles.body, color: Colors.textPrimary, flex: 1, paddingVertical: 4, marginLeft: 4 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  popover: { position: 'absolute', backgroundColor: Colors.background, borderRadius: BorderRadius.md, overflow: 'hidden', padding: Spacing.md,
    // shadow instead of border
    // shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16, elevation: 6,
  },
  preview: { height: 24, borderRadius: 6, marginBottom: Spacing.sm },
  panel: { height: 100, borderRadius: 8, marginBottom: Spacing.sm },
  slider: { height: 24, marginBottom: Spacing.sm },
  swatches: { marginBottom: Spacing.sm },
  closeBtn: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 10, backgroundColor: Colors.surface, borderRadius: 8 },
  closeText: { ...TextStyles.caption, color: Colors.textSecondary },
});

export default ColorPicker;
