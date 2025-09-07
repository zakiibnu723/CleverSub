/**
 * Soniox ASR Service
 * Upload audio, create transcription, and get transcript
 */

import axios from "axios";

const SONIOX_API_KEY = "YOUR_API_KEY"; // pakai react-native-config untuk keamanan
const SONIOX_UPLOAD_URL = "https://api.soniox.com/v1/files";
const SONIOX_TRANSCRIPTIONS_URL = "https://api.soniox.com/v1/transcriptions";

class SonioxService {
  /**
   * Upload audio file ke Soniox
   * @param {string} fileUri - path file lokal (contoh: file:///...)
   * @returns {Promise<object>} { id, filename, size, created_at }
   */
  async uploadFile(fileUri) {
    try {
      const formData = new FormData();
      formData.append("file", {
        uri: fileUri,
        type: "audio/wav", // sesuaikan dengan format file kamu
        name: "audio.wav",
      });

      const response = await axios.post(SONIOX_UPLOAD_URL, formData, {
        headers: {
          Authorization: `Bearer ${SONIOX_API_KEY}`,
          "Content-Type": "multipart/form-data",
        },
      });

      return response.data;
    } catch (error) {
      console.error("Soniox Upload Error:", error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create transcription dari file_id
   * @param {string} fileId - ID dari file yang sudah diupload
   * @param {object} options - opsi tambahan
   * @returns {Promise<object>} Transcription object
   */
  async createTranscription(fileId, options = {}) {
    try {
      const payload = {
        model: "stt-async-preview", // wajib
        file_id: fileId,
        language_hints: ["id"], // default bahasa Indonesia
        enable_speaker_diarization: false,
        enable_language_identification: false,
        ...options,
      };

      const response = await axios.post(SONIOX_TRANSCRIPTIONS_URL, payload, {
        headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
      });

      return response.data; // { id, status, created_at, ... }
    } catch (error) {
      console.error("Soniox Transcription Error:", error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get status transcription
   * @param {string} transcriptionId
   * @returns {Promise<object>}
   */
  async getTranscriptionStatus(transcriptionId) {
    try {
      const response = await axios.get(
        `${SONIOX_TRANSCRIPTIONS_URL}/${transcriptionId}`,
        {
          headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Soniox Get Status Error:", error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get final transcript text + tokens
   * @param {string} transcriptionId
   * @returns {Promise<object>} { id, text, tokens }
   */
  async getTranscript(transcriptionId) {
    try {
      const response = await axios.get(
        `${SONIOX_TRANSCRIPTIONS_URL}/${transcriptionId}/transcript`,
        {
          headers: { Authorization: `Bearer ${SONIOX_API_KEY}` },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Soniox Get Transcript Error:", error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Full flow: upload → create transcription → poll → get transcript
   * @param {string} fileUri
   * @param {object} options
   * @returns {Promise<object>} hasil transcript { text, tokens }
   */
  async transcribeFile(fileUri, options = {}) {
    try {
      // 1. Upload file
      const fileData = await this.uploadFile(fileUri);

      // 2. Create transcription
      const transcription = await this.createTranscription(fileData.id, options);

      // 3. Polling sampai selesai
      let status = transcription;
      while (status.status !== "completed" && status.status !== "error") {
        await new Promise((res) => setTimeout(res, 3000)); // tunggu 3 detik
        status = await this.getTranscriptionStatus(transcription.id);
        console.log("Polling status:", status.status);
      }

      if (status.status === "error") {
        throw new Error(status.error_message || "Transcription failed");
      }

      // 4. Ambil hasil transcript
      const transcript = await this.getTranscript(transcription.id);
      return transcript;
    } catch (error) {
      console.error("Soniox Full Transcription Flow Error:", error.message);
      throw error;
    }
  }
}

export default new SonioxService();
