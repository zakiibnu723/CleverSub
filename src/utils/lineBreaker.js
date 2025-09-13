// utils/lineBreaker.js
/**
 * smartLineBreak(words, options)
 *
 * words: output dari preprocessTranscription:
 *  [ { word: "Hello", start: 10, end: 160, confidence: 0.965 }, ... ]
 *
 * options:
 *  - maxCPL (chars per line) default 37
 *  - maxCPS (chars per second) default 17
 *  - minDuration (ms) default 1000
 *  - pauseThreshold (ms) default 250 -> treat as natural VAD pause (split candidate)
 *  - joinShortPrev (boolean) default true -> avoid very short segments by merging
 *  - langConjunctions (array) default includes common Indo/Eng conjunctions to prefer break after
 *
 * Returns:
 *  [ { text: "Line1\nLine2", start: 100, end: 2200 }, ... ]
 */

const DEFAULTS = {
  maxCPL: 17,                 // default menengah (akan adaptif tergantung mode)
  maxCPS: 8,                 // wajar untuk longform; mode short bisa override jadi rendah
  minDuration: 1000,
  pauseThreshold: 400,
  maxDuration: 5200,          // sedikit lebih longgar untuk longform
  targetDuration: 2600,       // panduan soft (balanced / loose)
  minWordsPerSegment: 2,
  disableShortNewline: false,  // true = segmen pendek jadikan single line
  shortSegmentWordThreshold: 6,
  shortSegmentCharThreshold: 32,
  segmentationMode: 'balanced', // 'strict' | 'balanced' | 'loose'
  // Punctuation sets
  strongPunctuation: ['.', '!', '?', ';', ':'],
  weakPunctuation: [','],
  langConjunctions: [
    // Indonesian
    'dan','atau','tapi','karena','sebab','tetapi','walau','walaupun','jadi','supaya','agar','yang',
    // English
    'and','or','but','so','because','that','which','who'
  ],
  // Union (diisi ulang setelah merge jika tidak diberikan manual)
  punctuation: [',', '.', '!', '?', ';', ':']
};

// smartLineBreak dihapus sesuai permintaan: gunakan smartLineBreakCompact sebagai satu-satunya API.

/**
 * smartLineBreakCompact(words, options)
 * Versi alternatif untuk menghasilkan segmen LEBIH PENDEK namun tetap natural.
 * Strategi:
 *  - Masih hormati jeda (pauseThreshold)
 *  - Tambah target durasi (targetDuration) dan batas keras (maxDuration)
 *  - Gunakan "safe break points" (strong punct, weak punct cukup panjang, conjunction)
 *  - Jika melewati targetDuration / softCharLimit / cps tinggi -> break di safe point terakhir
 *  - Jika tidak ada safe point & sudah melewati batas keras -> paksa break di posisi sekarang
 *  - Tetap merge segmen yang terlalu pendek (< minDuration) agar tidak flicker
 *
 * Opsi tambahan (selain DEFAULTS):
 *  - targetDuration (ms) default 2500
 *  - maxDuration (ms) default 4200 (hard limit)
 *  - softCharLimit default maxCPL * 1.6
 *  - hardCharLimit default maxCPL * 2.4
 */
