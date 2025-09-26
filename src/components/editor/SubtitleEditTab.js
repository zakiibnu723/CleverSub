import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Modal, InteractionManager } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const SubtitleEditTabComponent = ({ 
  subtitles, 
  currentSubtitleId,
  isActive,
  centerTriggerKey,
  isPlaying,
  onSubtitleTap, 
  onSubtitleEdit, 
  formatTime,
  onRequestPause,
}) => {
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedSubtitle, setSelectedSubtitle] = useState(null);
  const [editText, setEditText] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');

  const handleEditPress = (subtitle) => {
    setSelectedSubtitle(subtitle);
    setEditText(subtitle.text);
    setEditStartTime(formatTime(subtitle.start));
    setEditEndTime(formatTime(subtitle.end));
    setEditModalVisible(true);
  };

  const handleSaveEdit = () => {
    if (selectedSubtitle) {
      const updatedSubtitle = {
        ...selectedSubtitle,
        text: editText,
        start: parseTimeString(editStartTime),
        end: parseTimeString(editEndTime),
      };
      onSubtitleEdit(updatedSubtitle);
    }
    setEditModalVisible(false);
    setSelectedSubtitle(null);
  };

  const parseTimeString = (timeStr) => {
    // Parse "MM:SS.MS" format to seconds
    const parts = timeStr.split(':');
    if (parts.length !== 2) return 0;
    
    const minutes = parseInt(parts[0]) || 0;
    const secondsParts = parts[1].split('.');
    const seconds = parseInt(secondsParts[0]) || 0;
    const milliseconds = parseInt(secondsParts[1]) || 0;
    
    return minutes * 60 + seconds + milliseconds / 100;
  };

  // Ref for FlatList
  const flatListRef = useRef(null);

  // Track if user is manually scrolling
  const isUserDraggingRef = useRef(false);
  const lastCenteredIndexRef = useRef(-1);
  const scrollDebounceRef = useRef(null);
  const layoutReadyRef = useRef(false);
  const pendingCenterRef = useRef(false);
  // Compute active index from currentSubtitleId
  const activeIndex = React.useMemo(() => {
    if (!subtitles || subtitles.length === 0) return -1;
    if (!currentSubtitleId) return -1;
    const i = subtitles.findIndex(s => s.id === currentSubtitleId);
    return i;
  }, [currentSubtitleId, subtitles]);

  // Track visible indices to avoid unnecessary scrollToIndex
  const visibleMapRef = useRef(new Set());
  const viewabilityConfig = React.useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = React.useRef(({ viewableItems }) => {
    const set = new Set();
    for (const v of viewableItems) {
      if (typeof v.index === 'number') set.add(v.index);
    }
    visibleMapRef.current = set;
  }).current;

  // Helper to center with retries after layout/measurement
  const ensureCenter = React.useCallback((force = false, delay = 0, retries = 2) => {
    if (!flatListRef.current || subtitles.length === 0) return;
    if (activeIndex < 0) return;
    if (isUserDraggingRef.current) return;
    // Do not auto-center if not playing unless explicitly forced by caller
    if (!isPlaying && !force) return;

    // If not forcing and it's already centered, skip
    if (!force && lastCenteredIndexRef.current === activeIndex) return;
    // If not forcing and it's visible, skip to reduce jank
    if (!force && visibleMapRef.current.has(activeIndex)) {
      lastCenteredIndexRef.current = activeIndex;
      return;
    }

    const run = () => {
      let viewPosition = 0.5;
      if (activeIndex === 0) viewPosition = 0;
      else if (activeIndex === subtitles.length - 1) viewPosition = 1;
      try {
        flatListRef.current?.scrollToIndex({ index: activeIndex, animated: true, viewPosition });
        lastCenteredIndexRef.current = activeIndex;
        pendingCenterRef.current = false;
      } catch (e) {
        if (retries > 0) {
          setTimeout(() => ensureCenter(force, 50, retries - 1), 70);
        } else {
          // As a final fallback, scrollToOffset based on estimated item height
          const EST_ITEM = 84; // approx card height incl. separator
          const offset = Math.max(0, EST_ITEM * Math.max(0, activeIndex - 1));
          flatListRef.current?.scrollToOffset({ offset, animated: true });
          lastCenteredIndexRef.current = activeIndex;
          pendingCenterRef.current = false;
        }
      }
    };

    if (delay > 0) {
      setTimeout(run, delay);
    } else if (!layoutReadyRef.current) {
      // Defer until interactions complete and layout is ready
      pendingCenterRef.current = true;
      InteractionManager.runAfterInteractions(() => {
        if (pendingCenterRef.current) run();
      });
    } else {
      run();
    }
  }, [activeIndex, subtitles.length, isPlaying]);

  // Mark layout readiness and fulfill pending center requests
  const handleListLayout = React.useCallback(() => {
    layoutReadyRef.current = true;
    if (pendingCenterRef.current) {
      ensureCenter(true);
    }
  }, [ensureCenter]);

  // Auto-scroll when activeIndex changes
  useEffect(() => {
    if (!flatListRef.current || subtitles.length === 0) return;
    if (activeIndex < 0) return;
    if (isUserDraggingRef.current) return;

    // During playback inside Edit tab, be more assertive: force center each change
    const force = isActive && !!isPlaying;
    // Gentle debounce to avoid micro-jitter
    if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current);
    scrollDebounceRef.current = setTimeout(() => ensureCenter(force), force ? 60 : 120);

    return () => {
      if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current);
    };
  }, [activeIndex, subtitles.length, isActive, isPlaying, ensureCenter]);

  // Force-center on external triggers (tab activation, play/pause) but still avoid fighting user
  useEffect(() => {
    if (!isActive || !isPlaying) return;
    if (!flatListRef.current || subtitles.length === 0) return;
    if (activeIndex < 0) return;
    if (isUserDraggingRef.current) return;
    // even if visible, we still gently center on explicit triggers
    let viewPosition = 0.5;
    if (activeIndex === 0) viewPosition = 0;
    else if (activeIndex === subtitles.length - 1) viewPosition = 1;
    try {
      flatListRef.current?.scrollToIndex({ index: activeIndex, animated: true, viewPosition });
      lastCenteredIndexRef.current = activeIndex;
    } catch {
      setTimeout(() => {
        try {
          flatListRef.current?.scrollToIndex({ index: activeIndex, animated: true, viewPosition });
          lastCenteredIndexRef.current = activeIndex;
        } catch {}
      }, 90);
    }
  }, [centerTriggerKey, isActive, isPlaying, activeIndex, subtitles.length]);

  const SubtitleRow = React.useMemo(() => React.memo(({ item, index, isActive }) => {
    const duration = item.end - item.start;
    return (
      <TouchableOpacity
        style={[
          styles.subtitleCard,
          isActive && styles.subtitleCardActive
        ]}
        onPress={() => onSubtitleTap(item)}
        activeOpacity={0.85}
      >
        <View style={styles.cardRow}>
          <View style={styles.cardNumberWrap}>
            <Text style={styles.cardNumber}>{index + 1}</Text>
          </View>
          <View style={styles.cardMainContent}>
            <Text style={styles.cardText} numberOfLines={2}>{item.text}</Text>
            <View style={styles.cardMetaRow}>
              <View style={styles.cardTimeBlock}>
                <Icon name="schedule" size={13} color={Colors.textMuted} style={{marginRight: 2}} />
                <Text style={styles.cardTime}>{formatTime(item.start)}</Text>
                <Icon name="arrow-forward" size={13} color={Colors.textMuted} style={{marginHorizontal: 2}} />
                <Text style={styles.cardTime}>{formatTime(item.end)}</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={styles.cardEditBtn}
            onPress={() => handleEditPress(item)}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
          >
            <Icon name="edit" size={18} color={isActive ? Colors.primary : Colors.textMuted} />
          </TouchableOpacity>
        </View>
        {isActive && <View style={styles.cardActiveBar} />}
      </TouchableOpacity>
    );
  }), [formatTime, onSubtitleTap]);

  const renderSubtitleItem = React.useCallback(({ item, index }) => {
    const isActive = index === activeIndex;
    return (
      <SubtitleRow item={item} index={index} isActive={isActive} />
    );
  }, [activeIndex, SubtitleRow]);

  return (
    <View style={styles.container}>
      {/* Header */}
      {/* <View style={styles.header}>
        <Text style={styles.title}>Subtitles ({subtitles.length})</Text>
        <Text style={styles.subtitle}>Tap to seek, edit icon to modify</Text>
      </View> */}

      {/* Subtitle List */}
      <FlatList
        ref={flatListRef}
        data={subtitles}
        renderItem={renderSubtitleItem}
        keyExtractor={React.useCallback((item) => item.id.toString(), [])}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{height: Spacing.md}} />}
        extraData={activeIndex}
        initialNumToRender={12}
        maxToRenderPerBatch={8}
        windowSize={8}
        removeClippedSubviews
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onLayout={handleListLayout}
        onContentSizeChange={() => {
          // If content changes (e.g., first mount), try centering only when playing
          if (isActive && isPlaying && activeIndex >= 0 && !isUserDraggingRef.current) {
            ensureCenter(true, 0, 2);
          }
        }}
        onScrollBeginDrag={() => {
          isUserDraggingRef.current = true;
          onRequestPause && onRequestPause();
        }}
        onMomentumScrollEnd={() => {
          // After momentum, allow auto-centering again
          isUserDraggingRef.current = false;
          // If we missed a center during scroll, fulfill now
          if (isActive && isPlaying && activeIndex >= 0) ensureCenter(false, 0, 1);
        }}
        onScrollEndDrag={() => {
          // In case there's no momentum
          isUserDraggingRef.current = false;
        }}
      />

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Subtitle #{selectedSubtitle?.id}</Text>
              <TouchableOpacity 
                onPress={() => setEditModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Time Inputs */}
            <View style={styles.timeInputs}>
              <View style={styles.timeInputGroup}>
                <Text style={styles.inputLabel}>Start Time</Text>
                <TextInput
                  style={styles.timeInput}
                  value={editStartTime}
                  onChangeText={setEditStartTime}
                  placeholder="0:00.00"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
              <View style={styles.timeInputGroup}>
                <Text style={styles.inputLabel}>End Time</Text>
                <TextInput
                  style={styles.timeInput}
                  value={editEndTime}
                  onChangeText={setEditEndTime}
                  placeholder="0:00.00"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {/* Text Input */}
            <View style={styles.textInputGroup}>
              <Text style={styles.inputLabel}>Subtitle Text</Text>
              <TextInput
                style={styles.textInput}
                value={editText}
                onChangeText={setEditText}
                multiline={true}
                placeholder="Enter subtitle text..."
                placeholderTextColor={Colors.textMuted}
              />
            </View>

            {/* Buttons */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveEdit}
              >
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const SubtitleEditTab = React.memo(SubtitleEditTabComponent);
export default SubtitleEditTab;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    // borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.md,
  },
  separator: {
    height: Spacing.xs,
  },
  // --- Modern Card Subtitle List ---
  subtitleCard: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'column',
    // Shadow for iOS
    shadowColor: '#000',
    // shadowOffset: { width: 0, height: 1 },
    // shadowOpacity: 0.90,
    // shadowRadius: 2,
    // elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
    // Elevation for Android
    borderWidth: 1,
    borderColor: Colors.backgroundLight,
    position: 'relative',
    minHeight: 64,
  },
  subtitleCardActive: {
    // borderColor: Colors.primary,
    // borderTopLeftRadius: 0,
    // borderBottomLeftRadius: 0,
    backgroundColor: Colors.backgroundLight,
    // Stronger shadow for active
    // shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  cardNumberWrap: {
    backgroundColor: Colors.primary + '100',
    borderRadius: BorderRadius.full,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardNumber: {
    ...TextStyles.caption,
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  cardMainContent: {
    flex: 1,
    flexDirection: 'column',
    gap: 2,
  },
  cardText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
    lineHeight: 20,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  cardTimeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardTime: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
    fontSize: 12,
    marginHorizontal: 1,
  },
  cardDuration: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 8,
  },
  cardEditBtn: {
    marginLeft: Spacing.md,
    marginTop: 2,
    padding: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.transparent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActiveBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: BorderRadius.sm,
    borderBottomLeftRadius: BorderRadius.sm,
    backgroundColor: Colors.primary,
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: BorderRadius.lg,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  timeInputs: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    paddingBottom: 0,
  },
  timeInputGroup: {
    flex: 1,
  },
  textInputGroup: {
    padding: Spacing.lg,
    // paddingTop: 0,
  },
  inputLabel: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  timeInput: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: BorderRadius.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.grayDark,
    fontVariant: ['tabular-nums'],
  },
  textInput: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    color: Colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: Colors.grayDark,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    paddingTop: 0,
  },
  cancelButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.grayDark,
  },
  saveButton: {
    flex: 1,
    backgroundColor: Colors.primary,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...TextStyles.button,
    color: Colors.textSecondary,
  },
  saveButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
});

// moved export above with memo
