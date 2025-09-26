// Templates module: definitions and dummy apply functions
// Replace `preview` with your GIF source later (e.g., require('../../assets/images/your.gif'))

export const TEMPLATES = [
  // Default template - Short Content (small maxWords, bold font, perWord enabled)
  { id: 'classic', name: 'Classic', preview: null },
  { id: 'shortMinimal', name: 'Short Minimal', preview: null },
  { id: 'shortClassic', name: 'Short Classic', preview: null },
  { id: 'shortClean', name: 'Short Clean', preview: null },
  
  // Short Content Templates
  { id: 'shortGlow', name: 'Short Glow', preview: null },
  { id: 'shortNeon1', name: 'Short Neon 1', preview: null },
  { id: 'shortNeon2', name: 'Short Neon 2', preview: null },
  { id: 'mediumNeon', name: 'Medium Neon', preview: null },
  

  
  
  // Medium Content Templates (balanced settings)
  // Creative Box Templates (perWordActive box styles)
  { id: 'classicBox', name: 'Classic Box', preview: null },
  { id: 'blushBox', name: 'Blush Box', preview: null },
  { id: 'retroBox', name: 'Retro Box', preview: null },
  { id: 'modernBox', name: 'Modern Box', preview: null },
  
  // YouTube/Film Templates (large maxWords, regular font, perWord disabled)
  { id: 'filmClassic', name: 'Film Classic', preview: null },
  { id: 'filmCinema', name: 'Film Cinema', preview: null },
  { id: 'filmClean', name: 'Film Clean', preview: null },
  { id: 'filmElegant', name: 'Film Elegant', preview: null },

];

// Shape of a style config returned by apply functions
// {
//   fontFamily, fontWeight, fontSize,
//   fontColor, strokeWidth, strokeColor,
//   backgroundColor, textAlign, mainColor, secondColor, thirdColor
// }

export const TEMPLATE_PRESETS = {
  // DEFAULT/SHORT CONTENT TEMPLATES (3-4 words, bold font, perWord enabled)
  shortMinimal: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#fafafaff', secondColor: '#000000ff', thirdColor: '#00000002',
  },
  classic: {
    fontFamily: 'System', fontWeight: '400', fontSize: 9,
    fontColor: '#ffffffff', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ffe600ff', secondColor: '#000000ff', thirdColor: '#00000004',
  },
  shortGlow: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#a8fff8ff', secondColor: '#000000ff', thirdColor: '#00000004',
  },
  shortClean: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ffee00ff', secondColor: '#000000ff', thirdColor: '#0000003b',
  },
  shortNeon1: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ffee00ff', secondColor: '#00cacaff', thirdColor: '#009e9e65',
  },
  classicBox: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ffffffff', secondColor: '#000000ff', thirdColor: '#FF6B35',
  },
  shortNeon2: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ff00ffff', secondColor: '#ff00ffff', thirdColor: '#38003838',
  },
  shortClassic: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: '#00000044', textAlign: 'center',
    mainColor: '#ff8e4cff', secondColor: '#35353538', thirdColor: '#00000028',
  },

  // YOUTUBE/FILM TEMPLATES (10-12 words, regular font, perWord disabled)
  filmClassic: {
    fontFamily: 'System', fontWeight: '400', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: '#00000056', textAlign: 'center',
    mainColor: '#FFFFFF', secondColor: '#000000ff', thirdColor: '#00000004',
  },
  filmCinema: {
    fontFamily: 'System', fontWeight: '400', fontSize: 9,
    fontColor: '#f2f537ff', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#ffe600ff', secondColor: '#000000ff', thirdColor: '#00000004',
  },
  filmClean: {
    fontFamily: 'System', fontWeight: '400', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: '#00000004', textAlign: 'center',
    mainColor: '#FFFFFF', secondColor: '#000000f3', thirdColor: '#00000004',
  },
  filmElegant: {
    fontFamily: 'System', fontWeight: '400', fontSize: 9,
    fontColor: '#F0F8FF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#F0F8FF', secondColor: '#B0C4DE', thirdColor: '#00000004',
  },

  // MEDIUM CONTENT TEMPLATES (6-8 words, mixed settings)
  mediumNeon: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF',   backgroundColor: '#00000031', textAlign: 'center',
    mainColor: '#00FF7F', secondColor: '#32CD32', thirdColor: '#0075007e',
  },

  // CREATIVE BOX TEMPLATES (perWordActive box styles)
  blushBox: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#49001eff', secondColor: '#ff59acd0', thirdColor: '#ffabdfff',
  },
  retroBox: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#00504cff', secondColor: '#0cfff3bd', thirdColor: '#4afff6ff',
  },
  modernBox: {
    fontFamily: 'System', fontWeight: '700', fontSize: 9,
    fontColor: '#FFFFFF', backgroundColor: 'transparent', textAlign: 'center',
    mainColor: '#06FFA5', secondColor: '#33ffb4d8', thirdColor: '#20596165',
  },
};