export function smartLineBreakCompact(wordsInput = [], options = {}) {
  const opts = { ...DEFAULTS, ...options };
  // Pastikan union punctuation konsisten jika user override salah satu set
  if (!opts.punctuation || !Array.isArray(opts.punctuation)) {
    const uni = new Set([...(opts.strongPunctuation||[]), ...(opts.weakPunctuation||[])]);
    opts.punctuation = [...uni];
  }
  const mode = opts.segmentationMode; // caching
  if (!Array.isArray(wordsInput) || wordsInput.length === 0) return [];

  const words = wordsInput.slice().sort((a, b) => (a.start ?? 0) - (b.start ?? 0));

  const segments = [];
  let chunk = [];          // kumpulan kata sampai punctuation rules / jeda / force split
  let chunkStart = null;   // start time kata pertama chunk

  function duration(list) {
    if (!list.length) return 0;
    const s = list[0].start ?? list[0].end ?? 0;
    const e = list[list.length - 1].end ?? list[list.length - 1].start ?? s;
    return e - s;
  }

  function flushChunk(force = false) {
    if (!chunk.length) return;
    // Lakukan balancing dalam chunk (punctuation ada hanya di kata terakhir bila ada pada raw kata)
    const chunkSegs = splitChunkBalanced(chunk, opts);
    for (const segWords of chunkSegs) {
      const start = segWords[0].start ?? segWords[0].end ?? 0;
      const end = segWords[segWords.length - 1].end ?? segWords[segWords.length - 1].start ?? start;
      let text = segWords.map(w => w.word).join(" ").replace(/\s+/g, " ").trim();
      text = tidyText(text);
      // Single line preferred; jika terlalu panjang (fallback) bisa dipecah 2 line dengan ensureMaxTwoLines
      if (text.length > opts.maxCPL * 1.8) {
        text = ensureMaxTwoLines(text, opts.maxCPL);
      }
      text = tidyText(text);
      segments.push({ text, start, end });
    }
    chunk = [];
    chunkStart = null;
  }

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const wText = String(w.word || "");
    const cleanLower = wText.toLowerCase().replace(/[^\w\u00C0-\u024F]+/g, "");
  const startsConjunction = opts.langConjunctions.includes(cleanLower);
    const endsWithStrong = (opts.strongPunctuation||[]).some(p => wText.endsWith(p));
    const endsWithWeak = (opts.weakPunctuation||[]).some(p => wText.endsWith(p));
    const endsWithAnyPunct = endsWithStrong || endsWithWeak;

    if (chunk.length === 0) {
      chunk.push(w);
      chunkStart = w.start ?? w.end ?? 0;
      continue;
    }

    // cek gap
    const prev = chunk[chunk.length - 1];
    const gap = (w.start ?? w.end ?? 0) - (prev.end ?? prev.start ?? 0);
    const gapBreak = gap >= opts.pauseThreshold;

  // Tidak lagi memaksa break sebelum conjunction. Conjunction boleh muncul di tengah / awal chunk.

    // Tambahkan kata dulu (untuk evaluasi durasi + punctuation)
    chunk.push(w);

    // Force flush bila durasi chunk melebihi batas maksimal tanpa punctuation kuat
    if (!endsWithStrong && duration(chunk) >= opts.maxDuration) {
      // keluarkan semua kecuali kata terakhir (biar tidak kosong) lalu lanjutkan
      const last = chunk.pop();
      flushChunk(true);
      chunk.push(last);
      chunkStart = last.start ?? last.end ?? 0;
      continue;
    }

    // Kebijakan punctuation berdasarkan mode
    if (mode === 'strict') {
      // Semua punctuation wajib break
      if (endsWithAnyPunct) { flushChunk(); continue; }
    } else if (mode === 'balanced') {
      // Strong punctuation wajib break
      if (endsWithStrong) { flushChunk(); continue; }
      // Weak (koma) conditional break bila seg sudah cukup panjang / cps tinggi / gap berikutnya panjang
      if (endsWithWeak) {
        const segDur = duration(chunk);
        const rawText = chunk.map(x => x.word).join(' ').replace(/\s+/g,' ').trim();
        const cps = rawText.length / Math.max(segDur/1000, 0.001);
        const lengthRatio = rawText.length / Math.max(1, opts.maxCPL);
        // Lihat kata berikut (peek) untuk durasi gap
        const nextWord = words[i+1];
        let nextGap = 0;
        if (nextWord) {
          const last = chunk[chunk.length -1];
            nextGap = (nextWord.start ?? nextWord.end ?? 0) - (last.end ?? last.start ?? 0);
        }
        const wantBreak = lengthRatio >= 0.65 || cps > opts.maxCPS || nextGap >= opts.pauseThreshold*1.1;
        if (wantBreak) { flushChunk(); continue; }
      }
    } else { // loose
      // Hanya strong punctuation wajib break, weak punctuation dibiarkan dalam segmen.
      if (endsWithStrong) { flushChunk(); continue; }
    }

    // Jika gap besar setelah menambah kata (dan bukan punctuation di akhir) -> flush
    if (gapBreak) {
      flushChunk();
      continue;
    }
  }

  // sisa tanpa punctuation tetap flush
  flushChunk();

  // Tidak ada mergeShortSegments lagi: kita percaya balancing; rapikan durasi pendek satu kata jika terpaksa
  // Enforcement: gabung segmen terlalu pendek (< minDuration) bila aman & tidak melanggar aturan punctuation
  const merged = enforceMinDuration(segments, opts);

  // Pastikan tidak ada segmen berakhir dengan conjunction; geser ke segmen berikutnya jika bisa
  const adjusted = fixConjunctionAtEnd(merged, opts);

  const final = adjusted.map(seg => {
    return { ...seg, text: formatSegmentText(seg.text, opts) };
  });
  return final;
}

