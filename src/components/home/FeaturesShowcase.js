/**
 * Features Showcase Component
 * Displays key features of SubMagic in a clean grid layout
 */

import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {Colors} from '../../styles/Colors';
import {TextStyles} from '../../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius} from '../../styles/GlobalStyles';

const FeaturesShowcase = () => {
  const features = [
    {
      icon: 'translate',
      title: 'Bahasa Indonesia + English',
      description: 'Paham slang dan kode-switching untuk konten lokal',
    },
    {
      icon: 'speed',
      title: 'Real-time Processing',
      description: 'Transcribe dalam waktu < 60 detik untuk video pendek',
    },
    {
      icon: 'auto-fix-high',
      title: 'Smart Line Breaking',
      description: 'CPS ≤17, CPL ≤37 otomatis untuk readability optimal',
    },
    {
      icon: 'shield',
      title: 'Safe Zone Placement',
      description: 'Posisi subtitle aman dari UI TikTok/Instagram',
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kenapa SubMagic?</Text>
      <Text style={styles.subtitle}>
        AI subtitle terdepan untuk konten creator Indonesia
      </Text>
      
      <View style={styles.featuresGrid}>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureCard}>
            <View style={styles.iconContainer}>
              <Icon 
                name={feature.icon} 
                size={24} 
                color={Colors.textPrimary}
              />
            </View>
            <View style={styles.content}>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  title: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 20,
  },
  featuresGrid: {
    gap: Spacing.md,
  },
  featureCard: {
    ...GlobalStyles.cardSmall,
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  featureTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  featureDescription: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    lineHeight: 18,
  },
});

export default FeaturesShowcase;
