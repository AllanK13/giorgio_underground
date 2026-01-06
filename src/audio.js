export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.audioBuffer = null;
        this.sourceNode = null;
        this.gainNode = null;
        this.startTime = 0;
        this.pauseTime = 0;
        this.isPaused = false;
        this.offset = 0; // Audio calibration offset in milliseconds
        this.isPlaying = false;
    }

    async prime() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Resume context if suspended (browser autoplay policy)
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }
            // Create a gain node for volume control
            this.gainNode = this.audioContext.createGain();
            this.gainNode.gain.setValueAtTime(1, this.audioContext.currentTime);
            this.gainNode.connect(this.audioContext.destination);
            
            console.log('Audio context created:', this.audioContext.state);
        }
    }

    async loadSong(audioPath) {
        await this.prime();
        
        try {
            console.log('Loading audio from:', audioPath);
            const response = await fetch(audioPath);
            const arrayBuffer = await response.arrayBuffer();
            this.audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            console.log('Audio loaded successfully, duration:', this.audioBuffer.duration);
        } catch (error) {
            console.error('Failed to load audio:', error);
            throw error;
        }
    }

    play(offset = 0) {
        if (!this.audioBuffer || !this.audioContext) {
            console.error('Cannot play: audio not loaded');
            return;
        }

        this.stop();

        this.sourceNode = this.audioContext.createBufferSource();
        this.sourceNode.buffer = this.audioBuffer;
        // connect via gain node if available
        if (this.gainNode) {
            this.sourceNode.connect(this.gainNode);
        } else {
            this.sourceNode.connect(this.audioContext.destination);
        }
        
        this.startTime = this.audioContext.currentTime - offset;
        this.sourceNode.start(0, offset);
        this.isPlaying = true;
        this.isPaused = false;

        console.log('Playback started at offset:', offset);

        // Handle end of song
        this.sourceNode.onended = () => {
            if (this.isPlaying) {
                this.isPlaying = false;
                console.log('Playback ended');
            }
        };
    }

    setVolume(value) {
        // value expected in 0.0 - 1.0
        if (!this.audioContext) {
            // store as desired gain; when prime() runs it'll be applied
            if (!this.gainNode) {
                return;
            }
        }
        if (this.gainNode) {
            this.gainNode.gain.setValueAtTime(value, this.audioContext.currentTime);
        }
    }

    getVolume() {
        return this.gainNode ? this.gainNode.gain.value : 1;
    }

    pause() {
        if (this.isPlaying && !this.isPaused) {
            this.pauseTime = this.getCurrentTime();
            this.stop();
            this.isPaused = true;
            console.log('Paused at:', this.pauseTime);
        }
    }

    resume() {
        if (this.isPaused) {
            this.play(this.pauseTime);
            this.isPaused = false;
            console.log('Resumed from:', this.pauseTime);
        }
    }

    stop() {
        if (this.sourceNode) {
            try {
                this.sourceNode.stop();
            } catch (e) {
                // Already stopped
            }
            this.sourceNode.disconnect();
            this.sourceNode = null;
        }
        this.isPlaying = false;
    }

    getCurrentTime() {
        if (!this.audioContext) return 0;
        
        if (this.isPaused) {
            return this.pauseTime;
        }
        
        if (this.isPlaying && this.sourceNode) {
            return this.audioContext.currentTime - this.startTime;
        }
        
        return 0;
    }

    getDuration() {
        return this.audioBuffer ? this.audioBuffer.duration : 0;
    }

    setOffset(offsetMs) {
        this.offset = offsetMs;
    }

    getOffset() {
        return this.offset;
    }

    // Convert audio time to game time (accounting for offset)
    audioToGameTime(audioTime) {
        return audioTime + (this.offset / 1000);
    }

    // Convert game time to audio time
    gameToAudioTime(gameTime) {
        return gameTime - (this.offset / 1000);
    }
}
