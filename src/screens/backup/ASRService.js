/**
 * SubMagic ASR Service
 * Service untuk Automatic Speech Recognition menggunakan Soniox API
 */

import axios from 'axios';
import { FFmpegKit } from 'kroog-ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';

// Konfigurasi Soniox API
const SONIOX_API_KEY = 'e76d26b406cbae1c97624960d0a8ecf529bf9d7dc65aa2bdef5937b46f0a1bd7';
const SONIOX_BASE_URL = 'https://api.soniox.com/v1';

class ASRService {
  /**
   * Upload audio file ke Soniox
   * @param {string} audioUri - URI file audio
   * @param {function} onProgress - Callback untuk progress upload
   * @returns {Promise<string>} - File ID dari Soniox
   */
  async uploadFile(audioUri, onProgress) {
    try {
      const filePath = audioUri.replace('file://', '');
      await RNFS.stat(filePath);

      const formData = new FormData();
      formData.append('file', {
        uri: audioUri,
        type: 'audio/wav',
        name: 'audio.wav',
      });

      const response = await axios.post(`${SONIOX_BASE_URL}/files`, formData, {
        headers: {
          Authorization: `Bearer ${SONIOX_API_KEY}`,
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (event) => {
          if (event.total && onProgress) {
            const percent = Math.round((event.loaded * 100) / event.total);
            onProgress(20 + Math.round(percent * 0.3)); // Progress 20-50%
          }
        },
      });

      return response.data.id;
    } catch (error) {
      console.error('Upload error:', error.response?.data || error.message);
      throw new Error('Gagal upload file ke Soniox: ' + error.message);
    }
  }

  /**
   * Membuat request transcription ke Soniox
   * @param {string} fileId - ID file yang sudah diupload
   * @param {object} options - Opsi transcription
   * @returns {Promise<string>} - Transcription ID
   */
  async createTranscription(fileId, options = {}) {
    try {
      const body = {
        model: 'stt-async-preview',
        file_id: fileId,
        enable_speaker_diarization: options.enableSpeakerDiarization || false,
        enable_language_identification: options.enableLanguageIdentification || true,
        language_hints: options.languageHints || ['id'],
        context: options.context || '',
      };

      const response = await axios.post(`${SONIOX_BASE_URL}/transcriptions`, body, {
        headers: {
          Authorization: `Bearer ${SONIOX_API_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      return response.data.id;
    } catch (error) {
      console.error('Create transcription error:', error.response?.data || error.message);
      throw new Error('Gagal membuat transcription: ' + error.message);
    }
  }

  /**
   * Mengecek status transcription
   * @param {string} transcriptionId - ID transcription
   * @returns {Promise<object>} - Status transcription
   */
  async getTranscriptionStatus(transcriptionId) {
    try {
      const response = await axios.get(`${SONIOX_BASE_URL}/transcriptions/${transcriptionId}`, {
        headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
      });
      return response.data;
    } catch (error) {
      console.error('Status error:', error.response?.data || error.message);
      throw new Error('Gagal ambil status transcription: ' + error.message);
    }
  }

  /**
   * Mengambil hasil transcript dari Soniox
   * @param {string} transcriptionId - ID transcription
   * @returns {Promise<object>} - Raw response dari Soniox
   */
  async getTranscript(transcriptionId) {
    try {
      const response = await axios.get(
        `${SONIOX_BASE_URL}/transcriptions/${transcriptionId}/transcript`,
        { headers: { Authorization: `Bearer ${SONIOX_API_KEY}` } }
      );

      console.log('Raw Soniox response:', JSON.stringify(response.data, null, 2));
      return response.data;
    } catch (error) {
      console.error('Get transcript error:', error.response?.data || error.message);
      throw new Error('Gagal mengambil hasil transcription: ' + error.message);
    }
  }

  /**
   * Pipeline lengkap: extract audio → upload → transcribe → get result
   * @param {string} videoUri - URI video
   * @param {object} options - Opsi transcription
   * @param {function} onProgress - Callback progress
   * @returns {Promise<object>} - Hasil transcription
   */
  async transcribeFromVideo(videoUri, options = {}, onProgress) {
    try {
      if (onProgress) onProgress(5);

      // Step 1: Extract audio dari video
      const audioUri = await this.extractAudioFromVideo(videoUri);
      if (onProgress) onProgress(20);

      // Step 2: Upload file ke Soniox
      const fileId = await this.uploadFile(audioUri, onProgress);
      if (onProgress) onProgress(50);

      // Step 3: Buat transcription request
      const transcriptionId = await this.createTranscription(fileId, options);

      // Step 4: Polling status sampai selesai
      let progressValue = 50;
      return new Promise((resolve, reject) => {
        const interval = setInterval(async () => {
          try {
            const status = await this.getTranscriptionStatus(transcriptionId);

            if (status.status === 'processing') {
              // Update progress secara bertahap
              if (progressValue < 90) {
                progressValue += 2;
                if (onProgress) onProgress(progressValue);
              }
            }

            if (status.status === 'completed') {
              clearInterval(interval);
              if (onProgress) onProgress(100);

              const transcript = await this.getTranscript(transcriptionId);
              resolve(transcript);
            }

            if (status.status === 'error') {
              clearInterval(interval);
              reject(new Error(status.error_message || 'Transcription gagal'));
            }
          } catch (err) {
            clearInterval(interval);
            reject(err);
          }
        }, 2000); // Check setiap 2 detik
      });
    } catch (error) {
      console.error('Pipeline error:', error.message);
      throw error;
    }
  }

  /**
   * Ekstrak audio dari video menggunakan FFmpeg
   * @param {string} videoUri - URI video
   * @returns {Promise<string>} - URI file audio hasil ekstraksi
   */
  async extractAudioFromVideo(videoUri) {
    try {
      let inputPath = videoUri.replace('file://', '');
      
      // Handle content URI (Android)
      if (inputPath.startsWith('content://')) {
        const destPath = `${RNFS.CachesDirectoryPath}/input_${Date.now()}.mp4`;
        await RNFS.copyFile(videoUri, destPath);
        inputPath = destPath;
      }

      const outputPath = `${RNFS.CachesDirectoryPath}/audio_${Date.now()}.wav`;
      
      // FFmpeg command untuk ekstrak audio (16kHz mono WAV)
      const command = `-i "${inputPath}" -vn -acodec pcm_s16le -ar 16000 -ac 1 -y "${outputPath}"`;

      const session = await FFmpegKit.execute(command);
      const returnCode = await session.getReturnCode();

      const outputExists = await RNFS.exists(outputPath);
      if (outputExists) {
        return `file://${outputPath}`;
      }
      
      throw new Error(`FFmpeg gagal extract audio (code: ${returnCode})`);
    } catch (error) {
      console.error('Audio extraction error:', error);
      throw new Error('Gagal extract audio: ' + error.message);
    }
  }
}

export default new ASRService();