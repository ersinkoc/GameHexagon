export class GameController {
    constructor(hexGrid, colorQueue, uiManager, effectsManager) {
        this.hexGrid = hexGrid;
        this.colorQueue = colorQueue;
        this.uiManager = uiManager;
        this.effectsManager = effectsManager;
        this.game = null; // Will be set by main game
        
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('hexagonHighScore') || '0');
        this.combo = 0;
        this.maxCombo = 0;
        this.stacksCleared = 0;
        
        this.gameTime = 300;
        this.placementTime = 21;
        this.currentPlacementTime = 21;
        
        this.gameState = 'menu';
        this.isPaused = false;
        this.difficulty = 'normal';
        
        this.difficultySettings = {
            easy: { gameTime: 420, placementTime: 25, gridSize: 5 },
            normal: { gameTime: 300, placementTime: 21, gridSize: 7 },
            hard: { gameTime: 180, placementTime: 15, gridSize: 9 }
        };
        
        this.setupEventListeners();
        this.hexGrid.onStackCleared = this.onStackCleared.bind(this);
    }
    
    setupEventListeners() {
        document.getElementById('play-btn').addEventListener('click', () => this.startGame());
        document.getElementById('play-again-btn').addEventListener('click', () => this.startGame());
        document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
        document.getElementById('pause-restart-btn').addEventListener('click', () => this.restartGame());
        document.getElementById('main-menu-btn').addEventListener('click', () => this.showMainMenu());
        document.getElementById('pause-menu-btn').addEventListener('click', () => this.showMainMenu());
        document.getElementById('difficulty-btn').addEventListener('click', () => this.cycleDifficulty());
        
        document.getElementById('sound-btn').addEventListener('click', () => {
            this.soundEnabled = !this.soundEnabled;
            this.updateSoundButton();
        });
    }
    
    cycleDifficulty() {
        const difficulties = ['easy', 'normal', 'hard'];
        const currentIndex = difficulties.indexOf(this.difficulty);
        this.difficulty = difficulties[(currentIndex + 1) % difficulties.length];
        document.getElementById('difficulty-text').textContent = this.difficulty.toUpperCase();
    }
    
    startGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.stacksCleared = 0;
        
        const settings = this.difficultySettings[this.difficulty];
        this.gameTime = settings.gameTime;
        this.placementTime = settings.placementTime;
        this.currentPlacementTime = settings.placementTime;
        
        this.hexGrid.reset();
        this.initializeBoard();
        
        this.uiManager.hideMenu();
        this.uiManager.hideGameOver();
        this.uiManager.updateScore(this.score);
        this.uiManager.updateHighScore(this.highScore);
        this.uiManager.updateTimer(this.gameTime);
        
        this.colorQueue.generateQueue();
        this.updateQueueDisplay();
        
        this.startGameTimer();
        this.startPlacementTimer();
    }
    
    initializeBoard() {
        const totalHexagons = this.hexGrid.hexagons.size;
        const initialPieces = Math.floor(totalHexagons * 0.35);
        const colors = Object.keys(this.hexGrid.colors);
        
        for (let i = 0; i < initialPieces; i++) {
            const emptyHex = this.hexGrid.getRandomEmptyHex();
            if (emptyHex) {
                const randomColor = colors[Math.floor(Math.random() * colors.length)];
                const layers = Math.floor(Math.random() * 3) + 1;
                
                for (let j = 0; j < layers; j++) {
                    this.hexGrid.addColorPiece(emptyHex.q, emptyHex.r, randomColor);
                }
            }
        }
    }
    
    startGameTimer() {
        this.gameTimerInterval = setInterval(() => {
            if (this.isPaused || this.gameState !== 'playing') return;
            
            this.gameTime--;
            this.uiManager.updateTimer(this.gameTime);
            
            if (this.gameTime <= 30) {
                document.getElementById('timer').classList.add('danger');
            } else if (this.gameTime <= 60) {
                document.getElementById('timer').classList.add('warning');
            }
            
            if (this.gameTime <= 0) {
                this.endGame();
            }
        }, 1000);
    }
    
    startPlacementTimer() {
        this.placementTimerInterval = setInterval(() => {
            if (this.isPaused || this.gameState !== 'playing') return;
            
            this.currentPlacementTime -= 0.1;
            this.uiManager.updatePlacementTimer(this.currentPlacementTime, this.placementTime);
            
            if (this.currentPlacementTime <= 0) {
                this.autoPlaceColors();
            }
        }, 100);
    }
    
    autoPlaceColors() {
        if (this.colorQueue.pieces.length > 0) {
            this.colorQueue.autoPlace(this.hexGrid);
            this.combo = 0;
            this.uiManager.hideCombo();
        }
        
        // Rain effect - drop 7-10 random colored hexagons
        this.rainRandomHexagons();
        
        // Also add surprise hexagons before new queue
        setTimeout(() => {
            this.addSurpriseHexagons();
        }, 1000);
        
        setTimeout(() => {
            this.colorQueue.generateQueue();
            this.updateQueueDisplay();
            this.resetPlacementTimer();
        }, 2000);
    }
    
    addSurpriseHexagons() {
        const colors = Object.keys(this.hexGrid.colors);
        const surpriseCount = 7; // Exactly 7 surprise hexagons
        
        // Show surprise notification
        if (this.effectsManager) {
            this.effectsManager.createFloatingText("SURPRISE!", 0, 2, 0, 0x00ffff);
        }
        
        for (let i = 0; i < surpriseCount; i++) {
            setTimeout(() => {
                const availableHex = this.hexGrid.getRandomAvailableHex();
                if (availableHex) {
                    const randomColor = colors[Math.floor(Math.random() * colors.length)];
                    const piece = this.hexGrid.addColorPiece(availableHex.q, availableHex.r, randomColor, false);
                    
                    // Add sparkle effect for surprise pieces
                    if (piece && this.effectsManager) {
                        const position = this.hexGrid.hexToPixel(availableHex.q, availableHex.r);
                        this.effectsManager.createStarBurst(position.x, 0.3, position.y, 0x00ffff);
                    }
                }
            }, i * 80); // Quick placement
        }
        
        // Show notification
        this.uiManager.showSurpriseNotification();
    }
    
    rainRandomHexagons() {
        const colors = Object.keys(this.hexGrid.colors);
        const rainCount = 7 + Math.floor(Math.random() * 4); // 7-10 pieces
        
        // Play rain sound effect if enabled
        if (this.soundEnabled && this.effectsManager) {
            this.effectsManager.createFloatingText("RAIN TIME!", 0, 3, 0, 0xffff00);
        }
        
        for (let i = 0; i < rainCount; i++) {
            setTimeout(() => {
                const availableHex = this.hexGrid.getRandomAvailableHex();
                if (availableHex) {
                    const randomColor = colors[Math.floor(Math.random() * colors.length)];
                    const piece = this.hexGrid.addColorPiece(availableHex.q, availableHex.r, randomColor, true); // true = isRainDrop
                    
                    // Add extra animation for rain effect
                    if (piece && this.effectsManager) {
                        const position = this.hexGrid.hexToPixel(availableHex.q, availableHex.r);
                        this.effectsManager.createRippleEffect(position.x, position.y, this.hexGrid.colors[randomColor]);
                        this.effectsManager.createStarBurst(position.x, 0.5, position.y, this.hexGrid.colors[randomColor]);
                    }
                }
            }, i * 100); // Stagger the rain drops
        }
        
        // Camera shake for dramatic effect
        if (this.effectsManager) {
            this.effectsManager.shakeCamera(0.3, 1000);
        }
    }
    
    resetPlacementTimer() {
        this.currentPlacementTime = this.placementTime;
        this.uiManager.updatePlacementTimer(this.currentPlacementTime, this.placementTime);
    }
    
    onColorPlaced(hex, color) {
        const piece = this.hexGrid.addColorPiece(hex.q, hex.r, color);
        
        if (piece) {
            this.score += 10;
            this.uiManager.updateScore(this.score);
            
            if (this.colorQueue.isEmpty()) {
                this.score += 50;
                this.colorQueue.generateQueue();
                this.updateQueueDisplay();
                this.resetPlacementTimer();
            }
            
            return true;
        }
        
        return false;
    }
    
    onStackCleared(color) {
        this.stacksCleared++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        
        const baseScore = 100;
        const comboMultiplier = Math.pow(1.5, this.combo - 1);
        const points = Math.floor(baseScore * comboMultiplier);
        
        this.score += points;
        this.uiManager.updateScore(this.score);
        
        if (this.combo > 1) {
            this.uiManager.showCombo(this.combo);
        }
        
        this.effectsManager.createExplosion(0, 2, 0, color);
        this.effectsManager.shakeCamera();
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('hexagonHighScore', this.highScore.toString());
            this.uiManager.updateHighScore(this.highScore);
        }
        
        clearTimeout(this.comboResetTimeout);
        this.comboResetTimeout = setTimeout(() => {
            this.combo = 0;
            this.uiManager.hideCombo();
        }, 3000);
    }
    
    updateQueueDisplay() {
        const container = document.getElementById('queue-container');
        container.innerHTML = '';
        
        this.colorQueue.pieces.forEach((piece, index) => {
            const div = document.createElement('div');
            div.className = 'queue-item';
            div.setAttribute('data-color', piece.color);
            div.setAttribute('data-index', index);
            
            // Create hexagon SVG with solid colors matching game EXACTLY
            const colors = {
                red: '#ff0000',      // Pure red
                blue: '#0088ff',     // Bright blue
                green: '#00ff00',    // Pure green
                yellow: '#ffff00',   // Pure bright yellow
                purple: '#cc00ff',   // Bright purple
                orange: '#ff5500'    // More reddish orange for distinction
            };
            
            const hexColor = colors[piece.color];
            
            div.innerHTML = `
                <svg width="80" height="80" viewBox="0 0 80 80">
                    <polygon points="40,10 64,22 64,58 40,70 16,58 16,22" 
                             fill="${hexColor}" 
                             stroke="rgba(0,0,0,0.3)" 
                             stroke-width="1"
                             opacity="0.9"/>
                </svg>
            `;
            
            container.appendChild(div);
        });
    }
    
    darkenColor(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent * 100);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return '#' + (0x1000000 + (R < 255 ? (R < 0 ? 0 : R) : 255) * 0x10000 +
            (G < 255 ? (G < 0 ? 0 : G) : 255) * 0x100 +
            (B < 255 ? (B < 0 ? 0 : B) : 255)).toString(16).slice(1);
    }
    
    getColorCSS(color, opacity = 1) {
        const colors = {
            red: `rgba(255, 68, 68, ${opacity})`,
            blue: `rgba(68, 68, 255, ${opacity})`,
            green: `rgba(68, 255, 68, ${opacity})`,
            yellow: `rgba(255, 255, 68, ${opacity})`,
            purple: `rgba(255, 68, 255, ${opacity})`,
            orange: `rgba(255, 136, 68, ${opacity})`
        };
        return colors[color] || `rgba(255, 255, 255, ${opacity})`;
    }
    
    togglePause() {
        if (this.gameState !== 'playing') return;
        
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.uiManager.showPauseScreen();
        } else {
            this.uiManager.hidePauseScreen();
        }
    }
    
    restartGame() {
        clearInterval(this.gameTimerInterval);
        clearInterval(this.placementTimerInterval);
        clearTimeout(this.comboResetTimeout);
        
        this.isPaused = false;
        this.uiManager.hidePauseScreen();
        this.startGame();
    }
    
    showMainMenu() {
        clearInterval(this.gameTimerInterval);
        clearInterval(this.placementTimerInterval);
        clearTimeout(this.comboResetTimeout);
        
        this.gameState = 'menu';
        this.isPaused = false;
        
        this.hexGrid.reset();
        this.colorQueue.clearQueue();
        
        this.uiManager.showMenu();
        this.uiManager.hidePauseScreen();
        this.uiManager.hideGameOver();
    }
    
    endGame() {
        clearInterval(this.gameTimerInterval);
        clearInterval(this.placementTimerInterval);
        clearTimeout(this.comboResetTimeout);
        
        this.gameState = 'gameover';
        
        // Reset cursor state
        document.body.classList.remove('dragging');
        
        const emptyHexagons = this.hexGrid.getEmptyHexagons().length;
        const totalHexagons = this.hexGrid.hexagons.size;
        const fillBonus = Math.floor((1 - emptyHexagons / totalHexagons) * 500);
        
        this.score += fillBonus;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('hexagonHighScore', this.highScore.toString());
        }
        
        this.uiManager.showGameOver({
            score: this.score,
            stacksCleared: this.stacksCleared,
            bestCombo: this.maxCombo,
            emptyHexagons: emptyHexagons
        });
    }
    
    updateSoundButton() {
        const btn = document.getElementById('sound-btn');
        const svg = btn.querySelector('svg');
        
        if (this.soundEnabled) {
            svg.innerHTML = '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>';
        } else {
            svg.innerHTML = '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>';
        }
    }
}