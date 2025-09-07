/**
 * SubMagic Export Screen
 * Screen untuk export video dengan subtitle
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  NativeModules,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import { FFmpegKit } from 'kroog-ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';
import StorageService from '../services/StorageService';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius, Shadows} from '../styles/GlobalStyles';

const ExportScreen = ({navigation, route}) => {
  const insets = useSafeAreaInsets();
  const {subtitles, videoUri} = route.params || {};
  
  const [selectedFormat, setSelectedFormat] = useState('mp4');
  const [selectedQuality, setSelectedQuality] = useState('hd');
  const [useWatermark, setUseWatermark] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const exportFormats = [
    {
      id: 'mp4',
      title: 'MP4 Video',
      subtitle: 'Subtitle menyatu dengan video',
      icon: 'movie',
      recommended: true,
    },
    {
      id: 'srt',
      title: 'SRT File',
      subtitle: 'File subtitle terpisah',
      icon: 'subtitles',
    },
    {
      id: 'ass',
      title: 'ASS File',
      subtitle: 'Advanced subtitle dengan styling',
      icon: 'text-format',
    },
  ];

  const qualityOptions = [
    {
      id: 'hd',
      title: 'HD (1080p)',
      subtitle: 'Kualitas tinggi, ukuran besar',
      recommended: true,
    },
    {
      id: 'sd',
      title: 'SD (720p)',
      subtitle: 'Kualitas bagus, ukuran sedang',
    },
    {
      id: 'low',
      title: 'Low (480p)',
      subtitle: 'Kualitas cukup, ukuran kecil',
    },
  ];

  const handleExport = async () => {
    if (!useWatermark) {
      const hasEnough = await StorageService.deductTokens(getTokenCost());
      if (!hasEnough) {
        Alert.alert('Token kurang', 'Silakan beli token untuk export tanpa watermark');
        navigation.navigate('Token');
        return;
      }
    }
    setIsExporting(true);
    try {
      if (selectedFormat === 'mp4') {
        // Generate ASS subtitle file
        const assPath = `${RNFS.CachesDirectoryPath}/sub_${Date.now()}.ass`;
        const assContent = generateASS(subtitles);
        await RNFS.writeFile(assPath, assContent, 'utf8');
        // Output video path
        const outPath = `${RNFS.CachesDirectoryPath}/export_${Date.now()}.mp4`;
        // FFmpeg command
        const watermarkFilter = useWatermark
          ? `,drawtext=text='SubMagic':x=w-tw-20:y=h-th-20:fontsize=24:fontcolor=white@0.7`
          : '';
        const command = `-i "${videoUri.replace('file://', '')}" -vf "ass='${assPath}'${watermarkFilter}" -c:a copy "${outPath}"`;
        const session = await FFmpegKit.execute(command);
        const returnCode = await session.getReturnCode();
        if (returnCode.isSuccess()) {
          Alert.alert(
            'Export Berhasil! 🎉',
            'Video sudah disimpan di galeri device kamu',
            [
              {text: 'Bagikan', onPress: () => handleShare(outPath)},
              {text: 'OK', onPress: () => navigation.popToTop()},
            ]
          );
        } else {
          throw new Error('Export gagal');
        }
      } else if (selectedFormat === 'srt') {
        // Export SRT file
        const srtPath = `${RNFS.CachesDirectoryPath}/sub_${Date.now()}.srt`;
        const srtContent = generateSRT(subtitles);
        await RNFS.writeFile(srtPath, srtContent, 'utf8');
        Alert.alert('Export SRT Berhasil!', `File SRT disimpan di ${srtPath}`);
      } else if (selectedFormat === 'ass') {
        // Export ASS file
        const assPath = `${RNFS.CachesDirectoryPath}/sub_${Date.now()}.ass`;
        const assContent = generateASS(subtitles);
        await RNFS.writeFile(assPath, assContent, 'utf8');
        Alert.alert('Export ASS Berhasil!', `File ASS disimpan di ${assPath}`);
      }
    } catch (err) {
      Alert.alert('Export Gagal', err.message);
    }
    setIsExporting(false);
  };

  const generateSRT = (subs) => subs.map((s, i) =>
    `${i+1}\n${formatTime(s.start)} --> ${formatTime(s.end)}\n${s.text}\n`
  ).join('\n');

  const generateASS = (subs) => {
    const header = `[Script Info]
Title: SubMagic
ScriptType: v4.00+
Collisions: Normal
PlayResY: 720
PlayResX: 1280

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,36,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,2,2,640,640,30,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
    const events = subs.map(s =>
      `Dialogue: 0,${formatTimeASS(s.start)},${formatTimeASS(s.end)},Default,,0,0,0,,${s.text}`
    ).join('\n');
    return header + events;
  };

  const formatTime = (t) => {
    const h = String(Math.floor(t/3600)).padStart(2,'0');
    const m = String(Math.floor((t%3600)/60)).padStart(2,'0');
    const s = String(Math.floor(t%60)).padStart(2,'0');
    const ms = String(Math.floor((t%1)*1000)).padStart(3,'0');
    return `${h}:${m}:${s},${ms}`;
  };

  const formatTimeASS = (t) => {
    const h = String(Math.floor(t/3600)).padStart(1,'0');
    const m = String(Math.floor((t%3600)/60)).padStart(2,'0');
    const s = String(Math.floor(t%60)).padStart(2,'0');
    const cs = String(Math.floor((t%1)*100)).padStart(2,'0');
    return `${h}:${m}:${s}.${cs}`;
  };

  const handleShare = (filePath) => {
    Alert.alert('Coming Soon', 'Fitur share langsung akan segera tersedia');
  };

  const getTokenCost = () => {
    // Hitung biaya token berdasarkan format dan kualitas
    let baseCost = 5; // Base cost untuk export tanpa watermark
    if (selectedFormat === 'mp4') {
      switch (selectedQuality) {
        case 'hd': baseCost = 10; break;
        case 'sd': baseCost = 7; break;
        case 'low': baseCost = 5; break;
      }
    }
    return baseCost;
  };

  if (isExporting) {
    return (
      <View style={styles.exportingContainer}>
        <Icon name="video-settings" size={64} color={Colors.primary} />
        <Text style={styles.exportingTitle}>Sedang Export Video...</Text>
        <Text style={styles.exportingSubtitle}>
          Mohon tunggu, proses ini memakan waktu beberapa menit
        </Text>
        <View style={styles.progressBar}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.exportingNote}>
          Jangan tutup aplikasi saat proses export
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Export Video</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Format Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Format Export</Text>
          {exportFormats.map((format) => (
            <TouchableOpacity
              key={format.id}
              style={[
                styles.optionCard,
                selectedFormat === format.id && styles.selectedCard
              ]}
              onPress={() => setSelectedFormat(format.id)}
            >
              <View style={styles.optionIcon}>
                <Icon name={format.icon} size={24} color={Colors.primary} />
              </View>
              <View style={styles.optionContent}>
                <View style={styles.optionHeader}>
                  <Text style={styles.optionTitle}>{format.title}</Text>
                  {format.recommended && (
                    <View style={styles.recommendedBadge}>
                      <Text style={styles.recommendedText}>Recommended</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.optionSubtitle}>{format.subtitle}</Text>
              </View>
              <Icon 
                name={selectedFormat === format.id ? "radio-button-checked" : "radio-button-unchecked"} 
                size={20} 
                color={selectedFormat === format.id ? Colors.primary : Colors.textMuted}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Quality Selection (only for MP4) */}
        {selectedFormat === 'mp4' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kualitas Video</Text>
            {qualityOptions.map((quality) => (
              <TouchableOpacity
                key={quality.id}
                style={[
                  styles.optionCard,
                  selectedQuality === quality.id && styles.selectedCard
                ]}
                onPress={() => setSelectedQuality(quality.id)}
              >
                <View style={styles.optionContent}>
                  <View style={styles.optionHeader}>
                    <Text style={styles.optionTitle}>{quality.title}</Text>
                    {quality.recommended && (
                      <View style={styles.recommendedBadge}>
                        <Text style={styles.recommendedText}>Recommended</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.optionSubtitle}>{quality.subtitle}</Text>
                </View>
                <Icon 
                  name={selectedQuality === quality.id ? "radio-button-checked" : "radio-button-unchecked"} 
                  size={20} 
                  color={selectedQuality === quality.id ? Colors.primary : Colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Watermark Option */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Watermark</Text>
          
          <View style={styles.watermarkCard}>
            <TouchableOpacity
              style={[styles.watermarkOption, useWatermark && styles.selectedWatermark]}
              onPress={() => setUseWatermark(true)}
            >
              <Icon name="check-circle" size={20} color={Colors.success} />
              <View style={styles.watermarkContent}>
                <Text style={styles.watermarkTitle}>Gratis dengan Watermark</Text>
                <Text style={styles.watermarkSubtitle}>Logo SubMagic di pojok video</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.watermarkOption, !useWatermark && styles.selectedWatermark]}
              onPress={() => setUseWatermark(false)}
            >
              <Icon name="stars" size={20} color={Colors.token} />
              <View style={styles.watermarkContent}>
                <Text style={styles.watermarkTitle}>Tanpa Watermark</Text>
                <Text style={styles.watermarkSubtitle}>
                  Butuh {getTokenCost()} token
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Export Summary */}
        {/* <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Export</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Format:</Text>
              <Text style={styles.summaryValue}>{selectedFormat.toUpperCase()}</Text>
            </View>
            {selectedFormat === 'mp4' && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Kualitas:</Text>
                <Text style={styles.summaryValue}>
                  {qualityOptions.find(q => q.id === selectedQuality)?.title}
                </Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtitle:</Text>
              <Text style={styles.summaryValue}>{subtitles?.length || 0} baris</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Cost:</Text>
              <Text style={[styles.summaryValue, {color: useWatermark ? Colors.success : Colors.token}]}>
                {useWatermark ? 'GRATIS' : `${getTokenCost()} Token`}
              </Text>
            </View>
          </View>
        </View> */}
      </ScrollView>

      {/* Bottom Export Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExport}
        >
          <LinearGradient
            colors={Colors.gradientPrimary}
            style={styles.exportGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            <Icon name="download" size={20} color={Colors.textPrimary} />
            <Text style={styles.exportButtonText}>
              {useWatermark ? 'Export Gratis' : `Export (${getTokenCost()} Token)`}
            </Text>
          </LinearGradient>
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
  exportingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
  },
  exportingTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  exportingSubtitle: {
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
    width: '40%',
    backgroundColor: Colors.primary,
  },
  exportingNote: {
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
  },
  placeholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  optionCard: {
    ...GlobalStyles.cardSmall,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  optionTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginRight: Spacing.sm,
  },
  recommendedBadge: {
    backgroundColor: Colors.success,
    paddingVertical: 2,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  recommendedText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    fontSize: 10,
  },
  optionSubtitle: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
  },
  watermarkCard: {
    ...GlobalStyles.card,
    gap: Spacing.sm,
  },
  watermarkOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedWatermark: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  watermarkContent: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  watermarkTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  watermarkSubtitle: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
  },
  summaryCard: {
    ...GlobalStyles.card,
    gap: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    ...TextStyles.body,
    color: Colors.textSecondary,
  },
  summaryValue: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  bottomContainer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  exportButton: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.large,
  },
  exportGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  exportButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
});

export default ExportScreen;
