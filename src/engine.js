export class GameEngine {
    constructor(songData, audioManager) {
        this.songData = songData;
        this.audio = audioManager;
        
        this.notes = [...songData.notes].sort((a, b) => a.t - b.t);
        this.activeNotes = [];
        this.hitNotes = [];
        
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        
        this.stats = {
            perfect: 0,
            good: 0,
            bad: 0,
            miss: 0
        };
        
        this.isPlaying = false;
        this.isPaused = false;
        this.isComplete = false;
        this.onJudgment = null; // callback(judgmentResult) when a note is judged
        
        this.noteIndex = 0;
        this.approachTime = 2.0; // Notes take 2 seconds to reach hit line
        this.hitWindow = {
            perfect: 0.04,  // ±40ms
            good: 0.09,     // ±90ms
            bad: 0.15       // ±150ms
        };
        
        this.lanes = 4; // up, down, left, right
        this.lanes = 4; // lane order: left, up, down, right
        this.maxPossibleScore = this.calculateMaxScore();
    }

    calculateMaxScore() {
        return this.notes.length * 300; // All perfects
    }

    start() {
        this.isPlaying = true;
        this.isPaused = false;
        console.log('Game started with', this.notes.length, 'notes');
    }

    togglePause() {
        if (this.isPaused) {
            this.audio.resume();
            this.isPaused = false;
        } else {
            this.audio.pause();
            this.isPaused = true;
        }
    }

    update(currentTime) {
        if (this.isPaused) return;

        // Spawn notes that should be visible
        while (this.noteIndex < this.notes.length) {
            const note = this.notes[this.noteIndex];
            const spawnTime = note.t - this.approachTime;
            
            if (currentTime >= spawnTime) {
                this.activeNotes.push({
                    ...note,
                    id: this.noteIndex,
                    hit: false
                });
                this.noteIndex++;
            } else {
                break;
            }
        }

        // Check for missed notes and remove passed notes
        this.activeNotes = this.activeNotes.filter(note => {
            if (note.hit) return false;
            
            const timeDiff = currentTime - note.t;
            if (timeDiff > this.hitWindow.bad) {
                // Missed note
                this.registerHit('MISS', note);
                return false;
            }
            
            return true;
        });

        // Check if song is complete
        if (!this.audio.isPlaying && this.noteIndex >= this.notes.length && this.activeNotes.length === 0) {
            this.isPlaying = false;
            this.isComplete = true;
        }
    }

    handleInput(lane, inputTime) {
        if (this.isPaused || !this.isPlaying) return null;

        // Find the closest note in the lane that hasn't been hit
        let closestNote = null;
        let closestDiff = Infinity;

        for (const note of this.activeNotes) {
            if (note.hit || note.lane !== lane) continue;
            
            const diff = Math.abs(inputTime - note.t);
            if (diff < closestDiff && diff <= this.hitWindow.bad) {
                closestDiff = diff;
                closestNote = note;
            }
        }

        if (closestNote) {
            const judgment = this.judgeHit(closestDiff);
            closestNote.hit = true;
            this.registerHit(judgment, closestNote);
            
            return {
                judgment,
                score: this.getScoreForJudgment(judgment),
                combo: this.combo
            };
        }

        return null;
    }

    judgeHit(timeDiff) {
        if (timeDiff <= this.hitWindow.perfect) return 'PERFECT';
        if (timeDiff <= this.hitWindow.good) return 'GOOD';
        if (timeDiff <= this.hitWindow.bad) return 'BAD';
        return 'MISS';
    }

    getScoreForJudgment(judgment) {
        const scores = {
            'PERFECT': 300,
            'GOOD': 100,
            'BAD': 30,
            'MISS': 0
        };
        return scores[judgment] || 0;
    }

    registerHit(judgment, note) {
        const points = this.getScoreForJudgment(judgment);
        this.score += points;
        
        this.stats[judgment.toLowerCase()]++;
        
        if (judgment !== 'MISS' && judgment !== 'BAD') {
            this.combo++;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
        } else {
            this.combo = 0;
        }

        this.hitNotes.push({
            note,
            judgment,
            points
        });
        // Notify any listener about the judgment (includes MISS)
        if (typeof this.onJudgment === 'function') {
            try {
                this.onJudgment({ judgment, points, combo: this.combo, note });
            } catch (e) {
                console.error('onJudgment callback error:', e);
            }
        }
    }

    getRenderData() {
        return {
            activeNotes: this.activeNotes,
            lanes: this.lanes,
            approachTime: this.approachTime
        };
    }

    getResults() {
        const totalNotes = this.notes.length;
        const accuracy = totalNotes > 0 
            ? ((this.stats.perfect * 100 + this.stats.good * 50 + this.stats.bad * 25) / totalNotes)
            : 0;

        return {
            score: this.score,
            maxCombo: this.maxCombo,
            accuracy,
            stats: this.stats,
            totalNotes
        };
    }
}
