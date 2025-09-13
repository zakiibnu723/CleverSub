/**
 * Recent Projects List Component
 * Displays actual saved projects with thumbnails and metadata
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ProjectCard from './ProjectCard';
import { Colors } from '../../styles/Colors';
import { TextStyles } from '../../styles/Typography';
import { Spacing } from '../../styles/GlobalStyles';

const RecentProjects = ({ projects, loading, onProjectPress, onSeeAll, onProjectUpdate, onProjectDelete, onProjectDuplicate }) => {
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat proyek...</Text>
      </View>
    );
  }

  if (!projects || projects.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="folder-open" size={48} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>Belum ada proyek</Text>
        <Text style={styles.emptySubtitle}>
          Buat proyek pertama Anda dengan menekan tombol "Proyek Baru" di atas
        </Text>
      </View>
    );
  }

  // Forward rename/delete/duplicate to parent if provided, else fallback
  const handleRename = (id, newTitle) => {
    const project = projects.find(p => p.id === id);
    if (onProjectUpdate && project) {
      onProjectUpdate({ ...project, title: newTitle, updatedAt: new Date().toISOString() });
    }
  };
  const handleDelete = (id) => {
    if (onProjectDelete) onProjectDelete(id);
  };
  const stripExtension = (title) => {
    if (!title) return '';
    return title.replace(/\.[a-zA-Z0-9]{2,4}$/, '');
  };
  const handleDuplicate = (project) => {
    if (!project) return;
    // Create a new project object with new id, updatedAt, lastEdited, and title (copy, no extension)
    const now = new Date().toISOString();
    const baseTitle = stripExtension(project.title || 'Untitled Project');
    const newProject = {
      ...project,
      id: Date.now().toString(),
      title: `${baseTitle} (Copy)`,
      createdAt: now,
      updatedAt: now,
      lastEdited: now,
    };
    if (onProjectDuplicate) onProjectDuplicate(newProject);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>Proyek Terbaru</Text>
        {projects.length > 3 && (
          <TouchableOpacity onPress={onSeeAll}>
            <Text style={styles.seeAllText}>Lihat Semua</Text>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={projects}
        renderItem={({ item }) => (
          <ProjectCard
            project={item}
            onPress={onProjectPress}
            onRename={handleRename}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
          />
        )}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  seeAllText: {
    ...TextStyles.body,
    color: Colors.primary,
    fontWeight: '500',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    ...TextStyles.body,
    color: Colors.textMuted,
    marginLeft: Spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl * 2,
    paddingHorizontal: Spacing.lg,
  },
  emptyTitle: {
    ...TextStyles.h4,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    ...TextStyles.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default RecentProjects;
