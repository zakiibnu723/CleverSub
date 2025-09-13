/**
 * SubMagic Editor Screen
 * Screen utama untuk edit subtitle dan video dengan timeline profesional
 */

import React, {useState, useRef, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  FlatList,
  TextInput,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Video from 'react-native-video';
import Slider from '@react-native-community/slider';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {Spacing, BorderRadius} from '../styles/GlobalStyles';
import ASRService from '../services/ASRService';
import SmartSubtitleProcessor from '../utils/SmartSubtitleProcessor';
import SubtitleSettings from '../components/SubtitleSettings';

const {width, height} = Dimensions.get('window');

/**
 * Editor Screen Component
 * Interface untuk edit video dan subtitle dengan timeline profesional
 */
const EditorScreen = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const {videoUri, videoName} = route.params || {};
  const videoRef = useRef(null);
  
  // State Management
  const [isProcessing, setIsProcessing] = useState(true);
  const [progress, setProgress] = useState(0);
  const [subtitles, setSubtitles] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedSubtitle, setSelectedSubtitle] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editText, setEditText] = useState('');
  
  // Smart Subtitle Settings
  const [subtitleSettings, setSubtitleSettings] = useState({
    preset: 'instagram',
    cps: 18,
    cpl: 32,
    maxDuration: 3.0,
    minDuration: 1.0,
    smartBreaking: true,
    timingOptimization: true,
    confidenceFiltering: false
  });
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [smartProcessor] = useState(new SmartSubtitleProcessor(subtitleSettings));
  
  /**
   * Mendapatkan subtitle yang sedang aktif berdasarkan waktu
   */
  const getCurrentSubtitle = useCallback(() => {
    return subtitles.find(sub => 
      currentTime >= sub.start && currentTime <= sub.end
    );
  }, [subtitles, currentTime]);
  
  /**
   * Format waktu dalam detik menjadi format MM:SS
   */
  const formatTime = (timeInSeconds) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    const ms = Math.floor((timeInSeconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };
  
  /**
   * Proses hasil transcription dengan Smart Subtitle Processor
   * DEPRECATED: Menggunakan SmartSubtitleProcessor yang baru
   */
  const processTranscriptionResult = (sonioxResponse) => {
    console.log('🔄 Using Smart Subtitle Processor...');
    
    // Update processor settings jika berubah
    smartProcessor.updateSettings(subtitleSettings);
    
    // Process dengan AI-powered smart segmentation
    return smartProcessor.processTranscription(sonioxResponse);
  };
  
  /**
   * Effect untuk memproses video saat komponen mount
   */
  React.useEffect(() => {
    const processVideo = async () => {
      setIsProcessing(true);
      try {
        const result = await ASRService.transcribeFromVideo(
          videoUri, 
          {
            enableSpeakerDiarization: false,
            enableLanguageIdentification: true,
            languageHints: ['id'],
            context: 'Video content transcription for subtitle generation'
          }, 
          (prog) => setProgress(prog)
        );
        
        const processedSubtitles = processTranscriptionResult(result);
        
        if (processedSubtitles && processedSubtitles.length > 0) {
          setSubtitles(processedSubtitles.map((sub, idx) => ({
            id: idx + 1,
            start: sub.start,
            end: sub.end,
            text: sub.text,
            confidence: sub.confidence
          })));
        }
      } catch (err) {
        console.error('Video processing error:', err);
        Alert.alert('Gagal proses video', err.message);
      }
      setIsProcessing(false);
    };
    
    if (videoUri) processVideo();
  }, [videoUri]);

  /**
   * Handler untuk tombol kembali
   */
  const handleBack = () => {
    Alert.alert(
      'Keluar Editor?',
      'Progress akan disimpan otomatis',
      [
        {text: 'Batal', style: 'cancel'},
        {text: 'Keluar', onPress: () => navigation.goBack()},
      ]
    );
  };

  /**
   * Handler untuk export subtitle
   */
  const handleExport = () => {
    navigation.navigate('Export', {subtitles, videoUri});
  };

  /**
   * Handler untuk membuka pengaturan subtitle
   */
  const handleSettings = () => {
    setSettingsModalVisible(true);
  };

  /**
   * Handler untuk menyimpan pengaturan subtitle baru
   */
  const handleSettingsSave = (newSettings) => {
    setSubtitleSettings(newSettings);
    smartProcessor.updateSettings(newSettings);
    
    // Re-process subtitles dengan settings baru jika sudah ada
    if (subtitles.length > 0) {
      // Bisa tambahkan logic untuk re-process existing subtitles
      Alert.alert(
        'Settings Updated',
        'New settings will apply to next video processing.',
        [{ text: 'OK' }]
      );
    }
  };

  /**
   * Toggle play/pause video
   */
  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  /**
   * Handler untuk seek video
   */
  const handleSeek = (time) => {
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.seek(time);
    }
  };

  /**
   * Handler untuk edit subtitle
   */
  const handleSubtitleEdit = (subtitle) => {
    setSelectedSubtitle(subtitle);
    setEditText(subtitle.text);
    setEditModalVisible(true);
  };

  /**
   * Simpan perubahan edit subtitle
   */
  const handleSaveEdit = () => {
    if (selectedSubtitle) {
      setSubtitles(prevSubs => 
        prevSubs.map(sub => 
          sub.id === selectedSubtitle.id 
            ? {...sub, text: editText}
            : sub
        )
      );
    }
    setEditModalVisible(false);
    setSelectedSubtitle(null);
    setEditText('');
  };

  /**
   * Handler ketika subtitle diklik untuk seek
   */
  const handleSubtitleTap = (subtitle) => {
    handleSeek(subtitle.start);
  };

  /**
   * Render item subtitle dalam list
   */
  const renderSubtitleItem = ({item}) => (
    <TouchableOpacity 
      style={[
        styles.subtitleItem,
        currentTime >= item.start && currentTime <= item.end && styles.activeSubtitleItem
      ]}
      onPress={() => handleSubtitleTap(item)}
    >
      <View style={styles.subtitleTime}>
        <Text style={styles.timeText}>{formatTime(item.start)}</Text>
      </View>
      <View style={styles.subtitleContent}>
        <Text style={styles.subtitleText}>{item.text}</Text>
        <Text style={styles.durationText}>
          {formatTime(item.end - item.start)} duration
        </Text>
      </View>
      <TouchableOpacity 
        style={styles.editButton}
        onPress={() => handleSubtitleEdit(item)}
      >
        <Icon name="edit" size={16} color={Colors.textMuted} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  /**
   * Tampilan loading saat processing
   */
  if (isProcessing) {
    return (
      <View style={styles.processingContainer}>
        <Icon name="auto-fix-high" size={64} color={Colors.primary} />
        <Text style={styles.processingTitle}>Menganalisis Video...</Text>
        <Text style={styles.processingSubtitle}>
          AI sedang memproses audio dan membuat subtitle otomatis
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.processingNote}>
          {progress < 100
            ? `Proses ${progress}%...`
            : 'Selesai! Subtitle siap 🎉'}
        </Text>
      </View>
    );
  }

  /**
   * Render komponen utama editor
   */
  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {videoName || 'Editor'}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleSettings} style={styles.settingsButton}>
            <Icon name="tune" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
            <Text style={styles.exportText}>Export</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Video Player Area */}
      <View style={styles.videoArea}>
        <Video
          ref={videoRef}
          source={{uri: videoUri}}
          style={styles.videoPlayer}
          resizeMode="contain"
          paused={!isPlaying}
          onLoad={(data) => setVideoDuration(data.duration)}
          onProgress={(data) => setCurrentTime(data.currentTime)}
          onEnd={() => setIsPlaying(false)}
        />
        
        {/* Subtitle Overlay Preview */}
        <View style={styles.subtitleOverlay}>
          {getCurrentSubtitle() && (
            <Text style={styles.subtitlePreview}>
              {getCurrentSubtitle().text}
            </Text>
          )}
        </View>
      </View>

      {/* Timeline Slider */}
      <View style={styles.timeline}>
        <View style={styles.timelineHeader}>
          <Text style={styles.timelineTitle}>Timeline</Text>
          <Text style={styles.timeDisplay}>
            {formatTime(currentTime)} / {formatTime(videoDuration)}
          </Text>
        </View>
        <Slider
          style={styles.timelineSlider}
          minimumValue={0}
          maximumValue={videoDuration}
          value={currentTime}
          onValueChange={handleSeek}
          onSlidingStart={() => setIsPlaying(false)}
          minimumTrackTintColor={Colors.primary}
          maximumTrackTintColor={Colors.surface}
          thumbStyle={styles.sliderThumb}
        />
        
        {/* Subtitle blocks on timeline */}
        {/* <View style={styles.subtitleBlocks}>
          {subtitles.map((sub) => {
            const left = (sub.start / videoDuration) * 100;
            const width = ((sub.end - sub.start) / videoDuration) * 100;
            return (
              <TouchableOpacity
                key={sub.id}
                style={[
                  styles.subtitleBlock,
                  {
                    left: `${left}%`,
                    width: `${width}%`,
                  },
                  currentTime >= sub.start && currentTime <= sub.end && styles.activeSubtitleBlock
                ]}
                onPress={() => handleSubtitleTap(sub)}
              />
            );
          })}
        </View> */}
      </View>

      {/* Subtitle List */}
      <View style={styles.subtitlesList}>
        <Text style={styles.subtitlesTitle}>Subtitle ({subtitles.length})</Text>
        <FlatList
          data={subtitles}
          renderItem={renderSubtitleItem}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={true}
          style={styles.subtitlesFlatList}
        />
      </View>

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={() => handleSeek(Math.max(0, currentTime - 10))}
        >
          <Icon name="replay-10" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.controlButton, styles.playButton]}
          onPress={handlePlayPause}
        >
          <Icon 
            name={isPlaying ? "pause" : "play-arrow"} 
            size={32} 
            color={Colors.textPrimary} 
          />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={() => handleSeek(Math.min(videoDuration, currentTime + 10))}
        >
          <Icon name="forward-10" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Subtitle</Text>
            <TextInput
              style={styles.textInput}
              value={editText}
              onChangeText={setEditText}
              multiline={true}
              placeholder="Masukkan teks subtitle..."
              placeholderTextColor={Colors.textMuted}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButton}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveEdit}
              >
                <Text style={styles.saveButtonText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Subtitle Settings Modal */}
      <SubtitleSettings
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={subtitleSettings}
        onSave={handleSettingsSave}
      />
    </View>
  );
};

