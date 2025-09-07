/**
 * SubMagic Main Navigation
 * Stack Navigator untuk seluruh aplikasi
 */

import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import Screens
import HomeScreen from '../screens/HomeScreen';
import ProjectsScreen from '../screens/ProjectsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import VideoPickerScreen from '../screens/VideoPickerScreen';
import EditorScreen from '../screens/EditorScreen';
import ExportScreen from '../screens/ExportScreen';
import TokenScreen from '../screens/TokenScreen';
import OnboardingScreen from '../screens/OnboardingScreen';

// Styles
import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Tab Navigator untuk main screens
const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.card,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 68,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: 'System',
          fontWeight: '600',
        },
        tabBarIcon: ({focused, color, size}) => {
          let iconName;
          
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home';
          } else if (route.name === 'Projects') {
            iconName = focused ? 'folder' : 'folder-open';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings';
          }
          
          return (
            <Icon 
              name={iconName} 
              size={size} 
              color={color}
              style={{
                marginBottom: -3,
              }}
            />
          );
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen 
        name="Projects" 
        component={ProjectsScreen}
        options={{
          tabBarLabel: 'Projects',
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
        }}
      />
    </Tab.Navigator>
  );
};

// Main Stack Navigator
const AppNavigator = ({initialRouteName = 'Onboarding'}) => {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        cardStyle: {backgroundColor: Colors.background},
        cardStyleInterpolator: ({current, layouts}) => {
          return {
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
            },
          };
        },
      }}
    >
      {/* Onboarding untuk first time user */}
      <Stack.Screen 
        name="Onboarding" 
        component={OnboardingScreen}
      />
      
      {/* Main Tab Navigation */}
      <Stack.Screen 
        name="Main" 
        component={TabNavigator}
      />
      
      {/* Modal Screens */}
      <Stack.Screen 
        name="VideoPicker" 
        component={VideoPickerScreen}
        options={{
          presentation: 'modal',
          cardStyleInterpolator: ({current, layouts}) => {
            return {
              cardStyle: {
                transform: [
                  {
                    translateY: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [layouts.screen.height, 0],
                    }),
                  },
                ],
              },
            };
          },
        }}
      />
      
      {/* Full Screen Screens */}
      <Stack.Screen 
        name="Editor" 
        component={EditorScreen}
      />
      <Stack.Screen 
        name="Export" 
        component={ExportScreen}
      />
      <Stack.Screen 
        name="Token" 
        component={TokenScreen}
        options={{
          presentation: 'modal',
        }}
      />
    </Stack.Navigator>
  );
};

export default AppNavigator;
