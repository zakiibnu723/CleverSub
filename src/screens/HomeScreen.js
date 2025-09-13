/**
 * SubMagic Home Screen - Modular Professional Version
 * Clean, modular home screen with actual project management
 */

import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  RefreshControl,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';

import {Colors} from '../styles/Colors';
import {Spacing} from '../styles/GlobalStyles';
import StorageService from '../services/StorageService';

// Modular Components
import HomeHeader from '../components/home/HomeHeader';
import QuickActionHero from '../components/home/QuickActionHero';
import RecentProjects from '../components/home/RecentProjects';
import FeaturesShowcase from '../components/home/FeaturesShowcase';

const HomeScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [tokens, setTokens] = useState(50);
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load data on screen focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [userTokens, projects] = await Promise.all([
        StorageService.getUserTokens(),
        StorageService.getRecentProjects(),
      ]);
      
      setTokens(userTokens);
      setRecentProjects(projects);
      console.log('Loaded recent projects:', projects);
    } catch (error) {
      console.error('Error loading home data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleNewProject = () => {
    navigation.navigate('VideoPicker');
  };

  const handleTokenPress = () => {
    navigation.navigate('Token');
  };

  const handleProjectPress = (project) => {
    console.log('🏠 Opening project from home:', {
      id: project.id,
      title: project.title,
      status: project.status,
      subtitleCount: project.subtitles?.length || 0,
      hasVideoUri: !!project.videoUri
    });
    navigation.navigate('Editor', {
      projectId: project.id,
      videoUri: project.videoUri,
      videoName: project.title,
    });
  };

  const handleSeeAllProjects = () => {
    // Since we removed ProjectsScreen, navigate to a simple list or stay on Home
    // For now, we'll implement a simple full list view later
    console.log('See all projects - to be implemented');
  };

  // Update or add project in state and storage
  const handleProjectUpdate = async (updatedProject) => {
    try {
      await StorageService.saveProject(updatedProject);
      setRecentProjects(prevProjects => {
        const exists = prevProjects.some(p => p.id === updatedProject.id);
        if (exists) {
          return prevProjects.map(project =>
            project.id === updatedProject.id ? updatedProject : project
          );
        } else {
          // Add new project to top, show all
          return [updatedProject, ...prevProjects];
        }
      });
      console.log('✅ Project updated:', updatedProject.title);
    } catch (error) {
      console.error('❌ Error updating project:', error);
    }
  };

  // Handle duplicate project (add to state and storage)
  const handleProjectDuplicate = async (newProject) => {
    try {
      await StorageService.saveProject(newProject);
  setRecentProjects(prevProjects => [newProject, ...prevProjects]);
      console.log('✅ Project duplicated:', newProject.title);
    } catch (error) {
      console.error('❌ Error duplicating project:', error);
    }
  };

  const handleProjectDelete = async (projectId) => {
    try {
      // First find the project to get thumbnail path
      const project = recentProjects.find(p => p.id === projectId);
      
      // Delete project from storage
      await StorageService.deleteProject(projectId);
      
      // Delete thumbnail if exists
      if (project?.thumbnail) {
        const VideoThumbnailGenerator = require('../utils/VideoThumbnailGenerator').default;
        await VideoThumbnailGenerator.deleteThumbnail(project.thumbnail);
      }
      
      // Update local state
      setRecentProjects(prevProjects => 
        prevProjects.filter(project => project.id !== projectId)
      );
      
      console.log('🗑️ Project deleted:', projectId);
    } catch (error) {
      console.error('❌ Error deleting project:', error);
    }
  };

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Professional Header */}
      <HomeHeader 
        tokens={tokens}
        onTokenPress={handleTokenPress}
      />

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Hero Quick Action */}
        <QuickActionHero onNewProject={handleNewProject} />

        {/* Recent Projects */}
        <RecentProjects
          projects={recentProjects}
          loading={loading}
          onProjectPress={handleProjectPress}
          onSeeAll={handleSeeAllProjects}
          onProjectUpdate={handleProjectUpdate}
          onProjectDelete={handleProjectDelete}
          onProjectDuplicate={handleProjectDuplicate}
        />

        {/* Features Showcase */}
        <FeaturesShowcase />
      </ScrollView>
    </View>
  );
};

/**
 * Professional SaaS Home Screen Styles
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xl * 2,
  },
});

export default HomeScreen;
