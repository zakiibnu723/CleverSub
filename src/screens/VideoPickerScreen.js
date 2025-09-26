/**
 * SubMagic Video Picker Screen
 * Screen untuk memilih video dari device atau kamera
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import { pick, types } from '@react-native-documents/picker';
import MediaService from '../services/MediaService';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius, Shadows} from '../styles/GlobalStyles';

const {width} = Dimensions.get('window');

const VideoPickerScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const videoFormats = [
    'MP4', 'MOV', 'AVI', 'MKV', '3GP', 'WEBM'
  ];

  const videoSpecs = [
    {
      icon: 'timer',
      title: 'Durasi',
      description: 'Maksimal 10 menit',
      color: Colors.primary,
    },
    {
      icon: 'high-quality',
      title: 'Resolusi',
      description: '720p - 4K',
      color: Colors.secondary,
    },
    {
      icon: 'file-present',
      title: 'Ukuran',
      description: 'Maksimal 500MB',
      color: Colors.accent,
    },
    {
      icon: 'volume-up',
      title: 'Audio',
      description: 'Wajib ada suara',
      color: Colors.warning,
    },
  ];

  const handlePickVideo = async () => {
    try {
      setIsProcessing(true);
      // pick sekarang mengembalikan array
      const [video] = await pick({ type: [types.video] });
      if (video) {
        // Validasi ukuran file (500MB = 500 * 1024 * 1024 bytes)
        if (video.size > 500 * 1024 * 1024) {
          Alert.alert(
            'File Terlalu Besar',
            'Ukuran video tidak boleh lebih dari 500MB',
          );
          setIsProcessing(false);
          return;
        }
        // Salin ke storage privat aplikasi agar persisten setelah restart
        let toEditorUri = null;
        try {
          toEditorUri = await MediaService.importVideoToAppStorage(video.uri, video.name);
          // Relink semua project yang refer ke source uri
          MediaService.relinkProjectsBySourceUri(video.uri, toEditorUri).then((changed) => {
            if (changed > 0) {
              console.log(`🔗 Relinked ${changed} projects to persistent media`);
            }
          }).catch(() => {});
        } catch (e) {
          console.warn('⚠️ Import to app storage failed, fallback to original URI', e?.message || e);
          toEditorUri = video.uri;
        }

        setSelectedVideo({ ...video, uri: toEditorUri });
        setTimeout(() => {
          // Replace the picker with editor so Back goes to Home
          navigation.replace('Editor', { videoUri: toEditorUri, videoName: video.name });
        }, 800);
      }
    } catch (error) {
      // @react-native-documents/picker tidak punya isCancel, jadi abaikan jika user cancel
      if (error?.message?.toLowerCase().includes('cancel')) {
        // User cancelled
      } else {
        Alert.alert('Error', 'Gagal memilih video');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRecordVideo = () => {
    Alert.alert(
      'Coming Soon',
      'Fitur record video akan segera hadir di update berikutnya!',
    );
  };

  const handleClose = () => {
    navigation.goBack();
  };

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Icon name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pilih Video</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Main Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Import Video</Text>
          
          <TouchableOpacity 
            style={styles.mainActionCard}
            onPress={handlePickVideo}
            disabled={isProcessing}
          >
            <LinearGradient
              colors={Colors.gradientPrimary}
              style={styles.mainActionGradient}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
            >
              <Icon 
                name={isProcessing ? "hourglass-empty" : "folder"} 
                size={48} 
                color={Colors.textPrimary}
              />
              <Text style={styles.mainActionTitle}>
                {isProcessing ? 'Memproses...' : 'Pilih dari Galeri'}
              </Text>
              <Text style={styles.mainActionSubtitle}>
                {isProcessing ? 'Mohon tunggu sebentar' : 'Import video dari device'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.mainActionCard}
            onPress={handleRecordVideo}
          >
            <LinearGradient
              colors={Colors.gradientSecondary}
              style={styles.mainActionGradient}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
            >
              <Icon name="videocam" size={48} color={Colors.textPrimary} />
              <Text style={styles.mainActionTitle}>Record Video</Text>
              <Text style={styles.mainActionSubtitle}>
                Rekam video langsung (Coming Soon)
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Supported Formats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Format Yang Didukung</Text>
          <View style={styles.formatsContainer}>
            {videoFormats.map((format, index) => (
              <View key={index} style={styles.formatChip}>
                <Text style={styles.formatText}>{format}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Video Requirements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Spesifikasi Video</Text>
          <View style={styles.specsContainer}>
            {videoSpecs.map((spec, index) => (
              <View key={index} style={styles.specCard}>
                <View style={[styles.specIcon, {backgroundColor: spec.color}]}>
                  <Icon name={spec.icon} size={20} color={Colors.textPrimary} />
                </View>
                <View style={styles.specContent}>
                  <Text style={styles.specTitle}>{spec.title}</Text>
                  <Text style={styles.specDescription}>{spec.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Tips Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tips untuk Hasil Terbaik</Text>
          <View style={styles.tipsContainer}>
            <View style={styles.tipItem}>
              <Icon name="check-circle" size={20} color={Colors.success} />
              <Text style={styles.tipText}>Pastikan audio jernih dan tidak berisik</Text>
            </View>
            <View style={styles.tipItem}>
              <Icon name="check-circle" size={20} color={Colors.success} />
              <Text style={styles.tipText}>Hindari musik background yang terlalu keras</Text>
            </View>
            <View style={styles.tipItem}>
              <Icon name="check-circle" size={20} color={Colors.success} />
              <Text style={styles.tipText}>Bicara dengan jelas dan tidak terlalu cepat</Text>
            </View>
            <View style={styles.tipItem}>
              <Icon name="check-circle" size={20} color={Colors.success} />
              <Text style={styles.tipText}>Format vertical (9:16) ideal untuk TikTok/IG</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  closeButton: {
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
  mainActionCard: {
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    ...Shadows.large,
  },
  mainActionGradient: {
    padding: Spacing.lg,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
  },
  mainActionTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  mainActionSubtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  formatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  formatChip: {
    backgroundColor: Colors.surface,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  formatText: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  specsContainer: {
    gap: Spacing.sm,
  },
  specCard: {
    ...GlobalStyles.cardSmall,
    flexDirection: 'row',
    alignItems: 'center',
  },
  specIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  specContent: {
    flex: 1,
  },
  specTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  specDescription: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
  },
  tipsContainer: {
    gap: Spacing.sm,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  tipText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
});

export default VideoPickerScreen;
