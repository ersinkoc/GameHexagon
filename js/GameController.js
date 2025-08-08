import { SoundManager } from './SoundManager.js';
import { PowerUpSystem } from './PowerUpSystem.js';
import { AchievementSystem } from './AchievementSystem.js';
import { ChallengeSystem } from './ChallengeSystem.js';

export class GameController {
    constructor(hexGrid, colorQueue, uiManager, effectsManager) {
        this.hexGrid = hexGrid;
        this.colorQueue = colorQueue;
        this.uiManager = uiManager;
        this.effectsManager = effectsManager;
        this.game = null; // Will be set by main game
        
        // Initialize new systems
        this.soundManager = new SoundManager();
        this.achievementSystem = new AchievementSystem(this);
        this.challengeSystem = new ChallengeSystem(this);
        this.powerUpSystem = null; // Will be initialized after scene is set
        
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('hexagonHighScore') || '0');
        this.combo = 0;
        this.maxCombo = 0;
        this.stacksCleared = 0;
        this.level = 1;
        this.levelProgress = 0;
        this.levelThreshold = 500;
        this.scoreMultiplier = 1;
        this.timeFrozen = false;
        this.perfectStreak = 0;
        this.isProcessingTimeout = false; // Guard against multiple timeout calls
        
        this.gameTime = 300;
        this.placementTime = 21;
        this.currentPlacementTime = 21;
        
        this.gameState = 'menu';
        this.isPaused = false;
        this.difficulty = 'normal';
        
        // Initialize power-up system after scene is available
        setTimeout(() => {
            if (this.hexGrid && this.hexGrid.scene) {
                this.powerUpSystem = new PowerUpSystem(this.hexGrid.scene, this.hexGrid, this);
            }
        }, 100);
        
        this.difficultySettings = {
            easy: { gameTime: 420, placementTime: 25, gridSize: 5 },
            normal: { gameTime: 300, placementTime: 21, gridSize: 7 },
            hard: { gameTime: 180, placementTime: 15, gridSize: 9 }
        };
        
        this.setupEventListeners();
        this.hexGrid.onStackCleared = this.onStackCleared.bind(this);
        
        // DEBUG: Add test functions
        window.testTimeout = () => {
            console.log('[TEST] Simulating timeout scenario');
            this.currentPlacementTime = 0.1;
            console.log('[TEST] Set currentPlacementTime to 0.1, should trigger autoPlaceColors in 100ms');
        };
        
        window.testQueueComplete = () => {
            console.log('[TEST] Simulating queue completion');
            this.colorQueue.pieces = []; // Empty the queue
            this.addQueueCompletionPenalty();
        };
        
        window.testColors = () => {
            console.log('[TEST] Testing color system');
            console.log('ColorQueue colors:', this.colorQueue.colors);
            console.log('ColorQueue values:', this.colorQueue.colorValues);
            console.log('HexGrid colors:', this.hexGrid.colors);
            this.colorQueue.generateQueue();
            this.updateQueueDisplay();
        };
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
            this.soundEnabled = this.soundManager.toggle();
            this.updateSoundButton();
            if (this.soundEnabled && this.gameState === 'playing') {
                this.soundManager.playBackgroundMusic();
            }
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
        this.level = 1;
        this.levelProgress = 0;
        this.scoreMultiplier = 1;
        this.timeFrozen = false;
        this.perfectStreak = 0;
        
        // Reset achievements for new game
        if (this.achievementSystem) {
            this.achievementSystem.reset();
        }
        
        // Start background music
        if (this.soundEnabled && this.soundManager) {
            this.soundManager.playBackgroundMusic();
        }
        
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
        this.uiManager.updateLevel(this.level);
        
        this.colorQueue.generateQueue();
        this.updateQueueDisplay();
        
