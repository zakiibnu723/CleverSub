/**
 * VideoThumbnail Utility
 * Generate thumbnail from video using FFmpeg
 */

import { FFmpegKit, ReturnCode } from 'kroog-ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

export class VideoThumbnailGenerator {
  /**
   * Generate thumbnail from video at specific time
   * @param {string} videoPath - Path to video file
   * @param {number} timeInSeconds - Time position to capture (default: 1 second)
   * @returns {Promise<string|null>} - Path to generated thumbnail or null if failed
   */
  static async generateThumbnail(videoPath, timeInSeconds = 1) {
    try {
      if (!videoPath) {
        console.warn('🎬 Thumbnail: No videoPath provided');
        return null;
      }

      // Prepare input path
      const original = String(videoPath);
      const isContent = original.startsWith('content://');
      let inputPath = original;
      if (!isContent && inputPath.startsWith('file://')) {
        inputPath = inputPath.replace('file://', '');
      }

      // For file paths, verify existence. For content URIs on Android, skip existence check
      if (!isContent) {
        const inputExists = await RNFS.exists(inputPath);
        if (!inputExists) {
          console.error('🎬 Thumbnail: Input video not found at path:', inputPath);
          return null;
        }
      }

      // Create thumbnails directory under Caches to avoid permission issues
      const baseDir = Platform.OS === 'ios' ? RNFS.CachesDirectoryPath : RNFS.CachesDirectoryPath;
      const thumbnailDir = `${baseDir}/thumbnails`;
      await RNFS.mkdir(thumbnailDir);
      
      // Generate unique filename
      const timestamp = Date.now();
      const thumbnailPath = `${thumbnailDir}/thumb_${timestamp}.jpg`;
      
      // FFmpeg command to extract frame at specific time
  // Use -y to overwrite, seek before input for speed
  const ss = Math.max(0, Math.floor(timeInSeconds));
  // If content URI, keep it as-is; FFmpegKit on Android can resolve content URIs
  const inputArg = isContent ? original : inputPath;
  const command = `-y -ss ${ss} -i "${inputArg}" -frames:v 1 -q:v 2 "${thumbnailPath}"`;
      
      console.log('🎬 Generating thumbnail:', { videoPath, timeInSeconds, thumbnailPath });
      
      const session = await FFmpegKit.execute(command);
      const returnCode = await session.getReturnCode();
      
      if (ReturnCode.isSuccess(returnCode)) {
        // Verify file exists
        const exists = await RNFS.exists(thumbnailPath);
        if (exists) {
          const fileUri = thumbnailPath.startsWith('file://') ? thumbnailPath : `file://${thumbnailPath}`;
          console.log('✅ Thumbnail generated successfully:', fileUri);
          return fileUri;
        } else {
          console.error('❌ Thumbnail file not found after generation');
          return null;
        }
      } else {
        const logs = await session.getLogs();
        const rc = returnCode ? returnCode.getValue() : null;
        console.error('❌ FFmpeg thumbnail generation failed:', {
          returnCode: rc,
          logs: logs ? logs.map(log => log.getMessage()).join('\n') : 'No logs'
        });
        return null;
      }
    } catch (error) {
      console.error('❌ Error generating thumbnail:', error);
      return null;
    }
  }
  
  /**
   * Delete thumbnail file
   * @param {string} thumbnailPath - Path to thumbnail file
   */
  static async deleteThumbnail(thumbnailPath) {
    try {
      if (!thumbnailPath) return;
      let path = String(thumbnailPath);
      if (path.startsWith('file://')) path = path.replace('file://', '');
      if (await RNFS.exists(path)) {
        await RNFS.unlink(path);
        console.log('🗑️ Thumbnail deleted:', thumbnailPath);
      }
    } catch (error) {
      console.error('❌ Error deleting thumbnail:', error);
    }
  }
  
  /**
   * Clean up old thumbnails (older than 30 days)
   */
  static async cleanupOldThumbnails() {
    try {
      const thumbnailDir = `${RNFS.DocumentDirectoryPath}/thumbnails`;
      const exists = await RNFS.exists(thumbnailDir);
      
      if (!exists) return;
      
      const files = await RNFS.readDir(thumbnailDir);
      const now = Date.now();
      const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000); // 30 days in milliseconds
      
      for (const file of files) {
        if (file.isFile() && file.name.startsWith('thumb_') && file.name.endsWith('.jpg')) {
          const stat = await RNFS.stat(file.path);
          if (new Date(stat.mtime).getTime() < thirtyDaysAgo) {
            await RNFS.unlink(file.path);
            console.log('🧹 Cleaned up old thumbnail:', file.name);
          }
        }
      }
    } catch (error) {
      console.error('❌ Error cleaning up thumbnails:', error);
    }
  }
}

export default VideoThumbnailGenerator;
