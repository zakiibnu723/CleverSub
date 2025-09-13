/**
 * Professional Home Header Component
 * Clean header with greeting, app name, and token display
 */

import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {Colors} from '../../styles/Colors';
import {TextStyles} from '../../styles/Typography';
import {Spacing, BorderRadius, Shadows} from '../../styles/GlobalStyles';

const HomeHeader = ({tokens, onTokenPress}) => {
  return (
    <View style={styles.container}>
      <View style={styles.greetingSection}>
        {/* <Text style={styles.greeting}>Selamat datang di</Text> */}
        <Text style={styles.appName}>SubMagic ✨</Text>
        <Text style={styles.subtitle}>Buat subtitle otomatis dengan AI</Text>
      </View>
      
      <TouchableOpacity 
        style={styles.tokenButton}
        onPress={onTokenPress}
        activeOpacity={0.8}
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
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.background,
  },
  greetingSection: {
    flex: 1,
  },
  greeting: {
    ...TextStyles.body,
    color: Colors.textMuted,
    fontSize: 14,
  },
  appName: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    marginTop: -2,
  },
  subtitle: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.xs,
  },
  tokenButton: {
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    ...Shadows.small,
  },
  tokenGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  tokenText: {
    ...TextStyles.button,
    marginLeft: Spacing.xs,
    fontWeight: '600',
    fontSize: 16,
  },
});

export default HomeHeader;
