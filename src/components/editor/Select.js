import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList, TextInput, Dimensions, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const Select = ({ label, value, options = [], onChange, searchable = true }) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const triggerRef = React.useRef(null);
  const [anchor, setAnchor] = React.useState({ x: 0, y: 0, w: 0, h: 0 });
  const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
  const filtered = React.useMemo(() => {
    if (!query) return options;
    const q = query.toLowerCase();
    return options.filter((o) => String(o).toLowerCase().includes(q));
  }, [options, query]);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        ref={triggerRef}
        style={styles.field}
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
        activeOpacity={0.8}
      >
        <Text style={styles.value} numberOfLines={1}>{value}</Text>
        <Icon name="expand-more" size={18} color={Colors.textSecondary} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View
            style={[
              styles.popover,
              {
                // Anchor directly under the input with the same width, clamped to screen
                width: Math.min(anchor.w, SCREEN_W - 16),
                left: Math.min(Math.max(anchor.x, 8), SCREEN_W - 8 - Math.min(anchor.w, SCREEN_W - 16)),
                top: Math.min(anchor.y + anchor.h - 300, SCREEN_H - 8 - 280),
              },
            ]}
          >
            <Text style={styles.popTitle}>{label || 'Select'}</Text>
            {searchable && (
              <TextInput
                style={styles.search}
                value={query}
                onChangeText={setQuery}
                placeholder="Search..."
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
            )}
            <FlatList
              data={filtered}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item) => String(item)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.option, item === value && {backgroundColor: Colors.grayDark }]}
                  onPress={() => {
                    onChange?.(item);
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  <Text style={styles.optionText}>{item}</Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: Colors.border }} />}
              style={{ maxHeight: 220 }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  label: { ...TextStyles.label, color: Colors.textSecondary, marginBottom: Spacing.sm },
  field: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.grayDark,
    // subtle shadow (borderless look)
    // shadowColor: '#000',
    // shadowOpacity: 0.06,
    // shadowOffset: { width: 0, height: 2 },
    // shadowRadius: 6,
    // elevation: 2,
  },
  value: { ...TextStyles.body, color: Colors.textPrimary, flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  popover: { position: 'absolute', backgroundColor: Colors.background, borderRadius: BorderRadius.md, overflow: 'hidden', width: 300,
    // shadow instead of border
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 6,
  },
  popTitle: { ...TextStyles.caption, color: Colors.textSecondary, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.xs },
  search: { marginHorizontal: Spacing.md, marginBottom: Spacing.md, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, color: Colors.textPrimary, backgroundColor: Colors.backgroundLight },
  option: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, backgroundColor: Colors.backgroundLight },
  optionText: { ...TextStyles.body, color: Colors.textPrimary },
});

export default Select;
