/**
 * SubMagic Subtitle Utils
 * Utilities untuk line breaking dan formatting subtitle
 */

/**
 * Smart Line Breaking Algorithm
 * Implementasi aturan CPS (Characters Per Second) dan CPL (Characters Per Line)
 */
export class SubtitleFormatter {
  constructor() {
    this.MAX_CPS = 17; // Characters per second
    this.MAX_CPL = 37; // Characters per line
    this.MIN_DISPLAY_TIME = 1.0; // Minimum display time in seconds
    this.MIN_GAP = 0.1; // Minimum gap between subtitles
  }

  /**
   * Format subtitle segments dengan smart line breaking
   * @param {Array} segments - Array of transcription segments
   * @returns {Array} - Formatted subtitle segments
   */
  formatSubtitles(segments) {
    if (!segments || segments.length === 0) return [];

    const formattedSegments = [];
    let currentGroup = '';
    let currentStart = null;
    let currentEnd = null;

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const proposedText = currentGroup 
        ? `${currentGroup} ${segment.text}`
        : segment.text;

      // Hitung durasi dan CPS
      const duration = currentEnd ? currentEnd - currentStart : segment.end - segment.start;
      const cps = proposedText.length / duration;

      // Check apakah perlu break line
      const needsBreak = this.shouldBreakLine(proposedText, cps, duration);

      if (needsBreak && currentGroup) {
        // Finalize current group
        const finalText = this.optimizeLineBreak(currentGroup);
        formattedSegments.push({
          text: finalText,
          start: currentStart,
          end: currentEnd,
          id: formattedSegments.length + 1,
        });

        // Start new group
        currentGroup = segment.text;
        currentStart = segment.start;
        currentEnd = segment.end;
      } else {
        // Add to current group
        if (!currentGroup) {
          currentGroup = segment.text;
          currentStart = segment.start;
        } else {
          currentGroup = proposedText;
        }
        currentEnd = segment.end;
      }
    }

    // Finalize last group
    if (currentGroup) {
      const finalText = this.optimizeLineBreak(currentGroup);
      formattedSegments.push({
        text: finalText,
        start: currentStart,
        end: currentEnd,
        id: formattedSegments.length + 1,
      });
    }

    return this.postProcessSubtitles(formattedSegments);
  }

  /**
   * Check apakah perlu break line
   * @param {string} text 
   * @param {number} cps 
   * @param {number} duration 
   * @returns {boolean}
   */
  shouldBreakLine(text, cps, duration) {
    // CPS terlalu tinggi
    if (cps > this.MAX_CPS) return true;

    // Text terlalu panjang
    if (text.length > this.MAX_CPL * 2) return true;

    // Duration terlalu singkat
    if (duration < this.MIN_DISPLAY_TIME) return false;

    // Check natural break points
    const lines = this.splitIntoLines(text);
    if (lines.some(line => line.length > this.MAX_CPL)) return true;

    return false;
  }

  /**
   * Optimize line breaking untuk readability
   * @param {string} text 
   * @returns {string}
   */
  optimizeLineBreak(text) {
    if (text.length <= this.MAX_CPL) {
      return text;
    }

    // Split menjadi words
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const proposedLine = currentLine ? `${currentLine} ${word}` : word;

      if (proposedLine.length <= this.MAX_CPL) {
        currentLine = proposedLine;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          // Word terlalu panjang, paksa break
          lines.push(word);
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    // Prevent orphan words (hindari 1-2 kata di baris terakhir)
    if (lines.length > 1) {
      const lastLine = lines[lines.length - 1];
      const lastLineWords = lastLine.split(' ');

      if (lastLineWords.length <= 2 && lines.length >= 2) {
        // Move 1-2 words dari baris sebelumnya
        const prevLine = lines[lines.length - 2];
        const prevWords = prevLine.split(' ');

        if (prevWords.length > 2) {
          const wordToMove = prevWords.pop();
          lines[lines.length - 2] = prevWords.join(' ');
          lines[lines.length - 1] = `${wordToMove} ${lastLine}`;
        }
      }
    }

    return lines.join('\n');
  }

  /**
   * Split text into lines berdasarkan natural breaks
   * @param {string} text 
   * @returns {Array<string>}
   */
  splitIntoLines(text) {
    const maxLineLength = this.MAX_CPL;
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const proposedLine = currentLine ? `${currentLine} ${word}` : word;

      if (proposedLine.length <= maxLineLength) {
        currentLine = proposedLine;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          lines.push(word);
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  /**
   * Post-process subtitle untuk timing adjustment
   * @param {Array} segments 
   * @returns {Array}
   */
  postProcessSubtitles(segments) {
    const processed = [];

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      let start = segment.start;
      let end = segment.end;

      // Ensure minimum display time
      const duration = end - start;
      if (duration < this.MIN_DISPLAY_TIME) {
        end = start + this.MIN_DISPLAY_TIME;
      }

      // Ensure minimum gap dengan subtitle berikutnya
      if (i < segments.length - 1) {
        const nextSegment = segments[i + 1];
        const gap = nextSegment.start - end;
        
        if (gap < this.MIN_GAP) {
          end = nextSegment.start - this.MIN_GAP;
          
          // Recalculate jika terlalu singkat
          if (end - start < this.MIN_DISPLAY_TIME) {
            end = start + this.MIN_DISPLAY_TIME;
          }
        }
      }

      processed.push({
        ...segment,
        start,
        end,
        duration: end - start,
      });
    }

    return processed;
  }

  /**
   * Generate SRT format
   * @param {Array} subtitles 
   * @returns {string}
   */
  generateSRT(subtitles) {
    return subtitles.map((subtitle, index) => {
      const startTime = this.formatSRTTime(subtitle.start);
      const endTime = this.formatSRTTime(subtitle.end);
      
      return `${index + 1}\n${startTime} --> ${endTime}\n${subtitle.text}\n`;
    }).join('\n');
  }

  /**
   * Generate ASS format
   * @param {Array} subtitles 
   * @param {object} style 
   * @returns {string}
   */
  generateASS(subtitles, style = {}) {
    const header = `[Script Info]
Title: SubMagic Generated Subtitle
ScriptType: v4.00+

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,2,0,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;

    const events = subtitles.map(subtitle => {
      const start = this.formatASSTime(subtitle.start);
      const end = this.formatASSTime(subtitle.end);
      const text = subtitle.text.replace(/\n/g, '\\N');
      
      return `Dialogue: 0,${start},${end},Default,,0,0,0,,${text}`;
    }).join('\n');

    return header + events;
  }

  /**
   * Format time untuk SRT (00:00:00,000)
   * @param {number} seconds 
   * @returns {string}
   */
  formatSRTTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
  }

  /**
   * Format time untuk ASS (0:00:00.00)
   * @param {number} seconds 
   * @returns {string}
   */
  formatASSTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
  }
}

export default new SubtitleFormatter();
