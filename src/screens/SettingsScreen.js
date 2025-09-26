/**
 * SubMagic Settings Screen
 * Screen untuk pengaturan aplikasi dan akun
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius} from '../styles/GlobalStyles';

const SettingsScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  
  const settingsGroups = [
    {
      title: 'Akun',
      items: [
        {
          icon: 'stars',
          title: 'Beli Token',
          subtitle: '45 token tersisa',
          onPress: () => navigation.navigate('Token'),
          showChevron: true,
        },
        {
          icon: 'history',
          title: 'Riwayat Pembelian',
          subtitle: 'Lihat transaksi token',
          onPress: () => Alert.alert('Coming Soon', 'Fitur ini akan segera hadir'),
          showChevron: true,
        },
      ],
    },
    {
      title: 'Subtitle Settings',
      items: [
        {
          icon: 'text-fields',
          title: 'Font Default',
          subtitle: 'System Font',
          onPress: () => Alert.alert('Coming Soon', 'Pengaturan font akan segera hadir'),
          showChevron: true,
        },
        {
          icon: 'palette',
          title: 'Warna Default',
          subtitle: 'Putih dengan outline',
          onPress: () => Alert.alert('Coming Soon', 'Pengaturan warna akan segera hadir'),
          showChevron: true,
        },
        {
          icon: 'speed',
          title: 'Auto Line Break',
          subtitle: 'CPS ≤17, CPL ≤37',
          isSwitch: true,
          value: true,
          onValueChange: () => {},
        },
      ],
    },
    {
      title: 'Export Settings',
      items: [
        {
          icon: 'high-quality',
          title: 'Kualitas Video',
          subtitle: 'HD (1080p)',
          onPress: () => Alert.alert('Coming Soon', 'Pengaturan kualitas akan segera hadir'),
          showChevron: true,
        },
        {
          icon: 'watermark',
          title: 'Watermark',
          subtitle: 'Tampilkan jika gratis',
          isSwitch: true,
          value: true,
          onValueChange: () => {},
        },
      ],
    },
    {
      title: 'Aplikasi',
      items: [
        {
          icon: 'notifications',
          title: 'Notifikasi',
          subtitle: 'Update dan tips',
          isSwitch: true,
          value: true,
          onValueChange: () => {},
        },
        {
          icon: 'help',
          title: 'Bantuan',
          subtitle: 'FAQ dan tutorial',
          onPress: () => Alert.alert('Coming Soon', 'Halaman bantuan akan segera hadir'),
          showChevron: true,
        },
        {
          icon: 'info',
          title: 'Tentang SubMagic',
          subtitle: 'Versi 1.0.0',
          onPress: () => {
            Alert.alert(
              'SubMagic v1.0.0',
              'Smart Subtitle Generator untuk konten sosial media\n\nDibuat dengan ❤️ untuk kreator Indonesia',
            );
          },
          showChevron: true,
        },
        {
          icon: 'rate-review',
          title: 'Rating & Review',
          subtitle: 'Bantu kami berkembang',
          onPress: () => Alert.alert('Coming Soon', 'Link ke Play Store akan segera tersedia'),
          showChevron: true,
        },
      ],
    },
  ];

  const renderSettingsItem = (item, index) => (
    <TouchableOpacity
      key={index}
      style={styles.settingsItem}
      onPress={item.onPress}
      disabled={item.isSwitch}
    >
      <View style={styles.itemIcon}>
        <Icon name={item.icon} size={20} color={Colors.textPrimary} />
      </View>
      
      <View style={styles.itemContent}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
      </View>
      
      {item.isSwitch ? (
        <Switch
          value={item.value}
          onValueChange={item.onValueChange}
          trackColor={{false: Colors.border, true: Colors.primaryLight}}
          thumbColor={item.value ? Colors.primary : Colors.textMuted}
        />
      ) : item.showChevron ? (
        <Icon name="chevron-right" size={20} color={Colors.textMuted} />
      ) : null}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* User Info Card */}
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Icon name="person" size={32} color={Colors.textPrimary} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>Pengguna SubMagic</Text>
            <Text style={styles.userEmail}>Free Plan • 45 token tersisa</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Token')}>
            <Icon name="arrow-forward" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Settings Groups */}
        {settingsGroups.map((group, groupIndex) => (
          <View key={groupIndex} style={styles.settingsGroup}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.groupContainer}>
              {group.items.map((item, itemIndex) => renderSettingsItem(item, itemIndex))}
            </View>
          </View>
        ))}

        {/* Bottom Spacer */}
        <View style={styles.bottomSpacer} />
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  userCard: {
    ...GlobalStyles.card,
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.lg,
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  userEmail: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
  },
  settingsGroup: {
    marginBottom: Spacing.lg,
  },
  groupTitle: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginLeft: Spacing.lg,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  groupContainer: {
    backgroundColor: Colors.card,
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  itemSubtitle: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
  },
  bottomSpacer: {
    height: Spacing['2xl'],
  },
});

export default SettingsScreen;
