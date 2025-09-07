/**
 * SubMagic Home Screen
 * Main landing screen dengan fitur utama
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius, Shadows} from '../styles/GlobalStyles';

const {width} = Dimensions.get('window');

const HomeScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [tokens, setTokens] = useState(45); // Demo token count
  const [recentProjects] = useState([
    {id: 1, title: 'Video TikTok 1', duration: '0:30', date: 'Hari ini'},
    {id: 2, title: 'IG Reels Dance', duration: '0:15', date: 'Kemarin'},
  ]);

  const quickActions = [
    {
      id: 'new-project',
      title: 'Project Baru',
      subtitle: 'Import video & mulai',
      icon: 'add-circle',
      gradient: Colors.gradientPrimary,
      onPress: () => navigation.navigate('VideoPicker'),
    },
    {
      id: 'templates',
      title: 'Template Subtitle',
      subtitle: 'Style viral terbaru',
      icon: 'palette',
      gradient: Colors.gradientSecondary,
      onPress: () => navigation.navigate('Templates'),
    },
    {
      id: 'buy-tokens',
      title: 'Beli Token',
      subtitle: 'Export tanpa watermark',
      icon: 'stars',
      gradient: Colors.gradientAccent,
      onPress: () => navigation.navigate('Token'),
    },
  ];

  const features = [
    {
      icon: 'translate',
      title: 'Bahasa Indonesia + English',
      description: 'Paham slang dan kode-switching',
    },
    {
      icon: 'speed',
      title: 'Real-time Processing',
      description: 'Transcribe < 60 detik untuk video pendek',
    },
    {
      icon: 'auto-fix-high',
      title: 'Auto Line Breaking',
      description: 'CPS ≤17, CPL ≤37 untuk readability',
    },
    {
      icon: 'shield',
      title: 'Safe Zone Placement',
      description: 'Anti tertutup UI TikTok/Instagram',
    },
  ];

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Selamat datang di</Text>
          <Text style={styles.appName}>SubMagic ✨</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.tokenButton}
          onPress={() => navigation.navigate('Token')}
        >
          <LinearGradient
            colors={[Colors.token, Colors.tokenLight]}
            style={styles.tokenGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            <Icon name="stars" size={18} color={Colors.textPrimary} />
            <Text style={styles.tokenText}>{tokens}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.quickActionCard}
                onPress={action.onPress}
              >
                <LinearGradient
                  colors={action.gradient}
                  style={styles.quickActionGradient}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                >
                  <View style={styles.quickActionIcon}>
                    <Icon 
                      name={action.icon} 
                      size={32} 
                      color={Colors.textPrimary}
                    />
                  </View>
                  <Text style={styles.quickActionTitle}>{action.title}</Text>
                  <Text style={styles.quickActionSubtitle}>{action.subtitle}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent Projects */}
        {recentProjects.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Project Terbaru</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Projects')}>
                <Text style={styles.seeAllText}>Lihat Semua</Text>
              </TouchableOpacity>
            </View>
            
            {recentProjects.map((project) => (
              <TouchableOpacity key={project.id} style={styles.projectCard}>
                <View style={styles.projectIcon}>
                  <Icon name="video-library" size={24} color={Colors.primary} />
                </View>
                <View style={styles.projectInfo}>
                  <Text style={styles.projectTitle}>{project.title}</Text>
                  <Text style={styles.projectMeta}>
                    {project.duration} • {project.date}
                  </Text>
                </View>
                <Icon name="chevron-right" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Features Showcase */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kenapa SubMagic?</Text>
          <View style={styles.featuresContainer}>
            {features.map((feature, index) => (
              <View key={index} style={styles.featureCard}>
                <View style={styles.featureIcon}>
                  <Icon 
                    name={feature.icon} 
                    size={24} 
                    color={Colors.primary}
                  />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaSection}>
          <LinearGradient
            colors={Colors.gradientPrimary}
            style={styles.ctaGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
          >
            <Text style={styles.ctaTitle}>Siap Membuat Konten Viral? 🚀</Text>
            <Text style={styles.ctaDescription}>
              Upload video pertamamu dan rasakan magic-nya!
            </Text>
            <TouchableOpacity 
              style={styles.ctaButton}
              onPress={() => navigation.navigate('VideoPicker')}
            >
              <Text style={styles.ctaButtonText}>Mulai Project Baru</Text>
              <Icon 
                name="arrow-forward" 
                size={20} 
                color={Colors.primary}
                style={{marginLeft: Spacing.xs}}
              />
            </TouchableOpacity>
          </LinearGradient>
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
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  greeting: {
    ...TextStyles.body,
    color: Colors.textMuted,
  },
  appName: {
    ...TextStyles.h2,
    color: Colors.textPrimary,
  },
  tokenButton: {
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  tokenGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  tokenText: {
    ...TextStyles.buttonSmall,
    marginLeft: Spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing['2xl'],
  },
  section: {
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  seeAllText: {
    ...TextStyles.body,
    color: Colors.primary,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.medium,
  },
  quickActionGradient: {
    padding: Spacing.md,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
  },
  quickActionIcon: {
    marginBottom: Spacing.sm,
  },
  quickActionTitle: {
    ...TextStyles.buttonSmall,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  quickActionSubtitle: {
    ...TextStyles.caption,
    textAlign: 'center',
    color: Colors.textSecondary,
  },
  projectCard: {
    ...GlobalStyles.card,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  projectIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  projectInfo: {
    flex: 1,
  },
  projectTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  projectMeta: {
    ...TextStyles.caption,
    color: Colors.textMuted,
  },
  featuresContainer: {
    gap: Spacing.md,
  },
  featureCard: {
    ...GlobalStyles.cardSmall,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  featureDescription: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  ctaSection: {
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    ...Shadows.large,
  },
  ctaGradient: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  ctaTitle: {
    ...TextStyles.h3,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  ctaDescription: {
    ...TextStyles.body,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    color: Colors.textSecondary,
  },
  ctaButton: {
    backgroundColor: Colors.textPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    ...Shadows.small,
  },
  ctaButtonText: {
    ...TextStyles.button,
    color: Colors.primary,
  },
});

export default HomeScreen;