        this.startGameTimer();
        this.startPlacementTimer();
    }
    
    initializeBoard() {
        const totalHexagons = this.hexGrid.hexagons.size;
        const initialPieces = Math.floor(totalHexagons * 0.4); // Start with 40% filled
        const colors = Object.keys(this.hexGrid.colors);
        
        // Create a more balanced initial distribution
        const hexArray = Array.from(this.hexGrid.hexagons.values());
        const shuffled = hexArray.sort(() => Math.random() - 0.5).slice(0, initialPieces);
        
        shuffled.forEach(hex => {
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            const layers = Math.floor(Math.random() * 3) + 1;
            
            for (let j = 0; j < layers; j++) {
                this.hexGrid.addColorPiece(hex.q, hex.r, randomColor);
            }
        });
    }
    
    startGameTimer() {
        this.gameTimerInterval = setInterval(() => {
            if (this.isPaused || this.gameState !== 'playing' || this.timeFrozen) return;
            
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
            
            // Boss events at specific times - DISABLED during testing
            // Commenting out to prevent extra hexagons during timeout debugging
            /*
            if (this.gameTime === 240) { // 4 minutes
                this.triggerBossEvent('storm');
            } else if (this.gameTime === 120) { // 2 minutes
                this.triggerBossEvent('lightning');
            } else if (this.gameTime === 60) { // 1 minute
                this.triggerBossEvent('chaos');
            }
            */
        }, 1000);
    }
    
    startPlacementTimer() {
        this.placementTimerInterval = setInterval(() => {
            if (this.isPaused || this.gameState !== 'playing' || this.timeFrozen) return;
            
            this.currentPlacementTime -= 0.1;
            this.uiManager.updatePlacementTimer(this.currentPlacementTime, this.placementTime);
            
            if (this.currentPlacementTime <= 0) {
                console.log('[DEBUG] Placement timer expired - forcing queue completion with penalty');
                this.autoPlaceColors();
            }
        }, 100);
    }
    
    autoPlaceColors() {
        // GUARD: Prevent multiple simultaneous calls
        if (this.isProcessingTimeout) {
            console.log('[DEBUG] autoPlaceColors already processing, ignoring call');
            return;
        }
        this.isProcessingTimeout = true;
        
        console.log('[DEBUG] Timer expired - queue completed, adding 7 penalty hexagons');
        
        // Clear combo and perfect streak
        this.combo = 0;
        this.uiManager.hideCombo();
        this.perfectStreak = 0;
        
        // Add exactly 7 penalty hexagons when queue is completed
        const colors = Object.keys(this.hexGrid.colors);
        const PENALTY_COUNT = 7;
        
        console.log('[DEBUG] Adding exactly', PENALTY_COUNT, 'penalty hexagons for queue completion');
        
        // Show notification
        this.effectsManager.createFloatingText("QUEUE COMPLETED! +7 HEXAGONS", 0, 2, 0, 0xffaa00);
        this.uiManager.showRainNotification();
        
        // Place exactly 7 hexagons as penalty for not completing queue in time
        let placedCount = 0;
        for (let i = 0; i < PENALTY_COUNT; i++) {
            setTimeout(() => {
                const availableHex = this.hexGrid.getRandomAvailableHex();
                if (availableHex) {
                    const randomColor = colors[Math.floor(Math.random() * colors.length)];
                    const piece = this.hexGrid.addColorPiece(availableHex.q, availableHex.r, randomColor, true);
                    placedCount++;
                    console.log('[DEBUG] Placed penalty hexagon', placedCount, 'of', PENALTY_COUNT);
                    
                    // Minimal effect - only for first and last
                    if (piece && this.effectsManager && (i === 0 || i === PENALTY_COUNT - 1)) {
                        const position = this.hexGrid.hexToPixel(availableHex.q, availableHex.r);
                        this.effectsManager.createRippleEffect(position.x, position.y, this.hexGrid.colors[randomColor]);
                    }
                }
            }, i * 100);
        }
        
        // Light camera shake
        if (this.effectsManager) {
            this.effectsManager.shakeCamera(0.2, 500);
        }
        
        // Generate new 3-piece queue after penalty placement
        setTimeout(() => {
            console.log('[DEBUG] Generating new 3-piece queue after penalty');
            this.colorQueue.generateQueue(); // This generates 3 new pieces
            this.updateQueueDisplay();
            console.log('[DEBUG] About to reset placement timer for new queue');
            this.resetPlacementTimer();
            console.log('[DEBUG] Placement timer reset completed for new queue');
            
            // Reset the guard
            this.isProcessingTimeout = false;
            console.log('[DEBUG] Timeout processing completed');
        }, 1000);
    }
    
    
    // DEPRECATED - DO NOT USE - These functions should never be called
    addSurpriseHexagons(count = 3) {
        console.warn('[WARNING] addSurpriseHexagons called but should not be used!');
        return; // Do nothing
    }
    
    rainRandomHexagons(count = 5) {
        console.warn('[WARNING] rainRandomHexagons called but should not be used!');
        return; // Do nothing
    }
    
    addQueueCompletionPenalty() {
        console.log('[DEBUG] Adding 7 penalty hexagons for queue completion');
        
        const colors = Object.keys(this.hexGrid.colors);
        const PENALTY_COUNT = 7;
        
        // Show notification
        this.effectsManager.createFloatingText("QUEUE COMPLETE! +7 HEXAGONS", 0, 2, 0, 0xff6600);
        
        // Add exactly 7 penalty hexagons
        for (let i = 0; i < PENALTY_COUNT; i++) {
            setTimeout(() => {
                const availableHex = this.hexGrid.getRandomAvailableHex();
                if (availableHex) {
                    const randomColor = colors[Math.floor(Math.random() * colors.length)];
                    const piece = this.hexGrid.addColorPiece(availableHex.q, availableHex.r, randomColor, true);
                    console.log('[DEBUG] Added queue completion penalty hexagon', i + 1, 'of', PENALTY_COUNT);
                    
                    if (piece && this.effectsManager && (i === 0 || i === PENALTY_COUNT - 1)) {
                        const position = this.hexGrid.hexToPixel(availableHex.q, availableHex.r);
                        this.effectsManager.createRippleEffect(position.x, position.y, this.hexGrid.colors[randomColor]);
                    }
                }
            }, i * 150);
        }
        
        // Generate new queue after penalty placement
        setTimeout(() => {
            console.log('[DEBUG] Generating new queue after queue completion penalty');
            this.colorQueue.generateQueue();
            this.updateQueueDisplay();
            this.resetPlacementTimer();
        }, PENALTY_COUNT * 150 + 200);
    }
    
    resetPlacementTimer() {
        console.log('[DEBUG] resetPlacementTimer called, setting time to', this.placementTime);
        this.currentPlacementTime = this.placementTime;
        this.uiManager.updatePlacementTimer(this.currentPlacementTime, this.placementTime);
        console.log('[DEBUG] resetPlacementTimer completed, currentPlacementTime is now', this.currentPlacementTime);
    }
    
    onColorPlaced(hex, color) {
        const piece = this.hexGrid.addColorPiece(hex.q, hex.r, color);
        
        if (piece) {
            this.score += 10;
            this.uiManager.updateScore(this.score);
            
            // Remove the placed piece from queue
            if (this.colorQueue.pieces.length > 0) {
                const removed = this.colorQueue.removePieceByColor(color);
                if (removed) {
                    this.updateQueueDisplay();
                }
            }
            
            // If all 3 pieces in queue are completed, add 7 penalty hexagons then generate new queue
            if (this.colorQueue.isEmpty()) {
                console.log('[DEBUG] All 3 pieces in queue completed - triggering penalty and new queue');
                this.score += 50; // Bonus for completing queue
                
                // Add 7 penalty hexagons BEFORE generating new queue
                this.addQueueCompletionPenalty();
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
        const levelBonus = this.level * 10;
        const points = Math.floor((baseScore + levelBonus) * comboMultiplier);
        
        this.score += points;
        this.levelProgress += points;
        this.uiManager.updateScore(this.score);
        
        // Check for level up
        if (this.levelProgress >= this.levelThreshold) {
            this.levelUp();
        }
        
        if (this.combo > 1) {
            this.uiManager.showCombo(this.combo);
            // Add combo visualizer effect only for significant combos
            if (this.combo <= 5 || this.combo % 2 === 0) { // Limit visualizer for performance
                this.effectsManager.createComboVisualizer(Math.min(this.combo, 7), 0, 2, 0); // Cap at 7 for performance
            }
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
        
        console.log('[DEBUG] Updating queue display with', this.colorQueue.pieces.length, 'pieces:', 
                   this.colorQueue.pieces.map(p => p.color));
        
        this.colorQueue.pieces.forEach((piece, index) => {
            const div = document.createElement('div');
            div.className = 'queue-item';
            div.setAttribute('data-color', piece.color);
            div.setAttribute('data-index', index);
            
            console.log('[DEBUG] Creating queue item', index, 'with color', piece.color);
            
            // Create hexagon SVG with solid colors matching game EXACTLY
            const colors = {
                red: '#ff0000',       // Kırmızı
                green: '#00ff00',     // Yeşil
                blue: '#0000ff',      // Mavi
                yellow: '#ffff00',    // Sarı
                purple: '#800080',    // Mor
                gray: '#808080',      // Gri
                rainbow: 'url(#rainbow-gradient)' // Rainbow for joker
            };
            
            const hexColor = colors[piece.color] || '#ff0000'; // Fallback to red if color not found
            
            console.log('[DEBUG] Piece color:', piece.color, 'Hex color:', hexColor);
            
            let svgContent = `<svg width="80" height="80" viewBox="0 0 80 80">`;
            
            // Add rainbow gradient for joker pieces
            if (piece.color === 'rainbow' || piece.isJoker) {
                svgContent += `
                    <defs>
                        <linearGradient id="rainbow-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" style="stop-color:#ff0000;stop-opacity:1" />
                            <stop offset="20%" style="stop-color:#ff8800;stop-opacity:1" />
                            <stop offset="40%" style="stop-color:#ffff00;stop-opacity:1" />
                            <stop offset="60%" style="stop-color:#00ff00;stop-opacity:1" />
                            <stop offset="80%" style="stop-color:#0088ff;stop-opacity:1" />
                            <stop offset="100%" style="stop-color:#cc00ff;stop-opacity:1" />
                        </linearGradient>
                    </defs>
                `;
            }
            
            svgContent += `
                <polygon points="40,10 64,22 64,58 40,70 16,58 16,22" 
                         fill="${hexColor}" 
                         stroke="rgba(0,0,0,0.3)" 
                         stroke-width="1"
                         opacity="0.9"/>
            </svg>`;
            
            div.innerHTML = svgContent;
            
            // Add special animation for rainbow pieces
            if (piece.color === 'rainbow' || piece.isJoker) {
                div.style.animation = 'rainbow-pulse 2s infinite';
            }
            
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
            red: `rgba(255, 0, 0, ${opacity})`,
            green: `rgba(0, 255, 0, ${opacity})`,
            blue: `rgba(0, 0, 255, ${opacity})`,
            yellow: `rgba(255, 255, 0, ${opacity})`,
            purple: `rgba(128, 0, 128, ${opacity})`,
            gray: `rgba(128, 128, 128, ${opacity})`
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
        // Immediately stop all timers
        clearInterval(this.gameTimerInterval);
        clearInterval(this.placementTimerInterval);
        clearTimeout(this.comboResetTimeout);
        
        this.gameState = 'gameover';
        
        // Stop music
        if (this.soundManager) {
            this.soundManager.stopBackgroundMusic();
            this.soundManager.play('gameOver');
        }
        
        // Show simple game over effect
        this.effectsManager.createFloatingText("GAME OVER!", 0, 3, 0, 0xff0000);
        this.effectsManager.shakeCamera(0.3, 500);
        
        // Check final achievements
        if (this.achievementSystem) {
            this.achievementSystem.checkAchievement('score', this.score);
            const timeSurvived = this.difficultySettings[this.difficulty].gameTime - this.gameTime;
            this.achievementSystem.checkAchievement('time_survived', timeSurvived);
        }
        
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
        
        // Show game over screen
        this.uiManager.showGameOver({
            score: this.score,
            stacksCleared: this.stacksCleared,
            bestCombo: this.maxCombo,
            emptyHexagons: emptyHexagons
        });
        
        // Auto restart after 5 seconds
        setTimeout(() => {
            this.showGameOverNotification();
        }, 1000);
        
        setTimeout(() => {
            this.restartGame();
        }, 5000);
    }
    
    showGameOverNotification() {
        const notification = document.createElement('div');
        notification.id = 'restart-notification';
        notification.style.cssText = `
            position: fixed;
            top: 70%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #ff4444, #ff6666);
            color: white;
            padding: 20px 40px;
            border-radius: 20px;
            font-size: 20px;
            font-weight: bold;
            z-index: 5000;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
            animation: pulse 1s infinite;
        `;
        notification.innerHTML = 'Restarting in 5 seconds...';
        document.body.appendChild(notification);
        
        let countdown = 4;
        const countdownInterval = setInterval(() => {
            notification.innerHTML = `Restarting in ${countdown} seconds...`;
            countdown--;
            if (countdown < 0) {
                clearInterval(countdownInterval);
                if (document.getElementById('restart-notification')) {
                    document.body.removeChild(notification);
                }
            }
        }, 1000);
    }
    
    // Removed triggerMeteorShower - no longer needed
    
    levelUp() {
        this.level++;
        this.levelProgress = 0;
        this.levelThreshold = Math.floor(this.levelThreshold * 1.3); // Increase threshold
        
        // Show level up notification with optimized effects
        this.uiManager.showLevelUpNotification(this.level);
        this.uiManager.updateLevel(this.level);
        this.effectsManager.createFloatingText(`LEVEL ${this.level}!`, 0, 3, 0, 0xffd700);
        this.effectsManager.shakeCamera(0.3, 300);
        
        // Only show extra effects on milestone levels
        if (this.level % 5 === 0) {
            this.effectsManager.createFireworks(0, 5, 0);
        } else if (this.level % 3 === 0) {
            this.effectsManager.createMagicCircle(0, 0, 3, 0xffd700);
        }
        
        // Give time bonus on level up
        this.gameTime += 30;
        this.uiManager.updateTimer(this.gameTime);
        
        // Speed up placement timer slightly
        this.placementTime = Math.max(10, this.placementTime - 1);
    }
    
    triggerBossEvent(type) {
        switch(type) {
            case 'storm':
                this.effectsManager.createFloatingText('⚡ STORM INCOMING! ⚡', 0, 4, 0, 0x00ffff);
                this.effectsManager.createParticleStorm(0, 5, 0, 0x00ffff, 50); // Reduced from 150 to 50 particles
                this.effectsManager.shakeCamera(0.4, 1000); // Lighter shake
                
                // Add fewer hexagons during storm
                for (let i = 0; i < 3; i++) { // Reduced from 5 to 3
                    setTimeout(() => {
                        const hex = this.hexGrid.getRandomAvailableHex();
                        if (hex) {
                            const colors = Object.keys(this.hexGrid.colors);
                            const color = colors[Math.floor(Math.random() * colors.length)];
                            this.hexGrid.addColorPiece(hex.q, hex.r, color, true);
                            
                            // Lightning only for first hex
                            if (i === 0) {
                                const pos = this.hexGrid.hexToPixel(hex.q, hex.r);
                                this.effectsManager.createLightningStrike(pos.x, 10, pos.y, pos.x, 0, pos.y, 0x00ffff);
                            }
                        }
                    }, i * 500);
                }
                break;
                
            case 'lightning':
                this.effectsManager.createFloatingText('⚡ LIGHTNING STRIKE! ⚡', 0, 4, 0, 0xffff00);
                
                // Lightning clears random stacks
                for (let i = 0; i < 3; i++) {
                    setTimeout(() => {
                        const filledHexes = [];
                        this.hexGrid.hexagons.forEach((hex, key) => {
                            const stack = this.hexGrid.colorStacks.get(key);
                            if (stack && stack.length > 0) {
                                filledHexes.push({ hex, key });
                            }
                        });
                        
                        if (filledHexes.length > 0) {
                            const target = filledHexes[Math.floor(Math.random() * filledHexes.length)];
                            const [q, r] = target.key.split(',').map(Number);
                            const pos = this.hexGrid.hexToPixel(q, r);
                            
                            // Lightning effect
                            this.effectsManager.createLightningStrike(pos.x, 10, pos.y, pos.x, 0, pos.y, 0xffff00);
                            this.effectsManager.createEnergyWave(pos.x, pos.y);
                            
                            // Clear the stack
                            const stack = this.hexGrid.colorStacks.get(target.key);
                            if (stack) {
                                stack.forEach(item => {
                                    this.hexGrid.animateRemoval(item.piece);
                                });
                                this.hexGrid.colorStacks.set(target.key, []);
                            }
                        }
                    }, i * 500);
                }
                break;
                
            case 'chaos':
                this.effectsManager.createFloatingText('🌀 CHAOS MODE! 🌀', 0, 4, 0, 0xff00ff);
                // Magic circle removed for performance
                
                // Visual chaos effect - lighter
                this.effectsManager.shakeCamera(0.5, 800);
                this.placementTime = Math.max(10, this.placementTime - 3); // More reasonable speed increase
                break;
        }
        
        // Play boss sound
        if (this.soundManager) {
            this.soundManager.play('warning');
        }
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