// Per-template linebreaking presets (tuned for different styles/use-cases)
// These map directly to utils/lineBreaker.smartLineBreakCompact options
export const LINEBREAK_PRESETS = {
  // DEFAULT/SHORT CONTENT PRESETS (3-4 words max, quick segments)
  shortMinimal: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 600,
    pauseThreshold: 250,
    targetDuration: 1600,
    maxDuration: 2700,
    lineBreakEnabled: false,
  },
  classic: {
    segmentationMode: 'loose',
    maxWordsPerSegment: 8,
    targetWordsPerSegment: 8,
    minDuration: 1300,
    pauseThreshold: 450,
    targetDuration: 3000,
    maxDuration: 5000,
    lineBreakEnabled: true,
  },
  shortGlow: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 600,
    pauseThreshold: 250,
    targetDuration: 1600,
    maxDuration: 2700,
    lineBreakEnabled: false,
  },
  shortClean: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 600,
    pauseThreshold: 250,
    targetDuration: 1600,
    maxDuration: 2800,
    lineBreakEnabled: false,
  },
  shortNeon1: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 600,
    pauseThreshold: 250,
    targetDuration: 1600,
    maxDuration: 2800,
    lineBreakEnabled: false,
  },
  classicBox: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 500,
    pauseThreshold: 200,
    targetDuration: 1400,
    maxDuration: 2400,
    lineBreakEnabled: false,
  },
  shortNeon2: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 550,
    pauseThreshold: 220,
    targetDuration: 1550,
    maxDuration: 2600,
    lineBreakEnabled: false,
  },
  shortClassic: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 3,
    targetWordsPerSegment: 3,
    minDuration: 450,
    pauseThreshold: 180,
    targetDuration: 1300,
    maxDuration: 2200,
    lineBreakEnabled: false,
  },

  // YOUTUBE/FILM PRESETS (10-12 words, longer segments)
  filmClassic: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 12,
    targetWordsPerSegment: 12,
    minDuration: 1500,
    pauseThreshold: 500,
    targetDuration: 3500,
    maxDuration: 6000,
    lineBreakEnabled: true,
  },
  filmCinema: {
    segmentationMode: 'loose',
    maxWordsPerSegment: 10,
    targetWordsPerSegment: 10,
    minDuration: 1300,
    pauseThreshold: 450,
    targetDuration: 3000,
    maxDuration: 5000,
    lineBreakEnabled: true,
  },
  filmClean: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 12,
    targetWordsPerSegment: 12,
    minDuration: 1500,
    pauseThreshold: 500,
    targetDuration: 3500,
    maxDuration: 6000,
    lineBreakEnabled: true,
  },
  filmElegant: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 10,
    targetWordsPerSegment: 10,
    minDuration: 1400,
    pauseThreshold: 480,
    targetDuration: 3300,
    maxDuration: 5500,
    lineBreakEnabled: true,
  },

  // MEDIUM CONTENT PRESETS (6-8 words, balanced)
  mediumNeon: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 6,
    targetWordsPerSegment: 6,
    minDuration: 900,
    pauseThreshold: 350,
    targetDuration: 2200,
    maxDuration: 3800,
    lineBreakEnabled: true,
  },

  // CREATIVE BOX PRESETS (short-medium segments for box effects)
  blushBox: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 650,
    pauseThreshold: 260,
    targetDuration: 1700,
    maxDuration: 2900,
    lineBreakEnabled: false,
  },
  retroBox: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 4,
    targetWordsPerSegment: 4,
    minDuration: 700,
    pauseThreshold: 280,
    targetDuration: 1800,
    maxDuration: 3000,
    lineBreakEnabled: false,
  },
  modernBox: {
    segmentationMode: 'balanced',
    maxWordsPerSegment: 6,
    targetWordsPerSegment: 6,
    minDuration: 600,
    pauseThreshold: 240,
    targetDuration: 1600,
    maxDuration: 2800,
    lineBreakEnabled: true,
  },


};

