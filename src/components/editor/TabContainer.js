import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing, BorderRadius } from '../../styles/GlobalStyles';

const TabContainer = ({ children, activeTab, onTabChange, tabs }) => {
  return (
    <View style={styles.container}>
      {/* Icon Segmented Tabs */}
      <View style={styles.segmentWrapper}>
        <View style={styles.segmentContainer}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.segmentTab, isActive && styles.segmentTabActive]}
                onPress={() => onTabChange(tab.id)}
                activeOpacity={0.8}
              >
                {tab.icon ? (
                  <Icon
                    name={tab.icon}
                    size={20}
                    color={isActive ? Colors.textSecondary : Colors.textDisabled}
                    style={styles.tabIcon}
                  />
                ) : null}
                {tab.title ? (
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {tab.title}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    marginTop: -Spacing.md,
  },
  segmentWrapper: {
    // paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    // paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
    // borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundLight,
    borderWidth: 0,
    borderColor: Colors.border,
    // borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  segmentTab: {
    flex: 1,
    minHeight: 44,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    flexDirection: 'row',
    borderBottomWidth: 2.5,
    borderBottomColor: Colors.border,
  },
  segmentTabActive: {
    // backgroundColor: Colors.primary + '12.5',
    borderTopEndRadius: BorderRadius.sm,
    borderTopStartRadius: BorderRadius.sm,
    borderColor: Colors.primary,
    borderBottomWidth: 2.5,
    borderBottomColor: Colors.primary,
  },
  tabIcon: {
    marginRight: 6,
  },
  tabLabel: {
    ...TextStyles.caption,
    color: Colors.textDisabled,
    fontWeight: '500',
    fontSize: 12,
  },
  tabLabelActive: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
  },
});

export default TabContainer;
