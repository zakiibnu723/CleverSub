/**
 * Project Utilities
 * Helper functions for project management
 */

/**
 * Generate a default project title: "untitled-YYYYMMDD-HHmmss"
 * No file extension included.
 */
export const generateProjectTitle = () => {
  const now = new Date();
  const y = now.getFullYear().toString();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  const hh = now.getHours().toString().padStart(2, '0');
  const mm = now.getMinutes().toString().padStart(2, '0');
  const ss = now.getSeconds().toString().padStart(2, '0');
  return `untitled-${y}${m}${d}-${hh}${mm}${ss}`;
};

/**
 * Generate project thumbnail from video URI
 * @param {string} videoUri - Video file URI
 * @returns {Promise<string>} - Thumbnail URI
 */
export const generateThumbnail = async (videoUri) => {
  try {
    // For now, return null - can be implemented with react-native-video-processing
    // or react-native-ffmpeg in the future
    return null;
  } catch (error) {
    console.log('Error generating thumbnail:', error);
    return null;
  }
};

/**
 * Calculate video duration from metadata
 * @param {object} videoInfo - Video information object
 * @returns {number} - Duration in seconds
 */
export const getVideoDuration = (videoInfo) => {
  return videoInfo?.duration || 0;
};

/**
 * Create project object from video selection
 * @param {string} videoUri - Video file URI
 * @param {object} videoInfo - Video metadata
 * @returns {object} - Project object
 */
export const createProject = (videoUri, videoInfo = {}) => {
  const now = new Date().toISOString();
  
  return {
    id: Date.now().toString(),
    title: generateProjectTitle(),
    videoUri,
    duration: getVideoDuration(videoInfo),
    thumbnail: null, // Will be generated later
    subtitles: [],
    subtitleCount: 0,
    createdAt: now,
    updatedAt: now,
  lastEdited: null, // will be set when user makes changes (title/subtitles)
    status: 'created', // created, processing, completed, error
  };
};
