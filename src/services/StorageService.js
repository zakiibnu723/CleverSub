/**
 * SubMagic Storage Utils
 * Utilities untuk menyimpan dan mengelola data aplikasi
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage Keys
const STORAGE_KEYS = {
  USER_TOKENS: 'user_tokens',
  USER_SETTINGS: 'user_settings',
  PROJECTS: 'projects',
  RECENT_PROJECTS: 'recent_projects',
  ONBOARDING_COMPLETED: 'onboarding_completed',
  SUBTITLE_TEMPLATES: 'subtitle_templates',
  EXPORT_HISTORY: 'export_history',
};

class StorageService {
  /**
   * Get user tokens
   * @returns {Promise<number>}
   */
  async getUserTokens() {
    try {
      const tokens = await AsyncStorage.getItem(STORAGE_KEYS.USER_TOKENS);
      return tokens ? parseInt(tokens, 10) : 50; // Default 50 free tokens
    } catch (error) {
      console.error('Error getting user tokens:', error);
      return 50;
    }
  }

  /**
   * Set user tokens
   * @param {number} tokens 
   * @returns {Promise<void>}
   */
  async setUserTokens(tokens) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_TOKENS, tokens.toString());
    } catch (error) {
      console.error('Error setting user tokens:', error);
      throw error;
    }
  }

  /**
   * Deduct tokens untuk export
   * @param {number} amount 
   * @returns {Promise<boolean>} - Success status
   */
  async deductTokens(amount) {
    try {
      const currentTokens = await this.getUserTokens();
      if (currentTokens >= amount) {
        await this.setUserTokens(currentTokens - amount);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deducting tokens:', error);
      return false;
    }
  }

  /**
   * Add tokens (dari pembelian)
   * @param {number} amount 
   * @returns {Promise<void>}
   */
  async addTokens(amount) {
    try {
      const currentTokens = await this.getUserTokens();
      await this.setUserTokens(currentTokens + amount);
    } catch (error) {
      console.error('Error adding tokens:', error);
      throw error;
    }
  }

  /**
   * Get user settings
   * @returns {Promise<object>}
   */
  async getUserSettings() {
    try {
      const settings = await AsyncStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
      return settings ? JSON.parse(settings) : this.getDefaultSettings();
    } catch (error) {
      console.error('Error getting user settings:', error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Set user settings
   * @param {object} settings 
   * @returns {Promise<void>}
   */
  async setUserSettings(settings) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.error('Error setting user settings:', error);
      throw error;
    }
  }

  /**
   * Get default settings
   * @returns {object}
   */
  getDefaultSettings() {
    return {
      subtitleStyle: {
        fontFamily: 'System',
        fontSize: 20,
        color: '#FFFFFF',
        backgroundColor: 'rgba(0,0,0,0.7)',
        outlineColor: '#000000',
        outlineWidth: 2,
        alignment: 'center',
      },
      exportSettings: {
        quality: 'hd',
        format: 'mp4',
        watermark: true,
      },
      autoLineBreak: true,
      notifications: true,
      language: 'id',
    };
  }

  /**
   * Save project
   * @param {object} project 
   * @returns {Promise<string>} - Project ID
   */
  async saveProject(project) {
    try {
      const projects = await this.getProjects();
      const projectId = project.id || Date.now().toString();
      
      const nowIso = new Date().toISOString();
      const prev = projects[projectId] || {};
      
      // Determine if this save is a meaningful edit (title/subtitles/status change)
      const titleChanged = prev.title !== project.title && typeof project.title === 'string';
      const subsChanged = Array.isArray(project.subtitles) && project.subtitles !== prev.subtitles;
      const statusChanged = prev.status !== project.status && typeof project.status === 'string';

      const projectData = {
        ...prev,
        ...project,
        id: projectId,
        updatedAt: nowIso,
        createdAt: project.createdAt || prev.createdAt || nowIso,
        lastEdited: (titleChanged || subsChanged) ? nowIso : (project.lastEdited || prev.lastEdited || null),
      };

      projects[projectId] = projectData;
      await AsyncStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
      
  // Update recent projects (sorted inside)
  await this.addToRecentProjects(projectData);
      
      return projectId;
    } catch (error) {
      console.error('Error saving project:', error);
      throw error;
    }
  }

  /**
   * Get all projects
   * @returns {Promise<object>}
   */
  async getProjects() {
    try {
      const projects = await AsyncStorage.getItem(STORAGE_KEYS.PROJECTS);
      return projects ? JSON.parse(projects) : {};
    } catch (error) {
      console.error('Error getting projects:', error);
      return {};
    }
  }

  /**
   * Get project by ID
   * @param {string} projectId 
   * @returns {Promise<object|null>}
   */
  async getProject(projectId) {
    try {
      const projects = await this.getProjects();
      return projects[projectId] || null;
    } catch (error) {
      console.error('Error getting project:', error);
      return null;
    }
  }

  /**
   * Delete project
   * @param {string} projectId 
   * @returns {Promise<void>}
   */
  async deleteProject(projectId) {
    try {
      const projects = await this.getProjects();
      delete projects[projectId];
      await AsyncStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
      
      // Remove from recent projects
      await this.removeFromRecentProjects(projectId);
    } catch (error) {
      console.error('Error deleting project:', error);
      throw error;
    }
  }

  /**
   * Get recent projects
   * @param {number} limit 
   * @returns {Promise<Array>}
   */
  async getRecentProjects() {
    try {
      const recent = await AsyncStorage.getItem(STORAGE_KEYS.RECENT_PROJECTS);
      const recentList = recent ? JSON.parse(recent) : [];
      // Sort by lastEdited desc, fallback to updatedAt
      const sorted = recentList.sort((a, b) => {
        const aTime = Date.parse(a.lastEdited || a.updatedAt || 0) || 0;
        const bTime = Date.parse(b.lastEdited || b.updatedAt || 0) || 0;
        return bTime - aTime;
      });
      return sorted;
    } catch (error) {
      console.error('Error getting recent projects:', error);
      return [];
    }
  }

  /**
   * Add project to recent list
   * @param {object} project 
   * @returns {Promise<void>}
   */
  async addToRecentProjects(project) {
    try {
      // Use raw storage to avoid double-sorting recursion
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.RECENT_PROJECTS);
      const recent = stored ? JSON.parse(stored) : [];
      const filtered = recent.filter(p => p.id !== project.id);
      const merged = [project, ...filtered];
      // Sort by lastEdited desc, fallback to updatedAt
      merged.sort((a, b) => {
        const aTime = Date.parse(a.lastEdited || a.updatedAt || 0) || 0;
        const bTime = Date.parse(b.lastEdited || b.updatedAt || 0) || 0;
        return bTime - aTime;
      });
      const updated = merged.slice(0, 10);
      await AsyncStorage.setItem(STORAGE_KEYS.RECENT_PROJECTS, JSON.stringify(updated));
    } catch (error) {
      console.error('Error adding to recent projects:', error);
    }
  }

  /**
   * Remove project from recent list
   * @param {string} projectId 
   * @returns {Promise<void>}
   */
  async removeFromRecentProjects(projectId) {
    try {
      const recent = await this.getRecentProjects(10);
      const filtered = recent.filter(p => p.id !== projectId);
      await AsyncStorage.setItem(STORAGE_KEYS.RECENT_PROJECTS, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing from recent projects:', error);
    }
  }

  /**
   * Check if onboarding completed
   * @returns {Promise<boolean>}
   */
  async isOnboardingCompleted() {
    try {
      const completed = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
      return completed === 'true';
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      return false;
    }
  }

  /**
   * Mark onboarding as completed
   * @returns {Promise<void>}
   */
  async setOnboardingCompleted() {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, 'true');
    } catch (error) {
      console.error('Error setting onboarding completed:', error);
      throw error;
    }
  }

  /**
   * Save export history
   * @param {object} exportData 
   * @returns {Promise<void>}
   */
  async saveExportHistory(exportData) {
    try {
      const history = await this.getExportHistory();
      const newEntry = {
        ...exportData,
        id: Date.now().toString(),
        exportedAt: new Date().toISOString(),
      };
      
      const updated = [newEntry, ...history].slice(0, 50); // Keep last 50
      await AsyncStorage.setItem(STORAGE_KEYS.EXPORT_HISTORY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving export history:', error);
    }
  }

  /**
   * Get export history
   * @returns {Promise<Array>}
   */
  async getExportHistory() {
    try {
      const history = await AsyncStorage.getItem(STORAGE_KEYS.EXPORT_HISTORY);
      return history ? JSON.parse(history) : [];
    } catch (error) {
      console.error('Error getting export history:', error);
      return [];
    }
  }

  /**
   * Clear all data (untuk debugging/reset)
   * @returns {Promise<void>}
   */
  async clearAllData() {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Error clearing all data:', error);
      throw error;
    }
  }

  /**
   * Get storage info untuk debugging
   * @returns {Promise<object>}
   */
  async getStorageInfo() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const data = {};
      
      for (const key of keys) {
        const value = await AsyncStorage.getItem(key);
        data[key] = value;
      }
      
      return {
        keys,
        data,
        totalKeys: keys.length,
      };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return {};
    }
  }
}

export default new StorageService();
