/**
 * MediaService
 * Tanggung jawab: memastikan URI video selalu persisten dan tidak hilang setelah restart.
 * Strategi: setiap kali user memilih video (content://), langsung disalin ke folder privat app
 * (DocumentDirectoryPath/media) lalu semua project yang refer ke URI sumber akan di-relink
 * ke salinan lokal tersebut. Ini meniru perilaku NLE profesional (media managed in-project).
 */

import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StorageService from './StorageService';

const MEDIA_DIR = `${RNFS.DocumentDirectoryPath}/media`;

function ensureFilePrefix(p) {
  if (!p) return p;
  return p.startsWith('file://') ? p : (p.startsWith('/') ? `file://${p}` : p);
}

function stripFilePrefix(p) {
  if (!p) return p;
  return p.replace(/^file:\/\//, '');
}

// Simple stable hash (djb2) to deduplicate by source URI
function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

function safeName(name = 'video') {
  return String(name).replace(/[^a-z0-9._-]/gi, '_');
}

function extFromName(name) {
  const match = /\.([A-Za-z0-9]+)$/.exec(name || '');
  return match ? match[1].toLowerCase() : 'mp4';
}

async function ensureMediaDir() {
  try {
    const exists = await RNFS.exists(MEDIA_DIR);
    if (!exists) {
      await RNFS.mkdir(MEDIA_DIR);
    }
  } catch (e) {
    // no-op
  }
}

/**
 * Import/copy a source video URI (supports content://) into app storage.
 * Returns a persistent file:// URI.
 */
export async function importVideoToAppStorage(sourceUri, fileName) {
  if (!sourceUri) throw new Error('sourceUri required');
  await ensureMediaDir();

  const baseName = safeName(fileName) || 'video.mp4';
  const ext = extFromName(baseName);
  const key = hashString(String(sourceUri));
  const targetName = `${key}_${baseName.endsWith(`.${ext}`) ? baseName : `${baseName}.${ext}`}`;
  const targetPath = `${MEDIA_DIR}/${targetName}`;

  try {
    // If already exists, reuse (dedup)
    if (await RNFS.exists(targetPath)) {
      return ensureFilePrefix(targetPath);
    }
    await RNFS.copyFile(sourceUri, targetPath);
    return ensureFilePrefix(targetPath);
  } catch (e) {
    // Fallback: if copy failed but source is already a file path, just normalize
    if (sourceUri.startsWith('file://') || sourceUri.startsWith('/') || /^[A-Za-z]:\\/.test(sourceUri)) {
      return ensureFilePrefix(sourceUri);
    }
    throw e;
  }
}

/**
 * Relink all saved projects that reference the given sourceUri to the new persistentUri.
 */
export async function relinkProjectsBySourceUri(sourceUri, persistentUri) {
  if (!sourceUri || !persistentUri) return 0;
  try {
    const projects = await StorageService.getProjects();
    const ids = Object.keys(projects || {});
    let changed = 0;
    for (const id of ids) {
      const p = projects[id];
      if (!p) continue;
      if (p.videoUri === sourceUri) {
        projects[id] = { ...p, videoUri: persistentUri, updatedAt: new Date().toISOString() };
        changed++;
      }
    }
    if (changed > 0) {
      // Persist bulk
  await AsyncStorage.setItem('projects', JSON.stringify(projects));
      // Update recent list entries as well
      const recent = await StorageService.getRecentProjects(10);
      const updatedRecent = recent.map(item => item.videoUri === sourceUri ? { ...item, videoUri: persistentUri, updatedAt: new Date().toISOString() } : item);
  await AsyncStorage.setItem('recent_projects', JSON.stringify(updatedRecent));
    }
    return changed;
  } catch (e) {
    console.warn('Relink projects failed', e?.message || e);
    return 0;
  }
}

/**
 * Check whether a project's video file exists. Returns { exists, path }
 */
export async function checkVideoExists(videoUri) {
  if (!videoUri) return { exists: false, path: null };
  const path = stripFilePrefix(videoUri);
  try {
    const ok = await RNFS.exists(path);
    return { exists: ok, path };
  } catch (e) {
    return { exists: false, path };
  }
}

export default {
  importVideoToAppStorage,
  relinkProjectsBySourceUri,
  checkVideoExists,
};
