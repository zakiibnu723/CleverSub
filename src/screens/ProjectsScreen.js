/**
 * SubMagic Projects Screen
 * Screen untuk melihat semua project yang pernah dibuat
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Colors} from '../styles/Colors';
import {TextStyles} from '../styles/Typography';
import {GlobalStyles, Spacing, BorderRadius} from '../styles/GlobalStyles';

const ProjectsScreen = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [projects] = useState([
    {
      id: 1,
      title: 'Video TikTok Dance',
      duration: '0:30',
      date: 'Hari ini',
      status: 'completed',
      thumbnail: null,
    },
    {
      id: 2,
      title: 'IG Reels Tutorial',
      duration: '0:45',
      date: 'Kemarin',
      status: 'processing',
      thumbnail: null,
    },
    {
      id: 3,
      title: 'YouTube Shorts',
      duration: '1:00',
      date: '2 hari lalu',
      status: 'completed',
      thumbnail: null,
    },
  ]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return {name: 'check-circle', color: Colors.success};
      case 'processing':
        return {name: 'hourglass-empty', color: Colors.warning};
      case 'error':
        return {name: 'error', color: Colors.error};
      default:
        return {name: 'radio-button-unchecked', color: Colors.textMuted};
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Selesai';
      case 'processing':
        return 'Proses';
      case 'error':
        return 'Error';
      default:
        return 'Draft';
    }
  };

  const renderProject = ({item}) => {
    const statusIcon = getStatusIcon(item.status);
    
    return (
      <TouchableOpacity 
        style={styles.projectCard}
        onPress={() => {
          if (item.status === 'completed') {
            navigation.navigate('Editor', {projectId: item.id});
          }
        }}
      >
        <View style={styles.projectThumbnail}>
          <Icon name="video-library" size={32} color={Colors.primary} />
        </View>
        
        <View style={styles.projectInfo}>
          <Text style={styles.projectTitle}>{item.title}</Text>
          <Text style={styles.projectMeta}>
            {item.duration} • {item.date}
          </Text>
          <View style={styles.projectStatus}>
            <Icon 
              name={statusIcon.name} 
              size={16} 
              color={statusIcon.color}
            />
            <Text style={[styles.statusText, {color: statusIcon.color}]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.projectMenu}>
          <Icon name="more-vert" size={24} color={Colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, {paddingTop: insets.top}]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Projects</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => navigation.navigate('VideoPicker')}
        >
          <Icon name="add" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Empty State */}
      {projects.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="video-library" size={64} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Belum Ada Project</Text>
          <Text style={styles.emptyDescription}>
            Buat project pertamamu dan mulai generate subtitle!
          </Text>
          <TouchableOpacity 
            style={styles.emptyButton}
            onPress={() => navigation.navigate('VideoPicker')}
          >
            <Text style={styles.emptyButtonText}>Buat Project Baru</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Projects List */
        <FlatList
          data={projects}
          renderItem={renderProject}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.projectsList}
          showsVerticalScrollIndicator={false}
        />
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
  },
  addButton: {
    padding: Spacing.xs,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  emptyTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  emptyDescription: {
    ...TextStyles.body,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  emptyButton: {
    ...GlobalStyles.button,
    ...GlobalStyles.buttonPrimary,
  },
  emptyButtonText: {
    ...TextStyles.button,
    color: Colors.textPrimary,
  },
  projectsList: {
    padding: Spacing.lg,
    paddingBottom: Spacing['2xl'],
  },
  projectCard: {
    ...GlobalStyles.card,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  projectThumbnail: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  projectInfo: {
    flex: 1,
  },
  projectTitle: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  projectMeta: {
    ...TextStyles.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
  },
  projectStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statusText: {
    ...TextStyles.caption,
    fontWeight: '600',
  },
  projectMenu: {
    padding: Spacing.xs,
  },
});

export default ProjectsScreen;
