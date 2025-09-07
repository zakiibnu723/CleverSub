/**
 * SubMagic ASR Service
 * Service untuk Automatic Speech Recognition menggunakan Soniox API terbaru
 */

import axios from 'axios';
import { FFmpegKit } from 'kroog-ffmpeg-kit-react-native';
import RNFS from 'react-native-fs';

const SONIOX_API_KEY = 'e76d26b406cbae1c97624960d0a8ecf529bf9d7dc65aa2bdef5937b46f0a1bd7'; // ganti dengan API key asli
const SONIOX_BASE_URL = 'https://api.soniox.com/v1';

class ASRService {
  /**
   * Upload audio file ke Soniox
   * @param {string} audioUri - path file audio
   * @param {(progress:number)=>void} onProgress
   * @returns {Promise<string>} file_id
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
            onProgress(20 + Math.round(percent * 0.3)); // 20–50%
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
   * Buat request transcription di Soniox
   */
  async createTranscription(fileId, options = {}) {
    try {
      const body = {
        model: 'stt-async-preview', // default model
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
   * Ambil status transcription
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
   * Ambil hasil transcript
   */
  async getTranscript(transcriptionId) {
    try {
      const response = await axios.get(
        `${SONIOX_BASE_URL}/transcriptions/${transcriptionId}/transcript`,
        { headers: { Authorization: `Bearer ${SONIOX_API_KEY}` } }
      );

      return {
        text: response.data.text,
        segments: response.data.tokens.map((t) => ({
          text: t.text,
          start: t.start_ms,
          end: t.end_ms,
          confidence: t.confidence,
        })),
      };
    } catch (error) {
      console.error('Get transcript error:', error.response?.data || error.message);
      throw new Error('Gagal mengambil hasil transcription: ' + error.message);
    }
  }
  
/**
   * Full pipeline: extract → upload → transcribe → get result
   */
  async transcribeFromVideo(videoUri, options = {}, onProgress) {
    try {
      if (onProgress) onProgress(5);

      // Step 1: extract audio
      const audioUri = await this.extractAudioFromVideo(videoUri);
      if (onProgress) onProgress(20);

      // Step 2: upload file
      const fileId = await this.uploadFile(audioUri, onProgress);
      if (onProgress) onProgress(50);

      // Step 3: create transcription
      const transcriptionId = await this.createTranscription(fileId, options);

      // Step 4: polling sampai selesai
      let progressFake = 50;
      return new Promise((resolve, reject) => {
        const interval = setInterval(async () => {
          try {
            const status = await this.getTranscriptionStatus(transcriptionId);

            if (status.status === 'processing') {
              // naikin fake progress sampai 90%
              if (progressFake < 90) {
                progressFake += 2;
                if (onProgress) onProgress(progressFake);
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
        }, 2000);
      });
    } catch (error) {
      console.error('Pipeline error:', error.message);
      throw error;
    }
  }


  /**
   * Ekstrak audio dari video (WAV 16kHz mono)
   */
  async extractAudioFromVideo(videoUri) {
    try {
      let inputPath = videoUri.replace('file://', '');
      if (inputPath.startsWith('content://')) {
        const destPath = `${RNFS.CachesDirectoryPath}/input_${Date.now()}.mp4`;
        await RNFS.copyFile(videoUri, destPath);
        inputPath = destPath;
      }

      const outputPath = `${RNFS.CachesDirectoryPath}/audio_${Date.now()}.wav`;
      const command = `-i "${inputPath}" -vn -acodec pcm_s16le -ar 16000 -ac 1 -y "${outputPath}"`;

      const session = await FFmpegKit.execute(command);
      const returnCode = await session.getReturnCode();

      const outputExists = await RNFS.exists(outputPath);
      if (outputExists) return `file://${outputPath}`;
      throw new Error('FFmpeg gagal extract audio (code: ' + returnCode + ')');
    } catch (error) {
      console.error('Audio extraction error:', error);
      throw new Error('Gagal extract audio: ' + error.message);
    }
  }
}

export default new ASRService();