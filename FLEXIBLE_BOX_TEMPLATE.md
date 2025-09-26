# Flexible Box Karaoke Template

## Overview
Saya telah membuat template baru `karaokeBox` yang menggunakan elemen box terpisah sebagai highlight, bukan background text seperti `karaokeWord`.

## Analisis Sistem Subtitle/Per-word Current

### 1. Struktur Rendering Subtitle
- **VideoPlayer.js**: Komponen utama yang render video dan subtitle overlay
- **renderKaraokeText()**: Function untuk render per-word highlighting
- **Template system**: Menggunakan config dari `templates/index.js`

### 2. Flow Highlighting
1. `currentSubtitle.words` array berisi timing per kata
2. `adjustedTime` dengan lead compensation (30ms) untuk sinkronisasi
3. Setiap kata di-render sebagai `<Text>` dengan style conditional
4. Window adjustment (`pre/post`) mengatur timing buffer

### 3. Template karaokeWord vs karaokeBox

#### karaokeWord (existing):
- Background color langsung pada text element
- Fade animation dengan opacity
- Single text element per kata

#### karaokeBox (new):
- **Separate box elements** di belakang text
- **Pop animation** dengan scale transformation
- **Flexible positioning** menyesuaikan width kata
- **Clean text rendering** tanpa background

## Features KaraokeBox Template

### 1. Rendermode Detection
```javascript
if (pw?.renderMode === 'flexibleBox') {
  return renderFlexibleBoxText(...);
}
```

### 2. Separate Element Strategy
- **Box elements**: `<View>` dengan styling background
- **Text elements**: `<Text>` clean tanpa background
- **Layering**: Box di belakang, text di depan

### 3. Pop Animation
- **Scale phases**: `scaleFrom → scaleTo → scaleBack`
- **Timing**: Pre-window (scale up) → Active (scale adjust) → Post-window (scale down)
- **Easing**: Custom easeInOut function untuk smooth transitions

### 4. Flexible Positioning
- **Dynamic width**: Based on word length `(w.text?.length || 3) * 1.2`
- **Responsive positioning**: Percentage-based left positioning
- **Height adaptation**: Based on fontSize `baseStyle.fontSize * 1.4`

### 5. Token Color System
- Menggunakan `resolveTokenColor()` untuk color tokens
- Support `$main`, `$second`, `$third`, `$fourth`, `$font`, `$stroke`
- Opacity support dengan `@0.85` syntax

## Configuration Options

### Template Preset
```javascript
karaokeBox: {
  fontFamily: 'System', fontWeight: '700', fontSize: 20,
  fontColor: '#FFFFFF', strokeWidth: 2, strokeColor: '#1B5E20',
  backgroundColor: 'transparent', textAlign: 'center',
  mainColor: '#00E676', secondColor: '#FF6B35', 
  thirdColor: '#4ECDC4', fourthColor: '#FFE66D',
  window: { pre: 0.1, post: 0.1 },
}
```

### Per-word Configuration
```javascript
karaokeBox: {
  enabled: true,
  renderMode: 'flexibleBox', // Key flag
  window: { pre: 0.1, post: 0.1 },
  style: {
    // Text styles
    color: '$font',
    backgroundColor: 'transparent',
    dimOpacity: 0.4,
    // Box-specific styles
    boxBackgroundColor: '$second@0.85',
    boxBorderRadius: 12,
    boxPaddingHorizontal: 8,
    boxPaddingVertical: 4,
    boxShadowColor: '$second@0.3',
    boxShadowRadius: 8,
  },
  animation: { 
    type: 'pop', 
    inMs: 150, outMs: 120, 
    easing: 'easeInOut',
    scaleFrom: 0.8, scaleTo: 1.05, scaleBack: 1.0 
  },
}
```

## How to Use

1. **Apply template** di editor:
   ```javascript
   const config = applyTemplate('karaokeBox');
   ```

2. **Per-word highlight akan otomatis aktif** dengan box rendering

3. **Window adjustment** mengatur timing buffer (0.1s sebelum/sesudah kata)

4. **Animation timing** dapat disesuaikan via `inMs`/`outMs`

## Key Differences from karaokeWord

| Aspect | karaokeWord | karaokeBox |
|--------|-------------|------------|
| **Rendering** | Text background | Separate box elements |
| **Animation** | Fade opacity | Pop scale |
| **Positioning** | Static | Dynamic flexible |
| **Layering** | Single layer | Multi-layer (box + text) |
| **Customization** | Limited to text style | Full box styling |

## Technical Implementation

### 1. Detection Logic
```javascript
// Check render mode in renderKaraokeText()
if (pw?.renderMode === 'flexibleBox') {
  return renderFlexibleBoxText(...);
}
```

### 2. Box Positioning Algorithm
```javascript
// Approximate positioning based on word index and length
left: `${(i / words.length) * 80 + 10}%`,
width: `${Math.max(15, (w.text?.length || 3) * 1.2)}%`,
```

### 3. Animation Phases
```javascript
if (adjustedTime < w.start) {
  // Pre-window: scale up + fade in
} else if (adjustedTime <= w.end) {
  // Active: maintain scale
} else {
  // Post-window: scale down + fade out
}
```

## Benefits

1. **Visual separation**: Box dan text terpisah untuk styling lebih fleksibel
2. **Smooth animations**: Pop effect lebih engaging dari fade
3. **Better readability**: Text tidak terganggu background
4. **Responsive design**: Box menyesuaikan ukuran kata
5. **Enhanced customization**: Lebih banyak styling options

Template ini memberikan pengalaman karaoke yang lebih dynamic dan engaging dengan kontrol penuh atas tampilan box highlight!