/**
 * Membagi 1 chunk (berakhir punctuation atau flush event) menjadi beberapa segmen pendek & seimbang.
 * Aturan:
 *  - Punctuation (jika ada) hanya berada di kata terakhir dari chunk -> hanya ditempatkan di segmen terakhir.
 *  - Jumlah segmen = ceil(totalChars / maxCPL)
 *  - Distribusi seimbang: contoh total 25 char, maxCPL 11 -> n=3 -> target sekitar 8/8/9 (hindari 11/11/3)
 *  - Minimal kata per segmen (kecuali kasus chunk keseluruhan < minWordsPerSegment)
 */
function splitChunkBalanced(chunkWords, opts) {
  if (!chunkWords.length) return [];

  // Pastikan hanya punctuation pada kata terakhir bila ada
  const lastWordRaw = chunkWords[chunkWords.length - 1].word || '';
  const strongEnd = (opts.strongPunctuation||[]).some(p => lastWordRaw.endsWith(p));

  // Hitung total chars (dengan spasi antar kata) TANPA memindah punctuation
  const totalText = chunkWords.map(w => w.word).join(" ").replace(/\s+/g, " ").trim();
  const totalChars = totalText.length;
  const maxCPL = opts.maxCPL;
  let nSeg = Math.ceil(totalChars / maxCPL);
  if (nSeg < 1) nSeg = 1;

  // Jika hanya butuh 1 segmen atau total kata <= minWordsPerSegment -> langsung return
  if (nSeg === 1 || chunkWords.length <= opts.minWordsPerSegment) {
    return [chunkWords];
  }

  // Balancing
  const avg = Math.ceil(totalChars / nSeg); // target rata-rata
  const segs = [];
  let current = [];
  let currentChars = 0; // hitung char termasuk spasi antar kata
  const wordsLeft = () => chunkWords.length - consumedIdx;
  let consumedIdx = 0;

  function wordVisualLen(w, isFirstInSeg) {
    const pure = w.word || "";
    return pure.length + (isFirstInSeg ? 0 : 1); // +1 untuk spasi sebelumnya kecuali kata pertama
  }

  for (let segIndex = 0; segIndex < nSeg; segIndex++) {
    current = [];
    currentChars = 0;
    const segsLeft = nSeg - segIndex; // termasuk seg ini
    // Recompute remaining chars
    const remainingCharsText = chunkWords.slice(consumedIdx).map(w => w.word).join(" ").replace(/\s+/g, " ").trim();
    let remainingChars = remainingCharsText.length;
    // Target length (boleh sedikit lebih besar jika perlu) tapi tidak melebihi maxCPL kecuali terpaksa karena satu kata panjang
    let targetLen = Math.min(maxCPL, Math.ceil(remainingChars / segsLeft));
    if (segIndex === nSeg - 1) targetLen = maxCPL + 10; // seg terakhir: ambil semua sisa tanpa batas ketat (tetap punctuation di akhir)

    while (consumedIdx < chunkWords.length) {
      const w = chunkWords[consumedIdx];
      const wLen = wordVisualLen(w, current.length === 0);
      const potential = currentChars + wLen;
      const wordsRemainingAfter = chunkWords.length - (consumedIdx + 1);
      const segsRemainingAfter = segsLeft - 1;
      // Pastikan masih bisa menyisakan minimal kata untuk sisa segmen
      if (segsRemainingAfter > 0) {
        const minWordsNeeded = segsRemainingAfter * opts.minWordsPerSegment;
        if (wordsRemainingAfter < minWordsNeeded) {
          // harus berhenti lebih awal agar sisa kata cukup?
          // Jika current masih kosong (artinya sangat mepet) kita tetap ambil 1 kata agar tidak infinite loop
          if (current.length > 0) break;
        }
      }
      // Jika melebihi targetLen dan masih ada segmen tersisa -> stop
      if (potential > targetLen && segsRemainingAfter > 0 && current.length >= opts.minWordsPerSegment) {
        break;
      }
      current.push(w);
      currentChars = potential;
      consumedIdx++;
      if (potential >= targetLen && segsRemainingAfter > 0 && current.length >= opts.minWordsPerSegment) {
        break;
      }
    }
    segs.push(current.slice());
  }

  // Redistribute if ada seg 1 kata (kecuali unavoidable)
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].length < opts.minWordsPerSegment && segs.length > 1) {
      // coba pinjam dari seg sebelumnya atau sesudahnya
      if (i > 0 && segs[i - 1].length > opts.minWordsPerSegment) {
        segs[i].unshift(segs[i - 1].pop());
      } else if (i < segs.length - 1 && segs[i + 1].length > opts.minWordsPerSegment) {
        segs[i].push(segs[i + 1].shift());
      }
    }
  }

  // Satukan seg yang kosong (jaga-jaga)
  const cleaned = segs.filter(s => s.length > 0);
  // Validasi punctuation: pastikan punctuation tetap hanya terakhir
  if (strongEnd) {
    // Hanya strong punctuation yang tidak boleh muncul di segmen non-final; weak (koma) boleh.
    for (let i = 0; i < cleaned.length - 1; i++) {
      const lastW = cleaned[i][cleaned[i].length - 1];
      if ((opts.strongPunctuation||[]).some(p => (lastW.word || '').endsWith(p))) {
        lastW.word = (lastW.word || '').replace(/[.!?;:]+$/g, '');
      }
    }
  }
  return cleaned;
}

