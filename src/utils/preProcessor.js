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
  
  const isPunctOnly = (s) => /^[.,!?;:…'"“”‘’)\]\}\)\]\}]+$/.test(s);
  const isWhitespaceFirstChar = (s) => /\s/.test((s || '').slice(0, 1));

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

    // Lookahead to decide boundary and handle trailing punctuation tokens
    const nextTokenText = tokens[i + 1]?.text || "";
    const atLast = i === tokens.length - 1;
    const nextStartsWithSpace = isWhitespaceFirstChar(nextTokenText);
    const nextStartsWithPunct = !!nextTokenText && isPunctOnly(nextTokenText);

    if (atLast || nextStartsWithSpace || nextStartsWithPunct) {
      // If the NEXT token(s) are punctuation-only, consume them into this word
      if (!atLast && nextStartsWithPunct) {
        let j = i + 1;
        while (j < tokens.length) {
          const nt = tokens[j].text;
          if (!nt) break;
          // Stop if token has any non-whitespace non-punctuation characters
          const isWhitespaceOnly = nt.trim().length === 0;
          const isOnlyPunct = isPunctOnly(nt);
          if (!(isWhitespaceOnly || isOnlyPunct)) break;
          // Append punctuation, skip pure whitespace
          if (isOnlyPunct) {
            currentWord += nt;
            wordEnd = tokens[j].end_ms;
            confidences.push(tokens[j].confidence);
          }
          j++;
        }
        // Skip consumed punctuation tokens
        i = j - 1;
      }
      // Push finalized word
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

  // Do NOT merge words here; let lineBreaker.normalizeWordTimings handle durations gaplessly
  const mergedWords = words.slice();

  // Hilangkan gap antar kata (kecuali jeda panjang) dan perbaiki overlap
  const pauseThreshold = 300; // ms, samakan dengan lineBreaker.js
  for (let i = 0; i < mergedWords.length - 1; i++) {
    const gap = mergedWords[i + 1].start - mergedWords[i].end;
    if (gap > 0 && gap < pauseThreshold) {
      // Rapatkan: end kata[i] = start kata[i+1]
      mergedWords[i].end = mergedWords[i + 1].start;
    } else if (gap < 0) {
      // Fix overlap: kata berakhir setelah kata berikutnya dimulai
      mergedWords[i].end = mergedWords[i + 1].start;
    }
    // Pastikan durasi minimal positif
    if (mergedWords[i].end <= mergedWords[i].start) {
      mergedWords[i].end = mergedWords[i].start + 50; // minimal 50ms
    }
  }

  // Fix last word duration if needed
  const lastWord = mergedWords[mergedWords.length - 1];
  if (lastWord && lastWord.end <= lastWord.start) {
    lastWord.end = lastWord.start + 50;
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