// Per-template per-word highlight configuration (CSS-like object with tokenized colors)
// Tokens available:
//   $main -> style.mainColor, $second -> style.secondColor, $third -> style.thirdColor
//   $fourth -> style.fourthColor, $font -> style.fontColor, $stroke -> style.strokeColor
// You can optionally add opacity using suffix like "$second@0.15"
export const PER_WORD_PRESETS = {
  // DEFAULT/SHORT CONTENT TEMPLATES (perWord enabled with various styles)
  shortMinimal: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.45,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
        strokeColor: '$second',
        strokeWidth: 7,
       
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
    },
    animation: { type: 'fade', inMs: 100, outMs: 120, easing: 'linear' },
  },
  classic: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      
      dimOpacity: 0.4,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
    },
    animation: { type: 'fade', inMs: 120, outMs: 140, easing: 'linear' },
  },
  shortGlow: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.45,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
        strokeColor: '$main',
        strokeWidth: 7,
       
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
    },
    animation: { type: 'fade', inMs: 100, outMs: 120, easing: 'linear' },
  },
  shortClean: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.35,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
        strokeColor: '$second',
        strokeWidth: 1,
        // borderRadius: 4,
        // paddingHorizontal: 2,
        // paddingVertical: 1,
        // shadowColor: 'black',
        // shadowRadius: 0,
        // shadowOffsetX: 0,
        // shadowOffsetY: 0,
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
        strokeColor: '$second',
        strokeWidth: 1,
        // paddingHorizontal: 2,
        // paddingVertical: 1,
        // // shadowColor: '$main@0.5',
        // shadowRadius: 8,
        // shadowOffsetX: 0,
        // shadowOffsetY: 0,
      },
    },
    animation: { type: 'fade', inMs: 100, outMs: 120, easing: 'linear' },
  },
  shortNeon1: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.35,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
        strokeColor: '$second',
        strokeWidth: 1,
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
        strokeColor: '$second',
        strokeWidth: 1,
      },
    },
    animation: { type: 'fade', inMs: 100, outMs: 120, easing: 'linear' },
  },
  classicBox: {
    enabled: true,
    renderMode: 'flexibleBox',
    window: { pre: 0.08, post: 0.08 },
    style: {
      dimOpacity: 1,
      activeWord: {
        color: '$main',
        backgroundColor: 'transparent',
        strokeColor: '$second',
        strokeWidth: 1,
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
      boxBackgroundColor: '$third',
      boxBorderRadius: 2,
      boxPaddingHorizontal: 1.5,
      boxPaddingVertical: 1,
      boxShadowColor: '$second@0.4',
      boxShadowRadius: 6,
      boxShadowOffsetX: 0,
      boxShadowOffsetY: 0,
    },
    animation: { type: 'pop', inMs: 140, outMs: 110, easing: 'smooth', scaleFrom: 0.85, scaleTo: 1.08, scaleBack: 1.0 },
  },
  shortNeon2: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.35,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
        strokeColor: '$second',
        strokeWidth: 1,
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
        strokeColor: '$second',
        strokeWidth: 1,
      },
    },
    animation: { type: 'fade', inMs: 80, outMs: 100, easing: 'linear' },
  },
  shortClassic: {
    enabled: true,
    window: { pre: 0.05, post: 0.05 },
    style: {
      dimOpacity: 1,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
    },
    
    animation: { type: 'pop', inMs: 100, outMs: 80, easing: 'smooth', scaleFrom: 0.8, scaleTo: 1.2, scaleBack: 1.0 },
  },

  // YOUTUBE/FILM TEMPLATES (perWord disabled)
  filmClassic: {
    enabled: false,
    window: { pre: 0.0, post: 0.0 },
    style: {
      color: '$font',
      backgroundColor: 'transparent',
      dimOpacity: 1,
    },
    animation: { type: 'fade', inMs: 120, outMs: 140, easing: 'linear' },
  },
  filmCinema: {
    enabled: false,
    window: { pre: 0.0, post: 0.0 },
    style: {
      color: '$font',
      backgroundColor: 'transparent',
      dimOpacity: 1,
    },
    animation: { type: 'fade', inMs: 120, outMs: 140, easing: 'linear' },
  },
  filmClean: {
    enabled: false,
    window: { pre: 0.0, post: 0.0 },
    style: {
      color: '$font',
      backgroundColor: 'transparent',
      dimOpacity: 1,
    },
    animation: { type: 'fade', inMs: 120, outMs: 140, easing: 'linear' },
  },
  filmElegant: {
    enabled: false,
    window: { pre: 0.0, post: 0.0 },
    style: {
      color: '$font',
      backgroundColor: 'transparent',
      dimOpacity: 1,
    },
    animation: { type: 'fade', inMs: 120, outMs: 140, easing: 'linear' },
  },

  // MEDIUM CONTENT TEMPLATES (mixed perWord settings)
  mediumNeon: {
    enabled: true,
    window: { pre: 0.0, post: 0.0 },
    style: {
      dimOpacity: 0.4,
      activeWord: {
        color: '$main',
        backgroundColor: '$third',
       
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
    },
    animation: { type: 'fade', inMs: 90, outMs: 110, easing: 'linear' },
  },

  // CREATIVE BOX TEMPLATES (perWordActive box styles - all using flexibleBox)
  blushBox: {
    enabled: true,
    renderMode: 'flexibleBox',
    window: { pre: 0.06, post: 0.06 },
    style: {
      dimOpacity: 1,
      activeWord: {
        color: '$main',
        backgroundColor: 'transparent',
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
      boxBackgroundColor: '$third',
      boxBorderRadius: 2,
      boxPaddingHorizontal: 1.5,
      boxPaddingVertical: 1,
      boxShadowColor: '$second',
      boxShadowRadius: 12,
      boxShadowOffsetX: 0,
      boxShadowOffsetY: 0,
    },
    animation: { type: 'pop', inMs: 110, outMs: 90, easing: 'smooth', scaleFrom: 0.9, scaleTo: 1.08, scaleBack: 1.0 },
  },
  retroBox: {
    enabled: true,
    renderMode: 'flexibleBox',
    window: { pre: 0.12, post: 0.12 },
    style: {
      dimOpacity: 1,
      activeWord: {
        color: '$main',
        backgroundColor: 'transparent',
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
      boxBackgroundColor: '$third',
      boxBorderRadius: 2,
      boxPaddingHorizontal: 1.5,
      boxPaddingVertical: 1,
      boxShadowColor: '$second',
      boxShadowRadius: 8,
      boxShadowOffsetX: 3,
      boxShadowOffsetY: 3,
    },
    animation: { type: 'pop', inMs: 140, outMs: 120, easing: 'smooth', scaleFrom: 0.8, scaleTo: 1.1, scaleBack: 1.0 },
  },
  modernBox: {
    enabled: true,
    renderMode: 'flexibleBox',
    window: { pre: 0.05, post: 0.05 },
    style: {
      dimOpacity: 1,
      activeWord: {
        color: '$main',
        backgroundColor: 'transparent',
      },
      inactiveWord: {
        color: '$font',
        backgroundColor: 'transparent',
      },
      boxBackgroundColor: '$third',
      boxBorderRadius: 6,
      boxPaddingHorizontal: 3,
      boxPaddingVertical: 2,
      boxShadowColor: '$third@0.5',
      boxShadowRadius: 8,
      boxShadowOffsetX: 0,
      boxShadowOffsetY: 2,
      boxBorderWidth: 1,
      boxBorderColor: '$main@0.3',
    },
    animation: { type: 'pop', inMs: 140, outMs: 120, easing: 'smooth', scaleFrom: 0.8, scaleTo: 1.1, scaleBack: 1.0 },
  },

  // SPECIAL EFFECT TEMPLATE
};

export function applyTemplate(templateId) {
  const style = TEMPLATE_PRESETS[templateId] || TEMPLATE_PRESETS.classic;
  const linebreak = LINEBREAK_PRESETS[templateId] || LINEBREAK_PRESETS.classic;
  const perWord = PER_WORD_PRESETS[templateId] || PER_WORD_PRESETS.classic;
  return {
    templateId,
    style: { ...style },
    linebreak: { ...linebreak },
    // Per-word configuration
    perWord: { ...perWord },
    // Back-compat flag for older code paths
    features: { perWordHighlight: !!perWord?.enabled },
    _appliedAt: Date.now(),
  };
}

export function listTemplates() {
  return TEMPLATES.slice();
}
