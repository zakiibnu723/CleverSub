/**
 * SubMagic Typography System
 * Professional Typography Scale
 */

import {Platform} from 'react-native';
import {Colors} from './Colors';

// Font Families
export const FontFamily = {
  regular: Platform.select({
    ios: 'System',
    android: 'Roboto',
  }),
  medium: Platform.select({
    ios: 'System',
    android: 'Roboto-Medium',
  }),
  bold: Platform.select({
    ios: 'System',
    android: 'Roboto-Bold',
  }),
  // Custom fonts untuk subtitle templates
  subtitle: Platform.select({
    ios: 'System',
    android: 'Roboto-Bold',
  }),
};

// Font Sizes - Menggunakan scale yang professional
export const FontSize = {
  tiny: 10,
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
};

// Line Heights
export const LineHeight = {
  tight: 1.25,
  normal: 1.5,
  relaxed: 1.75,
  loose: 2,
};

// Text Styles untuk konsistensi
export const TextStyles = {
  // Headings
  h1: {
    fontSize: FontSize['4xl'],
    fontFamily: FontFamily.bold,
    lineHeight: FontSize['4xl'] * LineHeight.tight,
    color: Colors.textPrimary,
  },
  h2: {
    fontSize: FontSize['3xl'],
    fontFamily: FontFamily.bold,
    lineHeight: FontSize['3xl'] * LineHeight.tight,
    color: Colors.textPrimary,
  },
  h3: {
    fontSize: FontSize['2xl'],
    fontFamily: FontFamily.bold,
    lineHeight: FontSize['2xl'] * LineHeight.tight,
    color: Colors.textPrimary,
  },
  h4: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.xl * LineHeight.normal,
    color: Colors.textPrimary,
  },
  
  // Body Text
  bodyLarge: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.regular,
    lineHeight: FontSize.lg * LineHeight.normal,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.regular,
    lineHeight: FontSize.base * LineHeight.normal,
    color: Colors.textPrimary,
  },
  bodySmall: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    lineHeight: FontSize.sm * LineHeight.normal,
    color: Colors.textSecondary,
  },
  
  // Special Text
  caption: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    lineHeight: FontSize.xs * LineHeight.normal,
    color: Colors.textMuted,
  },
  label: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.medium,
    lineHeight: FontSize.sm * LineHeight.normal,
    color: Colors.textSecondary,
  },
  
  // Button Text
  buttonLarge: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.lg * LineHeight.tight,
    color: Colors.textPrimary,
  },
  button: {
    fontSize: FontSize.base,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.base * LineHeight.tight,
    color: Colors.textPrimary,
  },
  buttonSmall: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.sm * LineHeight.tight,
    color: Colors.textPrimary,
  },
  
  // Subtitle Styles untuk video
  subtitleLarge: {
    fontSize: FontSize['2xl'],
    fontFamily: FontFamily.bold,
    lineHeight: FontSize['2xl'] * LineHeight.tight,
    color: Colors.subtitleWhite,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.xl * LineHeight.tight,
    color: Colors.subtitleWhite,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 4,
  },
  subtitleSmall: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
    lineHeight: FontSize.lg * LineHeight.tight,
    color: Colors.subtitleWhite,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 4,
  },
};
