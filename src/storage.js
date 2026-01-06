export class StorageManager {
    constructor() {
        this.storagePrefix = 'giorgio_';
    }

    async getPlayerData() {
        const data = localStorage.getItem(this.storagePrefix + 'player');
        if (data) {
            return JSON.parse(data);
        }
        
        // Default player data
        return {
            fans: 0,
            totalScore: 0,
            gamesPlayed: 0,
            calibrationOffset: 0,
            volume: 1
        };
    }

    async savePlayerData(playerData) {
        localStorage.setItem(
            this.storagePrefix + 'player',
            JSON.stringify(playerData)
        );
    }

    async getSongStats(songId) {
        const key = this.storagePrefix + 'song_' + songId;
        const data = localStorage.getItem(key);
        
        if (data) {
            return JSON.parse(data);
        }
        
        return null;
    }

    async saveSongStats(songId, newStats) {
        const key = this.storagePrefix + 'song_' + songId;
        const existing = await this.getSongStats(songId);
        
        // Keep the best stats
        const updated = {
            bestScore: Math.max(existing?.bestScore || 0, newStats.score),
            bestCombo: Math.max(existing?.bestCombo || 0, newStats.combo),
            bestAccuracy: Math.max(existing?.bestAccuracy || 0, newStats.accuracy),
            fans: Math.max(existing?.fans || 0, newStats.fans),
            playCount: (existing?.playCount || 0) + 1,
            lastPlayed: new Date().toISOString()
        };
        
        localStorage.setItem(key, JSON.stringify(updated));
        return updated;
    }

    async getAllSongStats() {
        const stats = {};
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.storagePrefix + 'song_')) {
                const songId = key.replace(this.storagePrefix + 'song_', '');
                stats[songId] = JSON.parse(localStorage.getItem(key));
            }
        }
        
        return stats;
    }

    async saveCalibration(offsetMs) {
        const playerData = await this.getPlayerData();
        playerData.calibrationOffset = offsetMs;
        await this.savePlayerData(playerData);
    }

    async getCalibration() {
        const playerData = await this.getPlayerData();
        return playerData.calibrationOffset || 0;
    }

    async clearAllData() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.storagePrefix)) {
                keys.push(key);
            }
        }
        
        keys.forEach(key => localStorage.removeItem(key));
    }
}
