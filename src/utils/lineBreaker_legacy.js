// Backup legacy smartLineBreak (sebelum refactor)
// Disimpan hanya untuk referensi / rollback.

import { exportToSRT } from './lineBreaker';

const LEGACY_DEFAULTS = {
  maxCPL: 78,
  maxCPS: 39,
  minDuration: 1000,
  pauseThreshold: 400,
  joinShortPrev: true,
  langConjunctions: [
    'dan','atau','tapi','karena','sebab','tetapi','walau','walaupun','jadi','supaya','agar','yang',
    'and','or','but','so','because','that','which','who'
  ],
  weakPunct: [',' ],
  strongPunct: ['.','!','?',';' ,':']
};

export function smartLineBreakLegacy(wordsInput = [], options = {}) {
  const opts = { ...LEGACY_DEFAULTS, ...options };
  if (!Array.isArray(wordsInput) || wordsInput.length === 0) return [];
  const words = wordsInput.slice().sort((a,b) => (a.start ?? 0) - (b.start ?? 0));
  const segments = [];
  let buffer = [];
  let segStart = null;
  let segEnd = null;

  function flush() {
    if (!buffer.length) return;
    const start = segStart ?? buffer[0].start;
    const end = segEnd ?? buffer[buffer.length-1].end;
    const rawText = buffer.map(w=>w.word).join(' ').replace(/\s+/g,' ').trim();
    if (!rawText) { buffer=[]; segStart=null; segEnd=null; return; }
    segments.push({ text: rawText, start, end });
    buffer=[]; segStart=null; segEnd=null;
  }

  let i=0;
  while (i < words.length) {
    buffer=[]; segStart=null; segEnd=null;
    buffer.push(words[i]);
    segStart = words[i].start ?? words[i].end ?? 0;
    segEnd = words[i].end ?? segStart; i++;
    for (; i<words.length; i++) {
      const prev = words[i-1];
      const curr = words[i];
      const gap = (curr.start ?? curr.end ?? 0) - (prev.end ?? prev.start ?? 0);
      if (gap >= opts.pauseThreshold) break;
      buffer.push(curr);
      segEnd = curr.end ?? segEnd;
    }
    flush();
  }
  flush();
  return segments;
}
