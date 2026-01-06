import { AudioManager } from './audio.js';
import { GameEngine } from './engine.js';
import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { DataManager } from './data.js';
import { StorageManager } from './storage.js';

class Game {
    constructor() {
        this.audio = new AudioManager();
        this.storage = new StorageManager();
        this.data = new DataManager();
        this.engine = null;
        this.renderer = null;
        this.input = null;
        
        this.currentSong = null;
        this.currentScreen = 'startScreen';
        
        this.init();
    }

    async init() {
        console.log('Initializing game...');
        
        // Load player data
        this.playerData = await this.storage.getPlayerData();
        
        // Setup UI
        this.setupUI();
        this.updatePlayerStats();
        
        // Load song list
        await this.loadSongList();
        
        // Setup event listeners
        this.setupEventListeners();

        // Initialize volume UI and behavior
        const volumeSlider = document.getElementById('volumeSlider');
        const volumeValue = document.getElementById('volumeValue');
        if (volumeSlider && volumeValue) {
            const initial = Math.round((this.playerData.volume ?? 1) * 100);
            volumeSlider.value = initial;
            volumeValue.textContent = initial;
            volumeSlider.addEventListener('input', (e) => {
                const v = parseInt(e.target.value, 10);
                volumeValue.textContent = v;
                const vol = v / 100;
                // Apply immediately if audio context is ready
                try {
                    this.audio.setVolume(vol);
                } catch (err) {
                    // audio may not be primed yet; ignore
                }
                this.playerData.volume = vol;
                this.storage.savePlayerData(this.playerData);
            });
        }
        
        console.log('Game initialized');
    }

    setupUI() {
        this.screens = {
            start: document.getElementById('startScreen'),
            game: document.getElementById('gameScreen'),
            results: document.getElementById('resultsScreen'),
            calibration: document.getElementById('calibrationScreen'),
            loading: document.getElementById('loadingScreen')
        };

        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Set canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        if (this.renderer) {
            this.renderer.updateDimensions(this.canvas.width, this.canvas.height);
        }
    }

    setupEventListeners() {
        // Song selection
        document.getElementById('songList').addEventListener('click', (e) => {
            const songItem = e.target.closest('.song-item');
            if (songItem) {
                const songId = songItem.dataset.songId;
                this.startGame(songId);
            }
        });

        // Calibration
        document.getElementById('calibrateBtn').addEventListener('click', () => {
            this.showScreen('calibration');
        });

        document.getElementById('offsetSlider').addEventListener('input', (e) => {
            const offset = parseInt(e.target.value);
            document.getElementById('offsetValue').textContent = offset;
            this.audio.setOffset(offset);
        });

        document.getElementById('saveCalibrationBtn').addEventListener('click', () => {
            const offset = parseInt(document.getElementById('offsetSlider').value);
            this.storage.saveCalibration(offset);
            this.showScreen('start');
        });

        document.getElementById('testCalibrationBtn').addEventListener('click', () => {
            // Simple beep test could be added here
            alert('Play a song to test the calibration!');
        });

        // Results screen
        document.getElementById('backToMenuBtn').addEventListener('click', () => {
            this.showScreen('start');
            this.updatePlayerStats();
        });

        // Pause button
        document.getElementById('pauseBtn').addEventListener('click', () => {
            if (this.engine) {
                this.engine.togglePause();
            }
        });
    }

