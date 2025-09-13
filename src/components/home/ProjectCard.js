import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Modal, TextInput, Alert, Animated, Dimensions, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Video from 'react-native-video';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { GlobalStyles, Spacing, BorderRadius, Shadows } from '../../styles/GlobalStyles';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const MENU_HEIGHT = 240;

const ProjectCard = ({ project, onPress, onRename, onDelete, onDuplicate }) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuAnim] = useState(new Animated.Value(0));
  const [renameModal, setRenameModal] = useState(false);
  const [newTitle, setNewTitle] = useState(project.title || '');
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const playerRef = useRef(null);

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatLastEdited = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const now = new Date();
    const sameYear = date.getFullYear() === now.getFullYear();
    const options = {
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' }),
      hour: '2-digit',
      minute: '2-digit',
    };
    return date.toLocaleString('id-ID', options);
  };


  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(menuAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(menuAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setMenuVisible(false));
  };

  const handleRename = () => {
    closeMenu();
    setTimeout(() => setRenameModal(true), 200);
  };

  const handleDelete = () => {
    closeMenu();
    setTimeout(() => {
      Alert.alert(
        'Hapus Project',
        `Yakin hapus "${project.title}"? Tindakan ini tidak dapat dibatalkan.`,
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Hapus', style: 'destructive', onPress: () => onDelete?.(project.id) },
        ]
      );
    }, 200);
  };

  const handleDuplicate = () => {
    closeMenu();
    setTimeout(() => {
      if (onDuplicate) onDuplicate(project);
    }, 200);
  };

  const handleRenameSubmit = () => {
    if (!newTitle.trim()) {
      Alert.alert('Error', 'Nama project tidak boleh kosong');
      return;
    }
    onRename?.(project.id, newTitle.trim());
    setRenameModal(false);
  };

  // Thumbnail logic
  let thumbnail = null;
  if (project.thumbnail) {
    thumbnail = <Image source={{ uri: project.thumbnail }} style={styles.thumbnail} />;
  } else if (project.videoUri && !errored) {
    thumbnail = (
      <View style={styles.thumbnailWrapper}>
        {!loaded && (
          <View style={styles.defaultThumbnail}>
            <Icon name="video-library" size={28} color={Colors.primary} />
          </View>
        )}
        <Video
          source={{ uri: project.videoUri }}
          style={styles.thumbnail}
          resizeMode="cover"
          paused={true}
          muted={true}
          repeat={false}
          playInBackground={false}
          ref={playerRef}
          onLoad={() => {
            setLoaded(true);
            try { playerRef.current?.seek(0); } catch {}
          }}
          onError={() => setErrored(true)}
        />
        {errored && (
          <View style={styles.missingOverlay}>
            <Icon name="link-off" size={18} color={Colors.textPrimary} />
            <Text style={styles.missingText}>Media missing</Text>
          </View>
        )}
      </View>
    );
  } else {
    thumbnail = (
      <View style={styles.defaultThumbnail}>
        <Icon name="video-library" size={28} color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.cardShadowWrap}>
      <TouchableOpacity
        style={styles.card}
        onPress={() => onPress?.(project)}
        activeOpacity={0.85}
      >
        <View style={styles.leftCol}>
          {thumbnail}
          <View style={styles.durationBadge}>
            <Icon name="schedule" size={12} color={Colors.textPrimary} style={{ marginRight: 2 }} />
            <Text style={styles.durationText}>
              {formatDuration(project.duration || (Array.isArray(project.subtitles) && project.subtitles.length > 0 ? (project.subtitles[project.subtitles.length - 1].end || 0) : 0))}
            </Text>
          </View>
        </View>
        <View style={styles.rightCol}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>{project.title || 'Untitled Project'}</Text>
            <TouchableOpacity
              style={styles.menuBtn}
              onPress={openMenu}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="more-vert" size={22} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={styles.metaRow}>
            <Icon name="subtitles" size={14} color={Colors.primary} style={{ marginRight: 2 }} />
            <Text style={styles.metaText}>{project.subtitleCount || project.subtitles?.length || 0} subtitle</Text>
            <Icon name="schedule" size={14} color={Colors.textMuted} style={{ marginLeft: 12, marginRight: 2 }} />
            <Text style={styles.metaText}>{formatLastEdited(project.lastEdited || project.updatedAt)}</Text>
          </View>
        </View>
      </TouchableOpacity>
      {/* Bottom Sheet Menu */}
      {menuVisible && (
        <Modal
          visible={menuVisible}
          transparent
          animationType="none"
          onRequestClose={closeMenu}
        >
          <Pressable style={styles.menuOverlay} onPress={closeMenu} />
          <Animated.View
            style={[
              styles.bottomSheet,
              {
                transform: [{
                  translateY: menuAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [MENU_HEIGHT + 40, 0],
                  })
                }],
                opacity: menuAnim,
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <TouchableOpacity style={styles.menuItem} onPress={handleRename}>
              <Icon name="edit" size={20} color={Colors.primary} style={{ marginRight: 12 }} />
              <Text style={styles.menuText}>Rename</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={handleDuplicate}>
              <Icon name="content-copy" size={20} color={Colors.primary} style={{ marginRight: 12 }} />
              <Text style={styles.menuText}>Duplicate</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={handleDelete}>
              <Icon name="delete" size={20} color={Colors.error} style={{ marginRight: 12 }} />
              <Text style={[styles.menuText, { color: Colors.error }]}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={closeMenu}>
              <Icon name="close" size={20} color={Colors.textMuted} style={{ marginRight: 12 }} />
              <Text style={[styles.menuText, { color: Colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
          </Animated.View>
        </Modal>
      )}
      {/* Rename Modal */}
      <Modal
        visible={renameModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.renameModal}>
            <Text style={styles.modalTitle}>Rename Project</Text>
            <TextInput
              style={styles.nameInput}
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Masukkan nama project"
              selectTextOnFocus
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={() => setRenameModal(false)}>
                <Text style={styles.modalButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={handleRenameSubmit}>
                <Text style={styles.saveButtonText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  cardShadowWrap: {
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.card,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    minHeight: 80,
  },
  leftCol: {
    marginRight: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surface,
  },
  thumbnailWrapper: {
    width: 70,
    height: 70,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  defaultThumbnail: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    zIndex: 2,
  },
  durationText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 2,
  },
  rightCol: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    fontSize: 16,
  },
  menuBtn: {
    marginLeft: 8,
    padding: 4,
    borderRadius: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metaText: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    fontSize: 12,
    marginRight: 2,
  },
  menuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
    zIndex: 20,
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: 12,
    paddingBottom: 24,
    paddingHorizontal: 24,
    zIndex: 30,
    minHeight: MENU_HEIGHT,
    ...Shadows.menu,
  },
  sheetHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  renameModal: {
    backgroundColor: Colors.background,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  modalTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
    fontWeight: '600',
  },
  nameInput: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 16,
    marginBottom: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modalButtonText: {
    ...TextStyles.button,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  saveButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  missingOverlay: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  missingText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
});

export default ProjectCard;