/**
 * Format akhir segmen: balancing newline, suppression untuk segmen pendek, orphan guard.
 */
function formatSegmentText(text, opts) {
  let t = tidyText(text || '');
  if (!t) return '';
  const words = t.split(/\s+/).filter(Boolean);
  const isSingleWord = words.length === 1;
  const charLen = t.length;
  const isShort = (words.length <= opts.shortSegmentWordThreshold) || (charLen <= opts.shortSegmentCharThreshold);

  // Jika sudah punya newline dan segmen dianggap pendek & disableShortNewline aktif -> hapus newline
  if (opts.disableShortNewline && isShort && t.includes('\n')) {
    t = t.replace(/\n+/g, ' ');
  }

  // Jika belum ada newline & terlalu panjang untuk satu baris nyaman -> buat 2 baris
  if (!t.includes('\n') && !isSingleWord) {
    if (charLen > opts.maxCPL) {
      t = buildTwoLines(words, opts.maxCPL);
    }
  }

  // Jika disableShortNewline true dan setelah balancing segmen pendek -> revert single line
  if (opts.disableShortNewline && isShort) {
    t = t.replace(/\n+/g, ' ');
  }

  // Orphan handling & sanitizing
  t = orphanGuard(t);
  t = ensureMaxTwoLines(t, opts.maxCPL);
  return tidyText(t);
}

function buildTwoLines(words, maxCPL) {
  if (!words || words.length === 0) return '';
  if (words.length === 1) return words[0];
  // COST-BASED BALANCING
  // Tujuan: dua baris se-simetris mungkin, baris pertama >= baris kedua, hindari orphan (baris kedua 1 kata), minimal overflow.
  let best = null;
  for (let split = 1; split < words.length; split++) {
    const firstWords = words.slice(0, split);
    const secondWords = words.slice(split);
    const first = firstWords.join(' ');
    const second = secondWords.join(' ');
    const len1 = first.length;
    const len2 = second.length;
    const overflow1 = Math.max(0, len1 - maxCPL);
    const overflow2 = Math.max(0, len2 - maxCPL);
    const diff = Math.abs(len1 - len2);
    const orphanPenalty = (secondWords.length === 1 ? 35 : 0) + (secondWords.length === 2 ? 8 : 0);
    const firstShortPenalty = (len1 < len2) ? 120 : 0; // harus lebih besar atau sama
    // Prefer selisih kecil; overflow berat; orphan berat; baris pertama sedikit lebih panjang ideal (reward kecil saat len1 >= len2)
    const rewardFirstLonger = (len1 >= len2) ? -2 : 0;
    const cost = diff + overflow1 * 6 + overflow2 * 6 + orphanPenalty + firstShortPenalty + rewardFirstLonger;
    const candidate = { split, first, second, len1, len2, cost, overflow1, overflow2, diff, orphanPenalty };
    if (!best || candidate.cost < best.cost) best = candidate;
  }

  if (best) {
    return best.first + '\n' + best.second;
  }

  // Fallback (should not happen): simple midpoint
  const mid = Math.ceil(words.length / 2);
  return words.slice(0, mid).join(' ') + '\n' + words.slice(mid).join(' ');
}

