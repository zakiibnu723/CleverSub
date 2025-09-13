/**
 * Smart Subtitle Processor V2
 * Simple and accurate subtitle generation dari response Soniox
 * 
 * Struktur Soniox Response:
 * {
 *   "text": "Hello world",           // ← Text lengkap (GUNAKAN INI)
 *   "tokens": [                    // ← Fragmen token untuk timing
 *     {"text": "Hel", "start_ms": 10, "end_ms": 90},
 *     {"text": "lo", "start_ms": 110, "end_ms": 160},
 *     {"text": " wor", "start_ms": 200, "end_ms": 350},
 *     {"text": "ld", "start_ms": 360, "end_ms": 450}
 *   ]
 * }
 */

export class SmartSubtitleProcessor {
  constructor(config = {}) {
    // Platform presets
    this.presets = {
      instagram: { cps: 18, cpl: 32, maxDuration: 3.0, minDuration: 1.0 },
      tiktok: { cps: 20, cpl: 35, maxDuration: 2.5, minDuration: 0.8 },
      youtube: { cps: 16, cpl: 42, maxDuration: 4.0, minDuration: 1.2 },
      twitter: { cps: 22, cpl: 30, maxDuration: 2.0, minDuration: 0.7 },
      custom: config
    };
    
    this.currentPreset = config.preset || 'instagram';
    this.settings = { ...this.presets[this.currentPreset], ...config };
    
    // Pattern untuk smart segmentation
    this.sentenceEndings = /[.!?।｡。]+/;
    this.phraseBreaks = /[,;:]/;
  }

  /**
   * Main processing function
   */
  processTranscription(sonioxResponse) {
    console.log('🧠 Smart Subtitle Processing...');
    
    if (!sonioxResponse) {
      console.warn('No Soniox response');
      return [];
    }

    // Log struktur response
    console.log('📦 Response structure:', {
      hasText: !!sonioxResponse.text,
      hasTokens: !!sonioxResponse.tokens,
      hasSegments: !!sonioxResponse.segments,
      textLength: sonioxResponse.text?.length,
      tokenCount: sonioxResponse.tokens?.length
    });

    // Method 1: Segments (paling ideal)
    if (sonioxResponse.segments?.length > 0) {
      return this.processSegments(sonioxResponse.segments);
    }

    // Method 2: Text + Tokens (most common)
    if (sonioxResponse.text && sonioxResponse.tokens?.length > 0) {
      return this.processTextWithTokens(sonioxResponse.text, sonioxResponse.tokens);
    }

    // Method 3: Tokens only (fallback)
    if (sonioxResponse.tokens?.length > 0) {
      return this.processTokensOnly(sonioxResponse.tokens);
    }

    console.warn('⚠️ No valid data in Soniox response');
    return [];
  }

  /**
   * Process segments (already in sentence form)
   */
  processSegments(segments) {
    console.log('✅ Using segments');
    return segments.map((segment, index) => ({
      id: index + 1,
      text: segment.text.trim(),
      start: (segment.start_ms || segment.start) / 1000,
      end: (segment.end_ms || segment.end) / 1000,
      confidence: segment.confidence || 0.9,
      metadata: { source: 'segments' }
    }));
  }

  /**
   * Process text with tokens (main method)
   */
  processTextWithTokens(fullText, tokens) {
    console.log('🔧 Processing text with tokens');
    console.log('📝 Full text:', `"${fullText}"`);
    console.log('🔢 Token count:', tokens.length);

    // Split text menjadi kata-kata
    const words = fullText.trim().split(/\s+/).filter(word => word.length > 0);
    console.log('📖 Words:', words);

    if (words.length === 0) {
      return [];
    }

    // Map kata ke timing dari tokens
    const wordsWithTiming = this.mapWordsToTokens(words, tokens);
    
    // Buat subtitle dari kata-kata
    const subtitles = this.createSubtitlesFromWords(wordsWithTiming);
    
    console.log('✅ Generated subtitles:', subtitles.length);
    return subtitles;
  }

  /**
   * Map kata-kata ke timing tokens
   */
  mapWordsToTokens(words, tokens) {
    console.log('🗺️ Mapping words to tokens...');
    
    const wordsWithTiming = [];
    let tokenIndex = 0;
    let tokenCharPosition = 0; // Posisi karakter saat ini di tokens
    
    for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
      const word = words[wordIndex];
      let wordStartMs = null;
      let wordEndMs = null;
      
      // Cari posisi word ini di tokens
      const wordStartPos = tokenCharPosition;
      const wordEndPos = tokenCharPosition + word.length;
      
      // Iterasi tokens untuk find timing word ini
      let currentPos = 0;
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const tokenText = token.text;
        const tokenStart = currentPos;
        const tokenEnd = currentPos + tokenText.length;
        
        // Check overlap antara word dan token
        if (this.hasOverlap(wordStartPos, wordEndPos, tokenStart, tokenEnd)) {
          if (wordStartMs === null) {
            wordStartMs = token.start_ms;
          }
          wordEndMs = token.end_ms; // Update terus sampai token terakhir
        }
        
        currentPos = tokenEnd;
      }
      
