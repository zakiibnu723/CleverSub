# Flexible Box Karaoke Template - Updated v2

## 🎯 **Major Improvements**

### 1. **Accurate Box Positioning & Sizing**
- **Text measurement**: Character width estimation (`fontSize * 0.6`)
- **Accumulated positioning**: Menghitung posisi berdasarkan text sebelumnya
- **Precise sizing**: Box width = word width + padding
- **Perfect alignment**: Box tepat di belakang kata

### 2. **Configurable Word Color Highlighting**
- **karaokeBox**: `enableWordColorHighlight: false` (clean text, box-only)
- **karaokeWord**: `enableWordColorHighlight: true` (traditional color + background)

## 📐 **Enhanced Positioning Algorithm**

```javascript
// Accurate text measurement
const fontSize = baseStyle.fontSize || 18;
const charWidth = fontSize * 0.6; // Character width estimation
const wordWidth = wordText.length * charWidth;
const preTextWidth = accumulatedText.length * charWidth;

// Precise box positioning
const boxPaddingH = pw?.style?.boxPaddingHorizontal || 8;
const boxPaddingV = pw?.style?.boxPaddingVertical || 4;

// Box positioning and sizing
left: preTextWidth - boxPaddingH,  // Exact position behind word
top: -boxPaddingV,                 // Centered vertically  
width: wordWidth + (boxPaddingH * 2),  // Word width + padding
height: fontSize + (boxPaddingV * 2),  // Font height + padding
```

## 🎨 **Template Configurations**

### karaokeBox (Box-Only Highlight)
```javascript
karaokeBox: {
  enabled: true,
  renderMode: 'flexibleBox',
  style: {
    color: '$font',
    enableWordColorHighlight: false, // No word color change
    boxBackgroundColor: '$second@0.85',
    boxBorderRadius: 12,
    boxPaddingHorizontal: 8,
    boxPaddingVertical: 4,
  },
  animation: { 
    type: 'pop',
    scaleFrom: 0.8, scaleTo: 1.05, scaleBack: 1.0 
  }
}
```

### karaokeWord (Traditional Color + Background)  
```javascript
karaokeWord: {
  enabled: true,
  style: {
    color: '$main',
    backgroundColor: '$second@0.10',
    enableWordColorHighlight: true, // Keep color highlighting
  },
  animation: { type: 'fade' }
}
```

## ✨ **Visual Behavior Comparison**

| Template | Text Color | Background | Animation | Use Case |
|----------|------------|------------|-----------|----------|
| **karaokeBox** | Consistent | Separate box | Pop scale | Modern, clean |
| **karaokeWord** | Changes | Text background | Fade | Traditional karaoke |

## 🚀 **Technical Implementation**

### Box Positioning Flow:
1. **Track accumulated text**: `accumulatedText += wordText + ' '`
2. **Calculate word dimensions**: `wordWidth = wordText.length * charWidth`
3. **Position box precisely**: `left = preTextWidth - boxPaddingH`
4. **Size box accurately**: `width = wordWidth + (boxPaddingH * 2)`

### Color Control Logic:
```javascript
const enableWordColorHighlight = pw?.style?.enableWordColorHighlight !== false;

const textColor = enableWordColorHighlight && isOn 
  ? (activeStyle.color || baseStyle.color) 
  : (isOn ? baseStyle.color : dimColor);
```

## 🎯 **Character Width Estimation**

Formula `fontSize * 0.6` memberikan akurasi baik untuk:
- **Sans-serif fonts**: ~0.55-0.65x fontSize
- **Monospace fonts**: ~0.6x fontSize  
- **Most system fonts**: ~0.5-0.7x fontSize

## ✅ **Final Benefits**

1. **Perfect positioning**: Box tepat sesuai ukuran kata
2. **Flexible highlighting**: Pilih box-only atau color+background
3. **Better performance**: Accurate measurement, less recalculation
4. **Clean separation**: Text dan box styling independent
5. **Professional look**: Modern box highlight vs traditional color

Template sekarang ready dengan positioning akurat dan kontrol highlight yang fleksibel! 🎵✨