/**
 * tidyText(text)
 * Membersihkan spasi yang salah sebelum tanda baca dan memastikan spacing konsisten.
 * Rules:
 *  - Hapus spasi sebelum: , . ! ? ; :
 *  - Pastikan ada satu spasi setelah tanda baca tersebut jika diikuti huruf/angka (kecuali sebelum penutup ) ] })
 *  - Normalisasi multiple spaces -> single
 *  - Hapus spasi di awal/akhir baris
 */
function tidyText(text = "") {
  if (!text) return "";
  let t = text
    // remove spaces before punctuation
    .replace(/\s+([.,!?;:])/g, '$1')
    // ensure single space after punctuation if followed by word/number/letter
    .replace(/([.,!?;:])(?![)\]\}'"\s])/g, '$1 ')
    // collapse multiple spaces
    .replace(/\s{2,}/g, ' ')
    // trim spaces around newlines
    .replace(/ *\n */g, '\n')
    .trim();
  // remove stray space before closing parens
  t = t.replace(/ \)/g, ')');
  return t;
}

/** Merge adjacent segments if one is too short (duration < minDuration) to avoid flicker */
// mergeShortSegments dihapus: balancing baru menggantikan kebutuhan merge
/**
 * Menggabungkan segmen yang durasinya < minDuration jika memungkinkan tanpa melanggar aturan punctuation akhir.
 */
function enforceMinDuration(segments, opts) {
  if (!Array.isArray(segments) || segments.length === 0) return segments;
  const out = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const dur = seg.end - seg.start;
    if (dur >= opts.minDuration) {
      out.push(seg);
      continue;
    }
    // coba gabung dengan berikutnya
    const next = segments[i + 1];
    if (next) {
      const segEndsPunct = opts.punctuation.some(p => seg.text.trim().endsWith(p));
      if (!segEndsPunct) {
        // gabung jarak dekat (gunakan newline sementara, kemudian dirapikan)
        const merged = {
          text: tidyText(seg.text + ' ' + next.text),
          start: seg.start,
          end: next.end,
        };
        out.push(merged);
        i++; // skip next
        continue;
      }
    }
    // tidak bisa merge: tetap pertahankan
    out.push(seg);
  }
  return out;
}

/**
 * Memastikan tidak ada segmen yang berakhir dengan conjunction.
 * Jika ada, pindahkan kata conjunction terakhir ke awal segmen berikutnya bila memungkinkan.
 */
function fixConjunctionAtEnd(segments, opts) {
  if (!Array.isArray(segments) || segments.length === 0) return segments;
  for (let i = 0; i < segments.length - 1; i++) {
    let changed = true;
    while (changed) {
      changed = false;
      const seg = segments[i];
      const next = segments[i + 1];
      if (!seg || !next) break;
      const words = seg.text.split(/\s+/).filter(Boolean);
      if (words.length === 0) break;
      const last = words[words.length - 1];
      const clean = last.toLowerCase().replace(/[^\w\u00C0-\u024F]+/g, '');
      if (opts.langConjunctions.includes(clean)) {
        // pindahkan ke depan next
        words.pop();
        seg.text = tidyText(words.join(' '));
        const nextWords = next.text.split(/\s+/).filter(Boolean);
        next.text = tidyText(last + ' ' + nextWords.join(' '));
        changed = true;
      }
    }
  }
  // Jika seg terakhir berakhir conjunction dan tidak bisa dipindah, biarkan (kasus langka); bisa juga gabung ke sebelumnya
  const lastSeg = segments[segments.length - 1];
  if (lastSeg) {
    const words = lastSeg.text.split(/\s+/).filter(Boolean);
    if (words.length === 1) return segments; // biarkan jika cuma 1 kata
    const last = words[words.length - 1];
    const clean = last.toLowerCase().replace(/[^\w\u00C0-\u024F]+/g, '');
    if (opts.langConjunctions.includes(clean) && segments.length > 1) {
      // gabung ke seg sebelumnya
      const prev = segments[segments.length - 2];
      prev.text = tidyText(prev.text + ' ' + last);
      words.pop();
      lastSeg.text = tidyText(words.join(' '));
    }
  }
  return segments;
}

