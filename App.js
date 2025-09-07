/**
 * SubMagic - Smart Subtitle Generator
 * Entry point aplikasi
 */

import React, {useEffect, useState} from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import AppNavigator from './src/navigation/AppNavigator';
import StorageService from './src/services/StorageService';
import {Colors} from './src/styles/Colors';

const App = () => {
  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState(null);

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const completed = await StorageService.isOnboardingCompleted();
      setIsOnboardingCompleted(completed);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setIsOnboardingCompleted(false);
    }
  };

  // Show loading while checking onboarding status
  if (isOnboardingCompleted === null) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor={Colors.primary} 
        translucent={false}
      />
      <NavigationContainer>
        <AppNavigator initialRouteName={isOnboardingCompleted ? 'Main' : 'Onboarding'} />
      </NavigationContainer>
      <Toast />
    </SafeAreaProvider>
  );
};

export default App;
