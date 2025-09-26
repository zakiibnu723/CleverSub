// utils/preprocessTranscription.js

/**
 * Gabungkan token Soniox jadi kata lengkap + timing
 * @param {Object} response - Soniox API response
 * @returns {Array} - Array of { word, start, end, confidence }
 */
export function preprocessTranscription(response) {
  if (!response || !response.tokens) return [];

  const tokens = response.tokens;
  const words = [];
  let currentWord = "";
  let wordStart = null;
  let wordEnd = null;
  let confidences = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const text = t.text;

    // abaikan whitespace token kalau ada
    if (!text.trim()) continue;

    if (currentWord === "") {
      wordStart = t.start_ms;
    }

    currentWord += text;
    wordEnd = t.end_ms;
    confidences.push(t.confidence);

    const nextToken = tokens[i + 1]?.text || "";
    // Check if next token is whitespace or start of new word (not punctuation)
    const isWordBoundary =
      /\s/.test(nextToken.slice(0, 1)) || i === tokens.length - 1 || 
      (nextToken && !(/[.,!?;:'")\]}]/.test(nextToken.slice(0, 1))));

    if (isWordBoundary) {
      // Attach any following punctuation to this word
      let punctuationTokens = "";
      let j = i + 1;
      while (j < tokens.length && /^[.,!?;:'")\]}\s]*$/.test(tokens[j].text)) {
        if (!/^\s+$/.test(tokens[j].text)) { // Skip pure whitespace
          punctuationTokens += tokens[j].text;
          wordEnd = tokens[j].end_ms; // Extend word end to include punctuation
        }
        j++;
      }
      words.push({
        word: (currentWord.trim() + punctuationTokens),
        start: wordStart,
        end: wordEnd,
        confidence: avg(confidences),
      });
      currentWord = "";
      confidences = [];
      
      // Skip the punctuation tokens we've already processed
      i = j - 1;
    }
  }

  // Hilangkan gap antar kata (kecuali jeda panjang) dan perbaiki overlap
  const pauseThreshold = 300; // ms, samakan dengan lineBreaker.js
  for (let i = 0; i < words.length - 1; i++) {
    const gap = words[i + 1].start - words[i].end;
    if (gap > 0 && gap < pauseThreshold) {
      // Rapatkan: end kata[i] = start kata[i+1]
      words[i].end = words[i + 1].start;
    } else if (gap < 0) {
      // Fix overlap: kata berakhir setelah kata berikutnya dimulai
      words[i].end = words[i + 1].start;
    }
    // Jika gap >= pauseThreshold, biarkan (jeda alami)
    
    // Pastikan durasi minimal positif
    if (words[i].end <= words[i].start) {
      words[i].end = words[i].start + 50; // minimal 50ms
    }
  }
  
  // Fix last word duration if needed
  const lastWord = words[words.length - 1];
  if (lastWord && lastWord.end <= lastWord.start) {
    lastWord.end = lastWord.start + 50;
  }
  
  // Merge very short words with next word to prevent flicker
  const minWordDuration = 150; // ms - words shorter than this get merged
  const mergedWords = [];
  
  for (let i = 0; i < words.length; i++) {
    const currentWord = words[i];
    const wordDuration = currentWord.end - currentWord.start;
    
    // If word is too short and there's a next word, merge them
    if (wordDuration < minWordDuration && i < words.length - 1) {
      const nextWord = words[i + 1];
      mergedWords.push({
        word: currentWord.word + " " + nextWord.word,
        start: currentWord.start,
        end: nextWord.end,
        confidence: (currentWord.confidence + nextWord.confidence) / 2,
      });
      i++; // Skip the next word since we merged it
    } else {
      mergedWords.push(currentWord);
    }
  }
  
  // Final validation: remove or fix words with invalid timing
  const validatedWords = mergedWords.filter(w => {
    if (typeof w.start !== 'number' || typeof w.end !== 'number' || w.start < 0 || w.end < 0 || w.end <= w.start) {
      console.warn('[preprocessTranscription] Removing word with invalid timing:', w);
      return false;
    }
    return true;
  });
  
  return validatedWords;
}

function avg(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}
