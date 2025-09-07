/**
 * SubMagic Token Screen
 * Screen untuk pembelian token
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius, Shadows} from '../styles/GlobalStyles';

const TokenScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [currentTokens] = useState(45);
  const [selectedPackage, setSelectedPackage] = useState(null);

  const tokenPackages = [
    {
      id: '50',
      tokens: 50,
      price: 5000,
      originalPrice: null,
      popular: false,
      description: 'Cocok untuk pemula',
    },
    {
      id: '100',
      tokens: 100,
      price: 9000,
      originalPrice: 10000,
      popular: true,
      description: 'Hemat 10% • Paling populer',
    },
    {
      id: '200',
      tokens: 200,
      price: 16000,
      originalPrice: 20000,
      popular: false,
      description: 'Hemat 20% • Best value',
    },
    {
      id: '500',
      tokens: 500,
      price: 35000,
      originalPrice: 50000,
      popular: false,
      description: 'Hemat 30% • For creators',
    },
    {
      id: '1000',
      tokens: 1000,
      price: 65000,
      originalPrice: 100000,
      popular: false,
      description: 'Hemat 35% • Professional',
    },
  ];

  const paymentMethods = [
    {
      id: 'gopay',
      name: 'GoPay',
      icon: 'account-balance-wallet',
      color: Colors.success,
    },
    {
      id: 'ovo',
      name: 'OVO',
      icon: 'account-balance-wallet',
      color: Colors.primary,
    },
    {
      id: 'dana',
      name: 'DANA',
      icon: 'account-balance-wallet',
      color: Colors.accent,
    },
    {
      id: 'shopeepay',
      name: 'ShopeePay',
      icon: 'account-balance-wallet',
      color: Colors.secondary,
    },
  ];

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const handleBuyTokens = () => {
    if (!selectedPackage) {
      Alert.alert('Pilih Paket', 'Silakan pilih paket token terlebih dahulu');
      return;
    }

    const pkg = tokenPackages.find(p => p.id === selectedPackage);
    Alert.alert(
      'Konfirmasi Pembelian',
      `Beli ${pkg.tokens} token dengan harga ${formatPrice(pkg.price)}?`,
      [
        {text: 'Batal', style: 'cancel'},
        {
          text: 'Beli',
          onPress: () => {
            Alert.alert(
              'Coming Soon',
              'Sistem pembayaran akan segera tersedia di update berikutnya!'
            );
          }
        },
      ]
    );
  };

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Beli Token</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Current Balance */}
        <View style={styles.section}>
          <LinearGradient
            colors={[Colors.token, Colors.tokenLight]}
            style={styles.balanceCard}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
          >
            <View style={styles.balanceContent}>
              <Icon name="stars" size={48} color={Colors.textPrimary} />
              <Text style={styles.balanceAmount}>{currentTokens}</Text>
              <Text style={styles.balanceLabel}>Token Tersisa</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Token Usage Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kegunaan Token</Text>
          <View style={styles.usageCard}>
            <View style={styles.usageItem}>
              <Icon name="videocam" size={20} color={Colors.primary} />
              <Text style={styles.usageText}>1 token = 1 menit video</Text>
            </View>
            <View style={styles.usageItem}>
              <Icon name="high-quality" size={20} color={Colors.secondary} />
              <Text style={styles.usageText}>HD quality butuh 3 token per menit</Text>
            </View>
            <View style={styles.usageItem}>
              <Icon name="no-watermarks" size={20} color={Colors.accent} />
              <Text style={styles.usageText}>Export tanpa watermark</Text>
            </View>
          </View>
        </View>

        {/* Token Packages */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pilih Paket Token</Text>
          <View style={styles.packagesGrid}>
            {tokenPackages.map((pkg) => (
              <TouchableOpacity
                key={pkg.id}
                style={[
                  styles.packageCard,
                  selectedPackage === pkg.id && styles.selectedPackage,
                  pkg.popular && styles.popularPackage,
                ]}
                onPress={() => setSelectedPackage(pkg.id)}
              >
                {pkg.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>POPULER</Text>
                  </View>
                )}
                
                <Text style={styles.packageTokens}>{pkg.tokens}</Text>
                <Text style={styles.packageTokensLabel}>Token</Text>
                
                <View style={styles.packagePricing}>
                  {pkg.originalPrice && (
                    <Text style={styles.originalPrice}>
                      {formatPrice(pkg.originalPrice)}
                    </Text>
                  )}
                  <Text style={styles.packagePrice}>
                    {formatPrice(pkg.price)}
                  </Text>
                </View>
                
                <Text style={styles.packageDescription}>
                  {pkg.description}
                </Text>
                
                <View style={styles.packageSelector}>
                  <Icon 
                    name={selectedPackage === pkg.id ? "radio-button-checked" : "radio-button-unchecked"} 
                    size={20} 
                    color={selectedPackage === pkg.id ? Colors.primary : Colors.textMuted}
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Payment Methods */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
          <Text style={styles.paymentNote}>
            Pembayaran aman dengan QRIS e-wallet
          </Text>
          <View style={styles.paymentMethods}>
            {paymentMethods.map((method) => (
              <View key={method.id} style={styles.paymentMethod}>
                <Icon name={method.icon} size={24} color={method.color} />
                <Text style={styles.paymentMethodName}>{method.name}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>FAQ</Text>
          <View style={styles.faqContainer}>
            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>Token tidak expired?</Text>
              <Text style={styles.faqAnswer}>
                Ya, token yang sudah dibeli tidak akan pernah expired
              </Text>
            </View>
            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>Bisa refund?</Text>
              <Text style={styles.faqAnswer}>
                Token yang sudah dibeli tidak dapat di-refund, tapi tidak expired
              </Text>
            </View>
            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>Ada diskon bulk?</Text>
              <Text style={styles.faqAnswer}>
                Ya, semakin banyak token yang dibeli, semakin murah harga per token
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Buy Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.buyButton, !selectedPackage && styles.disabledButton]}
          onPress={handleBuyTokens}
          disabled={!selectedPackage}
        >
          <LinearGradient
            colors={selectedPackage ? Colors.gradientPrimary : [Colors.textMuted, Colors.textMuted]}
            style={styles.buyGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            <Icon name="shopping-cart" size={20} color={Colors.textPrimary} />
            <Text style={styles.buyButtonText}>
              {selectedPackage 
                ? `Beli ${tokenPackages.find(p => p.id === selectedPackage)?.tokens} Token`
                : 'Pilih Paket Dulu'
              }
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
  balanceCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.large,
  },
  balanceContent: {
    alignItems: 'center',
  },
  balanceAmount: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    marginVertical: Spacing.xs,
  },
  balanceLabel: {
    ...TextStyles.body,
    color: Colors.textSecondary,
  },
  usageCard: {
    ...GlobalStyles.card,
    gap: Spacing.sm,
  },
  usageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  usageText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    flex: 1,
  },
  packagesGrid: {
    gap: Spacing.md,
  },
  packageCard: {
    ...GlobalStyles.card,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    position: 'relative',
  },
  selectedPackage: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  popularPackage: {
    borderColor: Colors.secondary,
  },
  popularBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    backgroundColor: Colors.secondary,
    paddingVertical: 2,
    paddingHorizontal: Spacing.xs,
    borderTopRightRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.sm,
  },
  popularText: {
    ...TextStyles.caption,
    color: Colors.textPrimary,
    fontSize: 10,
    fontWeight: 'bold',
  },
  packageTokens: {
    ...TextStyles.h2,
    color: Colors.token,
    marginBottom: 0,
  },
  packageTokensLabel: {
    ...TextStyles.label,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
  },
  packagePricing: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  originalPrice: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  packagePrice: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
  },
  packageDescription: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  packageSelector: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
  },
  paymentNote: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  paymentMethods: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  paymentMethod: {
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    minWidth: 80,
  },
  paymentMethodName: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  faqContainer: {
    gap: Spacing.md,
  },
  faqItem: {
    ...GlobalStyles.cardSmall,
  },
  faqQuestion: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    fontWeight: '600',
  },
  faqAnswer: {
    ...TextStyles.bodySmall,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  bottomContainer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  buyButton: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.large,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buyGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  buyButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
});

export default TokenScreen;
