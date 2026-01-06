export class InputManager {
    constructor(audioManager) {
        this.audio = audioManager;
        this.keyMap = {
            // New lane order: 0=left, 1=up, 2=down, 3=right
            'ArrowLeft': 0,
            'ArrowUp': 1,
            'ArrowDown': 2,
            'ArrowRight': 3
        };
        
        this.onKeyPress = null;
        this.pressedKeys = new Set();
        
        this.setupListeners();
    }

    setupListeners() {
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Touch support for mobile
        const canvas = document.getElementById('gameCanvas');
        if (canvas) {
            canvas.addEventListener('touchstart', (e) => this.handleTouch(e));
        }
    }

    handleKeyDown(e) {
        if (this.keyMap.hasOwnProperty(e.key)) {
            e.preventDefault();
            
            // Prevent key repeat
            if (this.pressedKeys.has(e.key)) return;
            this.pressedKeys.add(e.key);
            
            const lane = this.keyMap[e.key];
            const inputTime = this.audio.getCurrentTime();
            
            if (this.onKeyPress) {
                this.onKeyPress(lane, inputTime);
            }
            
            // Visual feedback
            this.visualFeedback(lane);
        }
    }

    handleKeyUp(e) {
        if (this.keyMap.hasOwnProperty(e.key)) {
            this.pressedKeys.delete(e.key);
        }
    }

    handleTouch(e) {
        e.preventDefault();
        const canvas = document.getElementById('gameCanvas');
        const rect = canvas.getBoundingClientRect();
        
        for (const touch of e.touches) {
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            
            // Divide screen into 4 vertical lanes
            const laneWidth = canvas.width / 4;
            const lane = Math.floor(x / laneWidth);
            
            if (lane >= 0 && lane < 4) {
                const inputTime = this.audio.getCurrentTime();
                if (this.onKeyPress) {
                    this.onKeyPress(lane, inputTime);
                }
                this.visualFeedback(lane);
            }
        }
    }

    visualFeedback(lane) {
        // Add a brief visual pulse effect to the lane
        // This could be enhanced with renderer integration
        console.log('Lane', lane, 'pressed');
    }

    destroy() {
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
    }
}