    async loadSongList() {
        const songs = await this.data.getSongList();
        const songListEl = document.getElementById('songList');
        songListEl.innerHTML = '';

        for (const song of songs) {
            const stats = await this.storage.getSongStats(song.id);
            const songEl = document.createElement('div');
            songEl.className = 'song-item';
            songEl.dataset.songId = song.id;
            const diffLabel = (d) => {
                // Render difficulty as stars (1-4). Fallback to a dash if unknown.
                if (!d) return '—';
                const maxStars = 4;
                const count = Math.max(1, Math.min(maxStars, Math.floor(d)));
                return '★'.repeat(count);
            };

            songEl.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <div>
                        <h3 style="margin-bottom:4px;">${song.title}</h3>
                        <p style="opacity: 0.7; margin-top:0;">${song.artist || 'Unknown Artist'}</p>
                    </div>
                    <div>
                        <span class="difficulty-badge">${diffLabel(song.difficulty)}</span>
                    </div>
                </div>
                <div class="song-stats">
                    <span>Best: ${stats?.bestScore || 0}</span>
                    <span>Combo: ${stats?.bestCombo || 0}</span>
                    <span>Fans: ${stats?.fans || 0}</span>
                </div>
            `;
            
            songListEl.appendChild(songEl);
        }
    }

    async startGame(songId) {
        console.log('Starting game for song:', songId);
        this.showScreen('loading');

        try {
            // Prime audio context on first interaction
            await this.audio.prime();
            // Apply saved volume (if any)
            try {
                this.audio.setVolume(this.playerData.volume ?? 1);
            } catch (e) {
                // ignore if audio not ready
            }
            
            // Load song data
            const songData = await this.data.loadSong(songId);
            this.currentSong = songData;

            // Load and decode audio
            document.getElementById('loadingText').textContent = 'Loading audio...';
            await this.audio.loadSong(songData.audioFile);

            // Initialize game components
            this.engine = new GameEngine(songData, this.audio);
            this.renderer = new Renderer(this.ctx, this.canvas.width, this.canvas.height);
            this.input = new InputManager(this.audio);

            // Route judgments (including auto-misses) to per-lane renderer feedback
            this.engine.onJudgment = (result) => {
                if (result && result.judgment) {
                    const label = result.judgment === 'MISS' ? 'MISSED!' : result.judgment;
                    // If renderer is present, show feedback above the lane
                    if (this.renderer && typeof this.renderer.addFeedback === 'function') {
                        const lane = result.note?.lane ?? 0;
                        this.renderer.addFeedback(label, lane);
                    } else {
                        this.showHitFeedback({ judgment: label, score: result.points, combo: result.combo });
                    }
                }
            };

            // Setup input callbacks
            // Delegate input handling to engine; engine will emit judgments
            this.input.onKeyPress = (lane, time) => {
                this.engine.handleInput(lane, time);
            };

            // Start game
            this.showScreen('game');
            this.audio.play();
            this.engine.start();
            this.gameLoop();

        } catch (error) {
            console.error('Failed to start game:', error);
            alert('Failed to load song. Check console for details.');
            this.showScreen('start');
        }
    }

    gameLoop() {
        if (!this.engine || !this.engine.isPlaying) {
            if (this.engine && this.engine.isComplete) {
                this.showResults();
            }
            return;
        }

        // Update game state
        const currentTime = this.audio.getCurrentTime();
        this.engine.update(currentTime);

        // Render
        this.renderer.clear();
        const renderData = this.engine.getRenderData();
        this.renderer.render(renderData, currentTime);

        // Update UI
        this.updateGameUI();

        // Continue loop
        requestAnimationFrame(() => this.gameLoop());
    }

    updateGameUI() {
        document.getElementById('currentScore').textContent = this.engine.score;
        document.getElementById('currentCombo').textContent = this.engine.combo;
    }

    showHitFeedback(result) {
        const feedbackEl = document.getElementById('hitFeedback');
        feedbackEl.textContent = result.judgment;
        feedbackEl.style.color = this.getJudgmentColor(result.judgment);
        
        // Trigger animation
        feedbackEl.style.animation = 'none';
        setTimeout(() => {
            feedbackEl.style.animation = 'fadeOut 0.5s forwards';
        }, 10);
    }

    getJudgmentColor(judgment) {
        const colors = {
            'PERFECT': '#00ff00',
            'GOOD': '#ffff00',
            'BAD': '#ff9900',
            'MISS': '#ff0000'
        };
        return colors[judgment] || '#fff';
    }

    async showResults() {
        const results = this.engine.getResults();
        
        // Calculate fans earned
        const fansEarned = this.calculateFansEarned(results);
        
        // Update player data
        this.playerData.fans += fansEarned;
        this.playerData.totalScore += results.score;
        
        // Save song stats
        await this.storage.saveSongStats(this.currentSong.id, {
            score: results.score,
            combo: results.maxCombo,
            accuracy: results.accuracy,
            fans: fansEarned
        });
        
        // Save player data
        await this.storage.savePlayerData(this.playerData);
        
        // Display results
        document.getElementById('finalScore').textContent = results.score;
        document.getElementById('finalCombo').textContent = results.maxCombo;
        document.getElementById('finalAccuracy').textContent = results.accuracy.toFixed(1) + '%';
        document.getElementById('finalPerfect').textContent = results.stats.perfect || 0;
        document.getElementById('finalGood').textContent = results.stats.good || 0;
        document.getElementById('finalBad').textContent = results.stats.bad || 0;
        document.getElementById('finalMiss').textContent = results.stats.miss || 0;
        document.getElementById('fansEarned').textContent = fansEarned;
        document.getElementById('grade').textContent = this.calculateGrade(results.accuracy);
        
        this.showScreen('results');
        
        // Check for end game condition
        if (this.playerData.fans >= 10000) {
            setTimeout(() => {
                alert('🎉 Congratulations! You\'ve reached 10,000 fans and completed the game!');
            }, 500);
        }
    }

    calculateFansEarned(results) {
        const baseMultiplier = 50;
        const scoreRatio = Math.min(results.score / this.engine.maxPossibleScore, 1);
        const comboBonus = Math.floor(results.maxCombo / 10);
        return Math.floor(scoreRatio * baseMultiplier) + comboBonus;
    }

    calculateGrade(accuracy) {
        if (accuracy >= 95) return 'S';
        if (accuracy >= 90) return 'A';
        if (accuracy >= 80) return 'B';
        if (accuracy >= 70) return 'C';
        if (accuracy >= 60) return 'D';
        return 'F';
    }

    updatePlayerStats() {
        document.getElementById('totalFans').textContent = this.playerData.fans;
        const level = Math.floor(this.playerData.fans / 500) + 1;
        document.getElementById('playerLevel').textContent = level;
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });
        
        const screenMap = {
            'start': this.screens.start,
            'game': this.screens.game,
            'results': this.screens.results,
            'calibration': this.screens.calibration,
            'loading': this.screens.loading
        };
        
        if (screenMap[screenName]) {
            screenMap[screenName].classList.add('active');
            this.currentScreen = screenName;
        }
    }
}

// Start the game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
