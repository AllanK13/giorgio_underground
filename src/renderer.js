export class Renderer {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        
        this.laneWidth = 100;
        this.noteHeight = 80;
        this.hitLineY = height * 0.8; // Hit line at 80% down the screen
        
        this.colors = {
            // lane order: left, up, down, right
            lanes: ['#9b59ff', '#00fff0', '#ff2d95', '#ffd400'], // left, up, down, right (neon)
            hitLine: '#ff2d95',
            background: '#0b0221'
        };
        
        this.arrowSymbols = ['←', '↑', '↓', '→'];
        this.feedbacks = []; // {text, lane, start, life}
    }

    updateDimensions(width, height) {
        this.width = width;
        this.height = height;
        this.hitLineY = height * 0.8;
    }

    clear() {
        // Gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0a0a0a');
        gradient.addColorStop(1, '#1a1a2e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    render(renderData, currentTime) {
        const { activeNotes, lanes, approachTime } = renderData;
        
        // Draw lanes
        this.drawLanes(lanes);
        
        // Draw hit line
        this.drawHitLine(lanes);
        
        // Draw notes
        for (const note of activeNotes) {
            this.drawNote(note, currentTime, approachTime);
        }
        
        // Draw lane indicators at hit line
        this.drawLaneIndicators(lanes);

        // Draw feedbacks (judgments) above the hit boxes
        this.drawFeedbacks();
    }

    addFeedback(text, lane) {
        this.feedbacks.push({ text, lane, start: performance.now(), life: 700 });
    }

    drawFeedbacks() {
        const now = performance.now();
        const totalWidth = 4 * this.laneWidth;
        const startX = (this.width - totalWidth) / 2;

        // Iterate and draw, remove expired
        this.feedbacks = this.feedbacks.filter(fb => {
            const t = (now - fb.start) / fb.life;
            if (t >= 1) return false;

            const x = startX + fb.lane * this.laneWidth + this.laneWidth / 2;
            const y = this.hitLineY - (t * 80); // float upward

            // Fade and scale
            const alpha = 1 - t;
            const scale = 1 + (t * 0.4);

            this.ctx.save();
            // Glow color depending on judgment text
            let color = '#ffffff';
            if (/PERFECT|PERF/i.test(fb.text)) color = '#00ff88';
            else if (/GOOD/i.test(fb.text)) color = '#ffd400';
            else if (/BAD/i.test(fb.text)) color = '#ff8c42';
            else if (/MISS|MISSED/i.test(fb.text)) color = '#ff4466';

            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = color;
            this.ctx.font = `${Math.floor(28 * scale)}px ${'Share Tech Mono'}, monospace`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.shadowBlur = 18 * alpha;
            this.ctx.shadowColor = color;
            this.ctx.fillText(fb.text, x, y);
            this.ctx.restore();

            return true;
        });
    }

    drawLanes(laneCount) {
        const totalWidth = laneCount * this.laneWidth;
        const startX = (this.width - totalWidth) / 2;
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 2;
        
        for (let i = 0; i <= laneCount; i++) {
            const x = startX + i * this.laneWidth;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
    }

    drawHitLine(laneCount) {
        const totalWidth = laneCount * this.laneWidth;
        const startX = (this.width - totalWidth) / 2;
        const endX = startX + totalWidth;
        
        this.ctx.strokeStyle = this.colors.hitLine;
        this.ctx.lineWidth = 4;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = this.colors.hitLine;
        
        this.ctx.beginPath();
        this.ctx.moveTo(startX, this.hitLineY);
        this.ctx.lineTo(endX, this.hitLineY);
        this.ctx.stroke();
        
        this.ctx.shadowBlur = 0;
    }

    drawNote(note, currentTime, approachTime) {
        const totalWidth = 4 * this.laneWidth;
        const startX = (this.width - totalWidth) / 2;
        
        // Calculate position based on time
        const timeDiff = note.t - currentTime;
        const progress = 1 - (timeDiff / approachTime);
        const y = this.hitLineY * progress;
        
        const x = startX + note.lane * this.laneWidth + this.laneWidth / 2;
        
        // Draw note
        const size = this.noteHeight * 0.6;
        this.ctx.save();
        
        // Glow effect
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = this.colors.lanes[note.lane];
        
        // Note body
        this.ctx.fillStyle = this.colors.lanes[note.lane];
        this.ctx.globalAlpha = 0.8;
        this.ctx.fillRect(x - size / 2, y - size / 2, size, size);
        
        // Arrow symbol
        this.ctx.shadowBlur = 0;
        this.ctx.fillStyle = '#000000';
        this.ctx.globalAlpha = 1;
        this.ctx.font = 'bold 40px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(this.arrowSymbols[note.lane], x, y);
        
        this.ctx.restore();
    }

    drawLaneIndicators(laneCount) {
        const totalWidth = laneCount * this.laneWidth;
        const startX = (this.width - totalWidth) / 2;
        
        for (let i = 0; i < laneCount; i++) {
            const x = startX + i * this.laneWidth + this.laneWidth / 2;
            const y = this.hitLineY;
            
            // Outline indicator
            this.ctx.strokeStyle = this.colors.lanes[i];
            this.ctx.lineWidth = 3;
            this.ctx.globalAlpha = 0.3;
            
            const size = this.noteHeight * 0.6;
            this.ctx.strokeRect(x - size / 2, y - size / 2, size, size);
            
            // Arrow symbol
            this.ctx.fillStyle = this.colors.lanes[i];
            this.ctx.globalAlpha = 0.2;
            this.ctx.font = 'bold 40px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(this.arrowSymbols[i], x, y);
            
            this.ctx.globalAlpha = 1;
        }
    }
}
