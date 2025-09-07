/**
 * SubMagic Onboarding Screen
 * Welcome screen dengan introduction fitur-fitur utama
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius} from '../styles/GlobalStyles';
import StorageService from '../services/StorageService';

const {width, height} = Dimensions.get('window');

const OnboardingScreen = ({navigation}) => {
  const [currentPage, setCurrentPage] = useState(0);

  const onboardingData = [
    {
      title: '🎬 Smart Subtitle Generator',
      subtitle: 'Buat subtitle otomatis untuk konten TikTok & Instagram',
      description: 'AI terdepan yang paham bahasa gaul Indonesia dan kode-switching',
      icon: 'subtitles',
      gradient: Colors.gradientPrimary,
    },
    {
      title: '⚡ Super Cepat & Akurat',
      subtitle: 'Transcribe video dalam hitungan detik',
      description: 'VAD (Voice Activity Detection) untuk timing yang presisi',
      icon: 'speed',
      gradient: Colors.gradientSecondary,
    },
    {
      title: '🎨 Template Viral',
      subtitle: 'Style subtitle yang lagi trending',
      description: 'Karaoke bounce, highlight words, dan safe-zone placement',
      icon: 'palette',
      gradient: Colors.gradientAccent,
    },
    {
      title: '💰 Token System',
      subtitle: 'Bayar sesuai pemakaian, tanpa subscription',
      description: 'Export gratis dengan watermark, atau beli token untuk premium',
      icon: 'stars',
      gradient: [...Colors.gradientPrimary].reverse(),
    },
  ];

  const handleNext = () => {
    if (currentPage < onboardingData.length - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      handleGetStarted();
    }
  };

  const handleSkip = () => {
    handleGetStarted();
  };

  const handleGetStarted = async () => {
    try {
      await StorageService.setOnboardingCompleted();
      navigation.replace('Main');
    } catch (error) {
      console.error('Error setting onboarding completed:', error);
      navigation.replace('Main');
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={Colors.gradientDark}
        style={styles.gradientBackground}
      >
        {/* Skip Button */}
        <TouchableOpacity 
          style={styles.skipButton}
          onPress={handleSkip}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        {/* Content */}
        <ScrollView 
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const page = Math.round(e.nativeEvent.contentOffset.x / width);
            setCurrentPage(page);
          }}
        >
          {onboardingData.map((item, index) => (
            <View key={index} style={styles.page}>
              <LinearGradient
                colors={item.gradient}
                style={styles.iconContainer}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
              >
                <Icon 
                  name={item.icon} 
                  size={80} 
                  color={Colors.textPrimary}
                />
              </LinearGradient>

              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Page Indicators */}
        <View style={styles.indicatorContainer}>
          {onboardingData.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                {
                  backgroundColor: index === currentPage 
                    ? Colors.primary 
                    : Colors.textMuted,
                  width: index === currentPage ? 24 : 8,
                }
              ]}
            />
          ))}
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.nextButton}
            onPress={handleNext}
          >
            <LinearGradient
              colors={Colors.gradientPrimary}
              style={styles.nextButtonGradient}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
            >
              <Text style={styles.nextButtonText}>
                {currentPage === onboardingData.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}
              </Text>
              <Icon 
                name="arrow-forward" 
                size={20} 
                color={Colors.textPrimary}
                style={{marginLeft: Spacing.xs}}
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: Spacing.lg,
    zIndex: 10,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  skipText: {
    ...TextStyles.body,
    color: Colors.textMuted,
  },
  page: {
    width,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  iconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing['2xl'],
  },
  title: {
    ...TextStyles.h2,
    textAlign: 'center',
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  subtitle: {
    ...TextStyles.bodyLarge,
    textAlign: 'center',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  description: {
    ...TextStyles.body,
    textAlign: 'center',
    color: Colors.textMuted,
    paddingHorizontal: Spacing.lg,
    lineHeight: 24,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  indicator: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
    transition: 'all 0.3s ease',
  },
  bottomContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  nextButton: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  nextButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
});

export default OnboardingScreen;