/**
 * StyleSheet untuk komponen EditorScreen
 */
const styles = StyleSheet.create({
  // Container
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  
  // Processing Screen
  processingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
  },
  processingTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  processingSubtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: Colors.surface,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  processingNote: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.md,
  },
  headerTitle: {
    ...TextStyles.subtitle,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  settingsButton: {
    padding: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  exportButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  exportText: {
    ...TextStyles.buttonSmall,
    color: Colors.textPrimary,
  },
  videoArea: {
    height: height * 0.4,
    margin: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.textPrimary,
    position: 'relative',
    overflow: 'hidden',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    ...TextStyles.body,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  subtitleOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  subtitlePreview: {
    ...TextStyles.subtitle,
    color: Colors.textPrimary,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  timeline: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  timelineTitle: {
    ...TextStyles.label,
    color: Colors.textSecondary,
  },
  timeDisplay: {
    ...TextStyles.caption,
    color: Colors.textMuted,
  },
  timelineSlider: {
    width: '100%',
    height: 40,
  },
  sliderThumb: {
    backgroundColor: Colors.primary,
    width: 20,
    height: 20,
  },
  subtitleBlocks: {
    position: 'relative',
    height: 20,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xs,
    marginTop: Spacing.xs,
  },
  subtitleBlock: {
    position: 'absolute',
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.xs,
    opacity: 0.7,
  },
  activeSubtitleBlock: {
    backgroundColor: Colors.primary,
    opacity: 1,
  },
  timelineTrack: {
    height: 60,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
  },
  timelinePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelinePlaceholderText: {
    ...TextStyles.caption,
    color: Colors.textMuted,
  },
  subtitlesList: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  subtitlesFlatList: {
    flex: 1,
  },
  subtitlesTitle: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  subtitleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.xs,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  activeSubtitleItem: {
    backgroundColor: Colors.primary + '20',
    borderLeftColor: Colors.primary,
  },
  subtitleTime: {
    backgroundColor: Colors.primary,
    paddingVertical: 4,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.xs,
    marginRight: Spacing.sm,
    minWidth: 60,
  },
  timeText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontSize: 10,
  },
  subtitleText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  subtitleContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  durationText: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    marginTop: 2,
    fontSize: 10,
  },
  confidenceText: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  editButton: {
    padding: Spacing.xs,
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.xl,
  },
  controlButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.round,
  },
  playButton: {
    backgroundColor: Colors.primary,
    padding: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.background,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    width: width * 0.9,
    maxHeight: height * 0.6,
  },
  modalTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    color: Colors.textPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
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
  },
  saveButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
});

export default EditorScreen;
