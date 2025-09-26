import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import Slider from '@react-native-community/slider';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const ColorSwatch = ({ label, value, onChange }) => {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.colorRow}>
        <View style={[styles.colorPreview, { backgroundColor: value || '#000000' }]} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          placeholder="#RRGGBB or #RRGGBBAA"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
    </View>
  );
};

const Row = ({ children }) => <View style={styles.row}>{children}</View>;
const Col = ({ children, flex = 1 }) => <View style={[styles.col, { flex }]}>{children}</View>;

const EditTemplateStyle = ({ visible, initialValue, onClose, onApply }) => {
  const [state, setState] = React.useState(() => ({
    fontFamily: initialValue?.fontFamily || 'System',
    fontWeight: initialValue?.fontWeight || '600',
    fontSize: initialValue?.fontSize || 18,
    fontColor: initialValue?.fontColor || '#FFFFFF',
    strokeWidth: initialValue?.strokeWidth ?? 2,
    strokeColor: initialValue?.strokeColor || '#000000',
    backgroundColor: initialValue?.backgroundColor || 'transparent',
    textAlign: initialValue?.textAlign || 'center',
    mainColor: initialValue?.mainColor || '#FFFFFF',
    secondColor: initialValue?.secondColor || '#000000',
    thirdColor: initialValue?.thirdColor || '#FFD700',
  }));

  React.useEffect(() => {
    if (visible) {
      setState((prev) => ({ ...prev, ...(initialValue || {}) }));
    }
  }, [visible, initialValue]);

  const apply = () => {
    onApply?.(state);
    onClose?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Edit Template Style</Text>
            <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
              <Icon name="close" size={22} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Typography */}
            <Text style={styles.groupTitle}>Typography</Text>
            <Row>
              <Col>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Font Family</Text>
                  <TextInput
                    style={styles.input}
                    value={state.fontFamily}
                    onChangeText={(v) => setState((s) => ({ ...s, fontFamily: v }))}
                    placeholder="e.g., Inter, System"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
              </Col>
            </Row>
            <Row>
              <Col>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Font Weight</Text>
                  <TextInput
                    style={styles.input}
                    value={String(state.fontWeight)}
                    onChangeText={(v) => setState((s) => ({ ...s, fontWeight: v }))}
                    placeholder="400, 500, 600, 700"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                  />
                </View>
              </Col>
              <Col>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Font Size ({state.fontSize})</Text>
                  <Slider
                    style={styles.slider}
                    minimumValue={10}
                    maximumValue={48}
                    value={state.fontSize}
                    onValueChange={(v) => setState((s) => ({ ...s, fontSize: Math.round(v) }))}
                    minimumTrackTintColor={Colors.primary}
                    maximumTrackTintColor={Colors.border}
                    step={1}
                  />
                </View>
              </Col>
            </Row>
            <Row>
              <Col>
                <ColorSwatch label="Font Color" value={state.fontColor} onChange={(v) => setState((s) => ({ ...s, fontColor: v }))} />
              </Col>
              <Col>
                <ColorSwatch label="Background" value={state.backgroundColor} onChange={(v) => setState((s) => ({ ...s, backgroundColor: v }))} />
              </Col>
            </Row>
            <Row>
              <Col>
                <View style={styles.fieldRow}>
                  <Text style={styles.label}>Stroke Width ({state.strokeWidth})</Text>
                  <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={6}
                    value={state.strokeWidth}
                    onValueChange={(v) => setState((s) => ({ ...s, strokeWidth: Math.round(v) }))}
                    minimumTrackTintColor={Colors.primary}
                    maximumTrackTintColor={Colors.border}
                    step={1}
                  />
                </View>
              </Col>
              <Col>
                <ColorSwatch label="Stroke Color" value={state.strokeColor} onChange={(v) => setState((s) => ({ ...s, strokeColor: v }))} />
              </Col>
            </Row>

            {/* Alignment */}
            <Text style={styles.groupTitle}>Alignment</Text>
            <View style={styles.alignRow}>
              {['left','center','right'].map((al) => (
                <TouchableOpacity
                  key={al}
                  style={[styles.alignBtn, state.textAlign === al && styles.alignBtnActive]}
                  onPress={() => setState((s) => ({ ...s, textAlign: al }))}
                >
                  <Icon name={al === 'left' ? 'format-align-left' : al === 'right' ? 'format-align-right' : 'format-align-center'} size={18} color={state.textAlign === al ? Colors.primary : Colors.textSecondary} />
                  <Text style={[styles.alignText, state.textAlign === al && { color: Colors.primary }]}>{al}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Palette */}
            <Text style={styles.groupTitle}>Palette</Text>
            <Row>
              <Col><ColorSwatch label="Main Color" value={state.mainColor} onChange={(v) => setState((s) => ({ ...s, mainColor: v }))} /></Col>
              <Col><ColorSwatch label="Second Color" value={state.secondColor} onChange={(v) => setState((s) => ({ ...s, secondColor: v }))} /></Col>
            </Row>
            <Row>
              <Col><ColorSwatch label="Third Color" value={state.thirdColor} onChange={(v) => setState((s) => ({ ...s, thirdColor: v }))} /></Col>
            </Row>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={onClose}>
              <Text style={styles.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={apply}>
              <Icon name="check" size={18} color={Colors.textPrimary} />
              <Text style={styles.primaryText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 720,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  title: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
  },
  iconBtn: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  groupTitle: {
    ...TextStyles.overline,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  row: { flexDirection: 'row', gap: Spacing.lg },
  col: { flex: 1 },
  fieldRow: { marginBottom: Spacing.md },
  label: { ...TextStyles.label, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.textPrimary,
  },
  slider: { width: '100%', height: 36 },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  colorPreview: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: Colors.border },
  alignRow: { flexDirection: 'row', gap: Spacing.md },
  alignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surface,
  },
  alignBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  alignText: { ...TextStyles.body, color: Colors.textSecondary },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryText: { ...TextStyles.button, color: Colors.textSecondary },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  primaryText: { ...TextStyles.button, color: Colors.textPrimary },
});

export default EditTemplateStyle;
