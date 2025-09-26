// utils/preprocessTranscription.js

//kata benar, namun kurang smooth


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
    const isWordBoundary =
      /\s|[.,!?]/.test(nextToken.slice(0, 1)) || i === tokens.length - 1;

    if (isWordBoundary) {
      words.push({
        word: currentWord.trim(),
        start: wordStart,
        end: wordEnd,
        confidence: avg(confidences),
      });
      currentWord = "";
      confidences = [];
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
  
    // Post-process: merge punctuation with previous words (safe approach)
    const wordsWithPunctuation = [];
    for (let i = 0; i < words.length; i++) {
      const currentWord = words[i];
      const nextWord = words[i + 1];
      // If next word is pure punctuation, merge it with current word
      if (nextWord && /^[.,!?;:'")\]}\s]*$/.test(nextWord.word.trim()) && !/[a-zA-Z0-9]/.test(nextWord.word)) {
        wordsWithPunctuation.push({
          word: currentWord.word + nextWord.word.trim(),
          start: currentWord.start,
          end: nextWord.end, // Extend to include punctuation timing
          confidence: (currentWord.confidence + nextWord.confidence) / 2,
        });
        i++; // Skip the punctuation word
      } else {
        wordsWithPunctuation.push(currentWord);
      }
    }

    // Merge very short words with next word to prevent flicker (more selective)
    const minWordDuration = 120; // ms - increased threshold to be more selective
    const mergedWords = [];
    for (let i = 0; i < wordsWithPunctuation.length; i++) {
      const currentWord = wordsWithPunctuation[i];
      const wordDuration = currentWord.end - currentWord.start;
      // Only merge if word is very short AND is likely a connector/preposition
      const isVeryShort = wordDuration < minWordDuration;
      const isShortText = (currentWord.word?.length || 0) <= 3; // Single chars or very short words
      const shouldMerge = isVeryShort && isShortText && i < wordsWithPunctuation.length - 1;
      if (shouldMerge) {
        const nextWord = wordsWithPunctuation[i + 1];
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
