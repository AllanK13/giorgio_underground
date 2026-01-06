# Giorgio Underground - Rhythm Game

A browser-based rhythm game inspired by Guitar Hero, using arrow keys (↑ ↓ ← →) as controls.

## Features

- ✨ Sample-accurate Web Audio API timing
- 🎵 Custom song support with JSON note maps
- 🎯 Precision scoring: Perfect, Good, Bad, Miss
- 📊 Track high scores, combos, and accuracy per song
- 👥 XP/Fans progression system with end-game goal
- 🎨 Canvas-based rendering with smooth animations
- ⚙️ Audio calibration for timing adjustment
- 📱 Touch support for mobile devices
- 💾 Local storage persistence

## How to Play

1. **Start the game**: Open `index.html` in a modern browser (Chrome, Firefox, Edge recommended)
2. **Select a song**: Click on a song from the menu
3. **Play**: Press the arrow keys (↑ ↓ ← →) when notes reach the hit line at the bottom
4. **Timing matters**:
   - **Perfect**: ±40ms → 300 points
   - **Good**: ±90ms → 100 points  
   - **Bad**: ±150ms → 30 points
   - **Miss**: > 150ms → 0 points, combo resets
5. **Earn fans**: Better scores earn more fans. Reach 10,000 fans to win!

## Project Structure

```
Giorgio Underground/
├── index.html              # Main HTML file
├── styles.css              # Game styling
├── src/
│   ├── main.js            # Game bootstrap and UI management
│   ├── audio.js           # Web Audio API wrapper
│   ├── engine.js          # Game logic, scoring, note management
│   ├── renderer.js        # Canvas rendering
│   ├── input.js           # Keyboard/touch input handling
│   ├── data.js            # Song data loading
│   └── storage.js         # localStorage persistence
├── assets/
│   ├── audio/             # Audio files (.mp3, .ogg)
│   └── maps/              # Song note maps (.json)
└── README.md
```

## Adding Your Own Songs

### 1. Add Audio File

Place your audio file in `assets/audio/` (MP3 or OGG format recommended):
```
assets/audio/mysong.mp3
```

### 2. Create Note Map

Create a JSON file in `assets/maps/` with this structure:

```json
{
  "title": "My Song",
  "artist": "Artist Name",
  "bpm": 128,
  "duration": 180,
  "notes": [
    { "t": 1.5, "lane": 0, "type": "tap" },
    { "t": 2.0, "lane": 2, "type": "tap" }
  ]
}
```

**Note properties:**
- `t`: Time in seconds from song start
- `lane`: 0 (up), 1 (down), 2 (left), 3 (right)
- `type`: "tap" (more types like "hold" can be added later)

Note: lane ordering is now: 0 = left, 1 = up, 2 = down, 3 = right

### 3. Register Song

Edit `src/data.js` and add your song to the `songs` array:

```javascript
{
    id: 'mysong',
    title: 'My Song',
    artist: 'Artist Name',
    audioFile: 'assets/audio/mysong.mp3',
    mapFile: 'assets/maps/mysong.json',
    difficulty: 2
}
```

## Creating Note Maps

**Manual method**: Listen to your song and note timestamps where beats occur, then create the JSON file.

**Recommended workflow**:
1. Use an audio editor (Audacity) to mark beats
2. Export markers to a text file
3. Convert to JSON format using a script or spreadsheet

**Future enhancement**: An in-game editor can be added to place notes while the song plays.

## Audio Calibration

If notes feel out of sync:
1. Click "Calibrate Audio" from the main menu
2. Adjust the offset slider (positive = notes appear later, negative = earlier)
3. Test with a song and adjust until timing feels right
4. Save calibration

## Development

This is a vanilla JavaScript project with no build step required. Simply:
1. Open `index.html` in your browser
2. For local testing, use a local web server to avoid CORS issues:
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Node.js
   npx serve
   ```
3. Open `http://localhost:8000` in your browser

## Browser Requirements

- Modern browser with ES6 modules support
- Web Audio API support (all modern browsers)
- Canvas 2D support
- localStorage support

## Gameplay Tips

- **Focus on timing**: Watch for notes reaching the hit line, not the distance
- **Build combos**: Consecutive hits increase your score multiplier
- **Practice mode**: Play songs multiple times to memorize patterns
- **Calibration**: If timing feels off, adjust audio offset in settings

## Scoring System

- **Base score**: 300 (Perfect) / 100 (Good) / 30 (Bad) / 0 (Miss)
- **Fans earned**: Based on score percentage × 50 + combo bonus
- **Grade**: S (95%+), A (90%+), B (80%+), C (70%+), D (60%+), F (<60%)
- **Win condition**: Accumulate 10,000 fans total across all songs

## Future Enhancements

- [ ] In-game note map editor
- [ ] Hold notes (long press)
- [ ] Slide notes (swipe)
- [ ] Multiple difficulty levels per song
- [ ] Online leaderboards
- [ ] Custom themes/skins
- [ ] More songs!

## Troubleshooting

**Audio won't play**: Browsers require user interaction before playing audio. Click anywhere on the page first.

**Notes feel delayed**: Adjust calibration offset in settings.

**Song not loading**: Check browser console for errors. Ensure file paths are correct.

**Performance issues**: Try reducing resolution or closing other browser tabs.

## Credits

Created as a rhythm game demo for "Giorgio Underground".

Enjoy the game! 🎵🎮
