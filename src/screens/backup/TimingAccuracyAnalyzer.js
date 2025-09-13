/**
 * Timing Accuracy Analyzer
 * Analisis dan optimasi timing subtitle berdasarkan data Soniox
 */

export class TimingAccuracyAnalyzer {
  constructor() {
    // Threshold untuk deteksi silence dan speech patterns
    this.silenceThreshold = 150; // ms
    this.speechGapThreshold = 300; // ms
    this.overlapTolerance = 50; // ms
  }

  /**
   * Analisis akurasi timing dari response Soniox
   * Deteksi masalah seperti subtitle yang muncul setelah speaker selesai
   */
  analyzeTimingAccuracy(sonioxResponse) {
    console.log('🔍 Analyzing Timing Accuracy...');
    
    const { tokens, text } = sonioxResponse;
    if (!tokens || tokens.length === 0) {
      return { isAccurate: false, issues: ['No timing data available'] };
    }

    const issues = [];
    const recommendations = [];

    // 1. Analisis gap antar tokens
    const tokenGaps = this.analyzeTokenGaps(tokens);
    if (tokenGaps.hasLargeGaps) {
      issues.push(`Found ${tokenGaps.largeGaps.length} large gaps (>${this.speechGapThreshold}ms)`);
      recommendations.push('Consider splitting subtitles at natural pauses');
    }

    // 2. Analisis fragmentasi kata seperti "Hel" + "lo" = "Hello"
    const fragmentation = this.analyzeWordFragmentation(tokens, text);
    if (fragmentation.isFragmented) {
      issues.push(`Word fragmentation detected: ${fragmentation.examples.join(', ')}`);
      recommendations.push('Implement smart word reconstruction');
    }

    // 3. Analisis speech vs silence ratio
    const speechPattern = this.analyzeSpeechPattern(tokens);
    if (speechPattern.silenceRatio > 0.3) {
      issues.push(`High silence ratio: ${(speechPattern.silenceRatio * 100).toFixed(1)}%`);
      recommendations.push('Adjust subtitle timing to match actual speech');
    }

    // 4. Deteksi potential subtitle lag
    const lagDetection = this.detectSubtitleLag(tokens);
    if (lagDetection.hasLag) {
      issues.push('Potential subtitle lag detected');
      recommendations.push('Apply timing offset correction');
    }

    return {
      isAccurate: issues.length === 0,
      issues,
      recommendations,
      details: {
        tokenGaps,
        fragmentation,
        speechPattern,
        lagDetection
      }
    };
  }

  /**
   * Analisis gap antar tokens untuk deteksi jeda natural
   */
  analyzeTokenGaps(tokens) {
    const gaps = [];
    const largeGaps = [];

    for (let i = 0; i < tokens.length - 1; i++) {
      const gap = tokens[i + 1].start_ms - tokens[i].end_ms;
      gaps.push(gap);

      if (gap > this.speechGapThreshold) {
        largeGaps.push({
          index: i,
          gap,
          beforeToken: tokens[i].text,
          afterToken: tokens[i + 1].text
        });
      }
    }

    return {
      gaps,
      largeGaps,
      hasLargeGaps: largeGaps.length > 0,
      averageGap: gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
    };
  }

  /**
   * Analisis fragmentasi kata dari tokens
   */
  analyzeWordFragmentation(tokens, fullText) {
    const examples = [];
    let isFragmented = false;

    // Deteksi tokens yang sepertinya bagian dari kata yang sama
    for (let i = 0; i < tokens.length - 1; i++) {
      const current = tokens[i];
      const next = tokens[i + 1];

      // Cek jika token saat ini tidak berakhir dengan spasi dan token berikutnya tidak dimulai dengan huruf besar
      const gap = next.start_ms - current.end_ms;
      const isLikelyWordPart = gap < 100 && // Gap sangat kecil
                               !current.text.endsWith(' ') && // Tidak berakhir spasi
                               !next.text.match(/^[A-Z]/) && // Tidak dimulai huruf besar
                               current.text.length < 4; // Token pendek

      if (isLikelyWordPart) {
        isFragmented = true;
        examples.push(`"${current.text}" + "${next.text}"`);
      }
    }

    return {
      isFragmented,
      examples: examples.slice(0, 3), // Max 3 examples
      fragmentationRatio: examples.length / tokens.length
    };
  }