/** Break rawText into lines by words (never split inside word) */
function beautifyLines(rawText, maxCPL) {
  const words = rawText.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";

  for (const w of words) {
    if (current.length === 0) {
      current = w;
    } else if ((current + " " + w).length <= maxCPL) {
      current += " " + w;
    } else {
      lines.push(current);
      current = w;
    }
  }

  if (current.length > 0) lines.push(current);

  return orphanGuard(lines.join("\n"));
}



/** If second line too short, move a word from previous line */
function orphanGuard(text) {
  const lines = text.split("\n");
  if (lines.length !== 2) return text;
  let [first, second] = lines.map(l => l.trim());
  if (!first || !second) return text;
  // Enforce: first line length >= second line length when possible.
  const maxShift = 3; // limit how many words we try to shift to avoid long loops
  let attempts = 0;
  while (first.length < second.length && attempts < maxShift) {
    const secondWords = second.split(/\s+/).filter(Boolean);
    if (secondWords.length <= 2) break; // jangan buat baris kedua terlalu pendek
    const move = secondWords.shift();
    const candidateFirst = (first + ' ' + move).trim();
    // We cannot exceed an implicit comfort width (no strict max here; buildTwoLines already respected maxCPL)
    first = candidateFirst;
    second = secondWords.join(' ');
    attempts++;
  }
  return first + '\n' + second;
}

/** Balance lines evenly by char count (light attempt) */
function balanceLines(text) {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length <= 1) return text;
  // try to produce at most 2 lines balanced if more
  const tokens = text.split(/\s+/).filter(Boolean);
  const approxMid = Math.ceil(tokens.length / 2);
  const first = tokens.slice(0, approxMid).join(" ");
  const second = tokens.slice(approxMid).join(" ");
  return [first, second].join("\n");
}

/** Pastikan maksimum 2 baris */
function ensureMaxTwoLines(text, maxCPL) {
  if (!text.includes('\n')) return text;
  const lines = text.split('\n').filter(Boolean);
  if (lines.length <= 2) {
    return orphanGuard(lines.join('\n'));
  }
  // kompres menjadi 2 baris
  const tokens = text.replace(/\n+/g, ' ').split(/\s+/).filter(Boolean);
  let first = [];
  let count = 0;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const addLen = word.length + (count === 0 ? 0 : 1);
    if ((count + addLen) <= maxCPL && (tokens.length - i) > 2) {
      first.push(word);
      count += addLen;
    } else {
      const second = tokens.slice(i).join(' ');
      return orphanGuard(first.join(' ') + '\n' + second);
    }
  }
  const mid = Math.ceil(tokens.length / 2);
  return orphanGuard(tokens.slice(0, mid).join(' ') + '\n' + tokens.slice(mid).join(' '));
}

/** Export segments array into SRT string */
export function exportToSRT(segments) {
  if (!Array.isArray(segments)) return "";
  return segments.map((seg, idx) => {
    const index = idx + 1;
    const start = msToSrtTime(seg.start);
    const end = msToSrtTime(seg.end);
    const text = seg.text;
    return `${index}\n${start} --> ${end}\n${text}\n`;
  }).join("\n");
}

/** Helper: ms -> "HH:MM:SS,mmm" */
function msToSrtTime(ms) {
  if (ms == null || isNaN(ms)) ms = 0;
  const total = Math.max(0, Math.floor(ms));
  const msPart = total % 1000;
  let s = Math.floor(total / 1000);
  const sec = s % 60;
  s = Math.floor(s / 60);
  const min = s % 60;
  const hr = Math.floor(s / 60);
  const pad = (n, w=2) => String(n).padStart(w, "0");
  return `${pad(hr,2)}:${pad(min,2)}:${pad(sec,2)},${String(msPart).padStart(3,"0")}`;
}
