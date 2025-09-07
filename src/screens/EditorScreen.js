/**
 * SubMagic Editor Screen
 * Screen utama untuk edit subtitle dan video
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius} from '../styles/GlobalStyles';
import ASRService from '../services/ASRService';

const {width, height} = Dimensions.get('window');

const EditorScreen = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const {videoUri, videoName} = route.params || {};
  
  const [isProcessing, setIsProcessing] = useState(true);
  const [progress, setProgress] = useState(0);
  const [subtitles, setSubtitles] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  
  // Process video dengan pipeline baru Soniox
  React.useEffect(() => {
    const processVideo = async () => {
      setIsProcessing(true);
      try {
        // Full pipeline: extract audio → upload → transcribe → get result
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
        
        setSubtitles(result.segments.map((seg, idx) => ({
          id: idx + 1,
          start: seg.start / 1000, // convert milliseconds to seconds
          end: seg.end / 1000,     // convert milliseconds to seconds
          text: seg.text,
          confidence: seg.confidence
        })));
      } catch (err) {
        console.error('Video processing error:', err);
        Alert.alert('Gagal proses video', err.message);
        // Fallback: set dummy subtitles untuk testing
        setSubtitles([
          { id: 1, start: 0, end: 3, text: 'Halo teman-teman!', confidence: 0.9 },
          { id: 2, start: 3, end: 6, text: 'Selamat datang di video ini.', confidence: 0.85 },
          { id: 3, start: 6, end: 10, text: 'Hari ini kita akan belajar sesuatu yang menarik.', confidence: 0.92 }
        ]);
      }
      setIsProcessing(false);
    };
    if (videoUri) processVideo();
  }, [videoUri]);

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

  const handleExport = () => {
    navigation.navigate('Export', {subtitles, videoUri});
  };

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
        <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
          <Text style={styles.exportText}>Export</Text>
        </TouchableOpacity>
      </View>

      {/* Video Player Area */}
      <View style={styles.videoArea}>
        <View style={styles.videoPlayer}>
          <Icon name="play-circle-filled" size={64} color={Colors.textPrimary} />
          <Text style={styles.videoPlaceholder}>Video Player</Text>
        </View>
        
        {/* Subtitle Overlay Preview */}
        <View style={styles.subtitleOverlay}>
          <Text style={styles.subtitlePreview}>
            Halo teman-teman!
          </Text>
        </View>
      </View>

      {/* Timeline */}
      <View style={styles.timeline}>
        <Text style={styles.timelineTitle}>Timeline</Text>
        <View style={styles.timelineTrack}>
          {/* Timeline implementation akan ditambah nanti */}
          <View style={styles.timelinePlaceholder}>
            <Text style={styles.timelinePlaceholderText}>
              Timeline akan muncul di sini
            </Text>
          </View>
        </View>
      </View>

      {/* Subtitle List */}
      <View style={styles.subtitlesList}>
        <Text style={styles.subtitlesTitle}>Subtitle ({subtitles.length})</Text>
        {subtitles.map((subtitle) => (
          <TouchableOpacity key={subtitle.id} style={styles.subtitleItem}>
            <View style={styles.subtitleTime}>
              <Text style={styles.timeText}>
                {Math.floor(subtitle.start)}:{String(Math.floor((subtitle.start % 1) * 100)).padStart(2, '0')}
              </Text>
            </View>
            <View style={styles.subtitleContent}>
              <Text style={styles.subtitleText}>{subtitle.text}</Text>
              {/* {subtitle.confidence && (
                <Text style={styles.confidenceText}>
                  {Math.round(subtitle.confidence * 100)}% confident
                </Text>
              )} */}
            </View>
            <TouchableOpacity style={styles.editButton}>
              <Icon name="edit" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <TouchableOpacity style={styles.controlButton}>
          <Icon name="play-arrow" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton}>
          <Icon name="pause" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton}>
          <Icon name="replay-10" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton}>
          <Icon name="forward-10" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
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
    width: '60%',
    backgroundColor: Colors.primary,
  },
  processingNote: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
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
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  videoPlayer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  timeline: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  timelineTitle: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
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
  },
  subtitleTime: {
    backgroundColor: Colors.primary,
    paddingVertical: 2,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.xs,
    marginRight: Spacing.sm,
    minWidth: 50,
  },
  timeText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    textAlign: 'center',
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
    gap: Spacing.lg,
  },
  controlButton: {
    padding: Spacing.sm,
  },
});

export default EditorScreen;
