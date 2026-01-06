# Audio Files Placeholder

This directory is where your song audio files should be placed.

## Supported Formats

- MP3 (recommended for broad compatibility)
- OGG (better quality, smaller file size)
- WAV (lossless but large files)

## Adding Audio

1. Place your audio files here with descriptive names (e.g., `mysong.mp3`)
2. Update the song entry in `src/data.js` to reference your audio file
3. Create a corresponding note map in `assets/maps/`

## Placeholder Note

**The game currently references `sample.mp3` which doesn't exist yet.**

You have two options:

### Option 1: Add your own audio file
- Name it `sample.mp3` and place it here
- Or rename it and update `src/data.js` accordingly

### Option 2: Test without audio (for development)
The game will show errors in the console but you can still test the UI and note spawning logic.

## Finding Music

Make sure you have the rights to use any music you add to the game:
- Use royalty-free music from sites like:
  - Free Music Archive
  - Incompetech
  - YouTube Audio Library
- Use your own original compositions
- Get proper licensing for copyrighted music
