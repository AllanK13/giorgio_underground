export class DataManager {
    constructor() {
        this.songs = [];
        this.loadSongManifest();
    }

    async loadSongManifest() {
        // For now, define songs in code
        // Later this can load from a manifest.json file
        this.songs = [
            {
                id: 'sample',
                title: 'Sample Song',
                artist: 'Demo Artist',
                audioFile: 'assets/audio/sample.mp3',
                mapFile: 'assets/maps/sample.json',
                difficulty: 1
            }
        ];
    }

    async getSongList() {
        return this.songs;
    }

    async loadSong(songId) {
        const song = this.songs.find(s => s.id === songId);
        if (!song) {
            throw new Error(`Song not found: ${songId}`);
        }

        try {
            // Load note map
            const response = await fetch(song.mapFile);
            if (!response.ok) {
                throw new Error(`Failed to load map: ${response.statusText}`);
            }
            const mapData = await response.json();
            
            return {
                ...song,
                notes: mapData.notes || []
            };
        } catch (error) {
            console.error('Error loading song:', error);
            // Return song with empty notes as fallback
            return {
                ...song,
                notes: []
            };
        }
    }

    // Helper to generate notes for testing
    generateTestNotes(duration = 30, density = 2) {
        const notes = [];
        const lanes = 4;
        
        for (let t = 2; t < duration; t += 1 / density) {
            notes.push({
                t: t,
                lane: Math.floor(Math.random() * lanes),
                type: 'tap'
            });
        }
        
        return notes.sort((a, b) => a.t - b.t);
    }
}
