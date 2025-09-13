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

  tokens.forEach((t, i) => {
    const text = t.text;

    // abaikan whitespace token kalau ada
    if (!text.trim()) return;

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
  });

  return words;
}

function avg(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}
