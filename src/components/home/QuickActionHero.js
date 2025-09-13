/**
 * Hero Quick Action Component
 * Single prominent "New Project" button with professional styling
 */

import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Dimensions} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {Colors} from '../../styles/Colors';
import {TextStyles} from '../../styles/Typography';
import {Spacing, BorderRadius, Shadows} from '../../styles/GlobalStyles';

const {width} = Dimensions.get('window');

const QuickActionHero = ({onNewProject}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.heroButton}
        onPress={onNewProject}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={Colors.gradientPrimary}
          style={styles.gradient}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
        >
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <Icon 
                name="add-circle" 
                size={48} 
                color={Colors.textPrimary}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.title}>Proyek Baru</Text>
              <Text style={styles.subtitle}>Mulai buat subtitle otomatis dari video Anda</Text>
            </View>
            <Icon 
              name="arrow-forward" 
              size={24} 
              color={Colors.textPrimary}
              style={styles.arrow}
            />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  heroButton: {
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    ...Shadows.large,
  },
  gradient: {
    padding: Spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: Spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  arrow: {
    opacity: 0.8,
  },
});

export default QuickActionHero;