      // Fallback jika tidak ketemu timing
      if (wordStartMs === null && tokenIndex < tokens.length) {
        wordStartMs = tokens[tokenIndex].start_ms;
        wordEndMs = tokens[tokenIndex].end_ms;
        tokenIndex++;
      }
      
      wordsWithTiming.push({
        text: word,
        start_ms: wordStartMs || 0,
        end_ms: wordEndMs || 1000,
        index: wordIndex
      });
      
      // Update posisi untuk word berikutnya (+ spasi)
      tokenCharPosition += word.length;
      if (wordIndex < words.length - 1) {
        tokenCharPosition += 1; // Spasi
      }
    }
    
    console.log('📊 Words with timing:', wordsWithTiming.length);
    return wordsWithTiming;
  }

  /**
   * Check if two ranges overlap
   */
  hasOverlap(start1, end1, start2, end2) {
    return Math.max(start1, start2) < Math.min(end1, end2);
  }

  /**
   * Buat subtitle dari kata-kata dengan timing
   */
  createSubtitlesFromWords(wordsWithTiming) {
    const subtitles = [];
    let currentSubtitle = {
      words: [],
      text: '',
      start_ms: 0,
      end_ms: 0
    };
    
    for (let i = 0; i < wordsWithTiming.length; i++) {
      const word = wordsWithTiming[i];
      const isLastWord = i === wordsWithTiming.length - 1;
      
      // Start subtitle baru jika perlu
      if (currentSubtitle.words.length === 0) {
        currentSubtitle.start_ms = word.start_ms;
      }
      
      // Tambah word ke subtitle saat ini
      currentSubtitle.words.push(word);
      currentSubtitle.text += (currentSubtitle.text ? ' ' : '') + word.text;
      currentSubtitle.end_ms = word.end_ms;
      
      // Check apakah harus break subtitle
      const shouldBreak = this.shouldBreakSubtitle(currentSubtitle, isLastWord);
      
      if (shouldBreak) {
        // Finalize subtitle
        const duration = (currentSubtitle.end_ms - currentSubtitle.start_ms) / 1000;
        
        subtitles.push({
          id: subtitles.length + 1,
          text: currentSubtitle.text.trim(),
          start: currentSubtitle.start_ms / 1000,
          end: currentSubtitle.end_ms / 1000,
          confidence: 0.9,
          metadata: {
            source: 'text_tokens',
            wordCount: currentSubtitle.words.length,
            duration: duration,
            cps: currentSubtitle.text.length / Math.max(duration, 0.1)
          }
        });
        
        // Reset untuk subtitle berikutnya
        currentSubtitle = { words: [], text: '', start_ms: 0, end_ms: 0 };
      }
    }
    
    return subtitles;
  }

  /**
   * Decide when to break subtitle (SMART SEGMENTATION)
   */
  shouldBreakSubtitle(currentSubtitle, isLastWord) {
    if (isLastWord) return true;
    
    const text = currentSubtitle.text;
    const duration = (currentSubtitle.end_ms - currentSubtitle.start_ms) / 1000;
    const charCount = text.length;
    const wordCount = currentSubtitle.words.length;
    const cps = charCount / Math.max(duration, 0.1);
    
    // HARD LIMITS (harus break)
    if (duration >= this.settings.maxDuration) return true;
    if (charCount >= this.settings.cpl) return true;
    if (cps >= this.settings.cps * 1.3) return true; // 30% over limit
    
    // SMART BREAKS (prioritas berdasarkan natural language)
    
    // Priority 1: Akhir kalimat (tertinggi)
    if (this.sentenceEndings.test(text)) {
      return duration >= this.settings.minDuration * 0.8; // Allow shorter for sentences
    }
    
    // Priority 2: Akhir frasa (koma, titik koma)
    if (this.phraseBreaks.test(text)) {
      return duration >= this.settings.minDuration && wordCount >= 3;
    }
    
    // Priority 3: CPS limit dengan word count minimum
    if (cps >= this.settings.cps && wordCount >= 4) {
      return duration >= this.settings.minDuration;
    }
    
    // Priority 4: Word count limit
    if (wordCount >= 5 && duration >= this.settings.minDuration) {
      return true;
    }
    
    return false; // Don't break
  }

  /**
   * Process tokens only (fallback)
   */
  processTokensOnly(tokens) {
    console.log('⚠️ Using tokens only (fallback)');
    
    // Reconstruct text from tokens
    let text = '';
    tokens.forEach((token, index) => {
      text += token.text;
      // Add space if next token starts with letter
      if (index < tokens.length - 1) {
        const nextToken = tokens[index + 1];
        if (nextToken.text.match(/^[a-zA-Z]/) && !token.text.endsWith(' ')) {
          text += ' ';
        }
      }
    });
    
    console.log('🔧 Reconstructed text:', `"${text}"`);
    return this.processTextWithTokens(text, tokens);
  }

  /**
   * Update settings
   */
  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    console.log('⚙️ Settings updated:', this.settings);
  }

  /**
   * Set preset
   */
  setPreset(presetName) {
    if (this.presets[presetName]) {
      this.currentPreset = presetName;
      this.settings = { ...this.presets[presetName] };
      console.log(`🎯 Preset changed to: ${presetName}`);
    }
  }
}

export default SmartSubtitleProcessor;