  /**
   * Analisis pola speech vs silence
   */
  analyzeSpeechPattern(tokens) {
    if (tokens.length === 0) return { silenceRatio: 0, speechDuration: 0, totalDuration: 0 };

    const totalDuration = tokens[tokens.length - 1].end_ms - tokens[0].start_ms;
    let speechDuration = 0;

    tokens.forEach(token => {
      speechDuration += (token.end_ms - token.start_ms);
    });

    const silenceDuration = totalDuration - speechDuration;
    const silenceRatio = silenceDuration / totalDuration;

    return {
      totalDuration,
      speechDuration,
      silenceDuration,
      silenceRatio,
      speechRatio: speechDuration / totalDuration
    };
  }

  /**
   * Deteksi subtitle lag (subtitle muncul setelah speech selesai)
   */
  detectSubtitleLag(tokens) {
    // Hitung rata-rata confidence untuk mendeteksi kualitas deteksi
    const avgConfidence = tokens.reduce((sum, token) => sum + (token.confidence || 0.5), 0) / tokens.length;
    
    // Jika confidence rendah, kemungkinan timing tidak akurat
    const hasLag = avgConfidence < 0.8;
    
    // Analisis pola timing untuk deteksi lag
    const timingPattern = this.analyzeTimingPattern(tokens);
    
    return {
      hasLag: hasLag || timingPattern.hasIrregularPattern,
      avgConfidence,
      timingPattern,
      recommendation: hasLag ? 'Apply -0.2s timing offset' : 'Timing appears accurate'
    };
  }

  /**
   * Analisis pola timing untuk deteksi ketidakteraturan
   */
  analyzeTimingPattern(tokens) {
    const durations = tokens.map(token => token.end_ms - token.start_ms);
    const gaps = [];

    for (let i = 0; i < tokens.length - 1; i++) {
      gaps.push(tokens[i + 1].start_ms - tokens[i].end_ms);
    }

    // Hitung standar deviasi untuk deteksi ketidakteraturan
    const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const durationVariance = durations.reduce((sum, d) => sum + Math.pow(d - avgDuration, 2), 0) / durations.length;
    const durationStdDev = Math.sqrt(durationVariance);

    // Pattern dianggap irregular jika standar deviasi > 50% dari rata-rata
    const hasIrregularPattern = durationStdDev > (avgDuration * 0.5);

    return {
      hasIrregularPattern,
      avgDuration,
      durationStdDev,
      avgGap: gaps.reduce((sum, g) => sum + g, 0) / gaps.length,
      irregularityScore: durationStdDev / avgDuration
    };
  }

  /**
   * Generate rekomendasi perbaikan timing
   */
  generateTimingRecommendations(analysisResult) {
    const recommendations = [];
    const { details } = analysisResult;

    if (details.fragmentation.isFragmented) {
      recommendations.push({
        type: 'word_reconstruction',
        priority: 'high',
        description: 'Implement smart word reconstruction to fix fragmented tokens',
        implementation: 'Combine tokens with gaps < 100ms and no space separators'
      });
    }

    if (details.tokenGaps.hasLargeGaps) {
      recommendations.push({
        type: 'natural_breaks',
        priority: 'medium',
        description: 'Use natural speech breaks for subtitle segmentation',
        implementation: `Split subtitles at gaps > ${this.speechGapThreshold}ms`
      });
    }

    if (details.lagDetection.hasLag) {
      recommendations.push({
        type: 'timing_offset',
        priority: 'high',
        description: 'Apply timing offset to prevent subtitle lag',
        implementation: 'Subtract 0.1-0.3s from start/end times based on confidence'
      });
    }

    if (details.speechPattern.silenceRatio > 0.4) {
      recommendations.push({
        type: 'silence_optimization',
        priority: 'medium',
        description: 'Optimize subtitle timing around silence periods',
        implementation: 'Extend subtitle duration into silence gaps (max +0.3s)'
      });
    }

    return recommendations;
  }
}

export default TimingAccuracyAnalyzer;
