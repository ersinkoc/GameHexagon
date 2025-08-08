export class UIManager {
    constructor() {
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('high-score');
        this.timerElement = document.getElementById('timer');
        this.levelElement = document.getElementById('level');
        this.comboDisplay = document.getElementById('combo-display');
        this.menuScreen = document.getElementById('menu-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.pauseScreen = document.getElementById('pause-screen');
        this.placementTimerBar = document.querySelector('.timer-bar');
        this.placementTimerText = document.querySelector('.timer-text');
        
        this.animatingScore = false;
        this.targetScore = 0;
        this.currentDisplayScore = 0;
    }
    
    updateScore(score) {
        this.targetScore = score;
        
        if (!this.animatingScore) {
            this.animateScore();
        }
    }
    
    animateScore() {
        this.animatingScore = true;
        
        const animate = () => {
            const diff = this.targetScore - this.currentDisplayScore;
            const step = Math.ceil(diff / 10);
            
            this.currentDisplayScore += step;
            
            if (this.currentDisplayScore > this.targetScore) {
                this.currentDisplayScore = this.targetScore;
            }
            
            this.scoreElement.textContent = this.currentDisplayScore.toString();
            
            if (this.currentDisplayScore < this.targetScore) {
                requestAnimationFrame(animate);
            } else {
                this.animatingScore = false;
                this.pulseElement(this.scoreElement);
            }
        };
        
        animate();
    }
    
    updateHighScore(score) {
        this.highScoreElement.textContent = score.toString();
        
        if (score > 0 && score === this.targetScore) {
            this.pulseElement(this.highScoreElement);
            this.createHighScoreNotification();
        }
    }
    
    updateLevel(level) {
        if (this.levelElement) {
            this.levelElement.textContent = level.toString();
            this.pulseElement(this.levelElement);
        }
    }
    
    updateTimer(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        this.timerElement.textContent = `${minutes}:${secs.toString().padStart(2, '0')}`;
        
        this.timerElement.classList.remove('warning', 'danger');
        
        if (seconds <= 30) {
            this.timerElement.classList.add('danger');
        } else if (seconds <= 60) {
            this.timerElement.classList.add('warning');
        }
    }
    
    updatePlacementTimer(current, max) {
        const percentage = (current / max) * 100;
        this.placementTimerBar.style.width = `${percentage}%`;
        this.placementTimerText.textContent = Math.ceil(current).toString();
        
        this.placementTimerBar.classList.remove('warning', 'danger');
        
        if (percentage <= 20) {
            this.placementTimerBar.classList.add('danger');
        } else if (percentage <= 40) {
            this.placementTimerBar.classList.add('warning');
        }
    }
    
    showCombo(comboCount) {
        this.comboDisplay.classList.remove('hidden');
        
        const multiplierElement = this.comboDisplay.querySelector('.combo-multiplier');
        multiplierElement.textContent = comboCount.toString();
        
        this.comboDisplay.style.animation = 'none';
        setTimeout(() => {
            this.comboDisplay.style.animation = 'comboPopup 0.5s ease-out';
        }, 10);
    }
    
    hideCombo() {
        const fadeOut = () => {
            this.comboDisplay.style.opacity = '0';
            setTimeout(() => {
                this.comboDisplay.classList.add('hidden');
                this.comboDisplay.style.opacity = '1';
            }, 300);
        };
        
        fadeOut();
    }
    
    showMenu() {
        this.menuScreen.classList.remove('hidden');
        this.fadeIn(this.menuScreen);
    }
    
    hideMenu() {
        this.fadeOut(this.menuScreen, () => {
            this.menuScreen.classList.add('hidden');
        });
    }
    
    showGameOver(stats) {
        this.gameOverScreen.classList.remove('hidden');
        
        document.getElementById('final-score').textContent = stats.score;
        document.getElementById('stacks-cleared').textContent = stats.stacksCleared;
        document.getElementById('best-combo').textContent = stats.bestCombo;
        document.getElementById('empty-hexagons').textContent = stats.emptyHexagons;
        
        this.fadeIn(this.gameOverScreen);
        
        setTimeout(() => {
            this.animateStats();
        }, 500);
    }
    
    hideGameOver() {
        this.fadeOut(this.gameOverScreen, () => {
            this.gameOverScreen.classList.add('hidden');
        });
    }
    
    showPauseScreen() {
        this.pauseScreen.classList.remove('hidden');
        this.fadeIn(this.pauseScreen);
    }
    
    hidePauseScreen() {
        this.fadeOut(this.pauseScreen, () => {
            this.pauseScreen.classList.add('hidden');
        });
    }
    
    animateStats() {
        const stats = document.querySelectorAll('.stat-value');
        
        stats.forEach((stat, index) => {
            setTimeout(() => {
                stat.style.transform = 'scale(0)';
                stat.style.transition = 'transform 0.5s ease-out';
                
                setTimeout(() => {
                    stat.style.transform = 'scale(1)';
                }, 50);
            }, index * 100);
        });
    }
    
    pulseElement(element) {
        element.style.transform = 'scale(1.2)';
        element.style.transition = 'transform 0.2s ease-out';
        
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }
    
    fadeIn(element, duration = 300) {
        element.style.opacity = '0';
        element.style.transition = `opacity ${duration}ms ease-out`;
        
        setTimeout(() => {
            element.style.opacity = '1';
        }, 10);
    }
    
    fadeOut(element, callback, duration = 300) {
        element.style.opacity = '1';
        element.style.transition = `opacity ${duration}ms ease-out`;
        element.style.opacity = '0';
        
        setTimeout(() => {
            if (callback) callback();
        }, duration);
    }
    
    createHighScoreNotification() {
        const notification = document.createElement('div');
        notification.className = 'high-score-notification';
        notification.textContent = 'NEW HIGH SCORE!';
        notification.style.cssText = `
            position: absolute;
            top: 100px;
            left: 50%;
            transform: translateX(-50%) scale(0);
            background: linear-gradient(135deg, #ffd700, #ffed4e);
            color: #333;
            padding: 20px 40px;
            border-radius: 20px;
            font-size: 24px;
            font-weight: bold;
            box-shadow: 0 10px 40px rgba(255, 215, 0, 0.5);
            z-index: 2000;
            animation: highScorePopup 1s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes highScorePopup {
                0% {
                    transform: translateX(-50%) scale(0) rotate(0deg);
                }
                50% {
                    transform: translateX(-50%) scale(1.2) rotate(5deg);
                }
                100% {
                    transform: translateX(-50%) scale(1) rotate(0deg);
                }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'fadeOut 0.5s ease-out';
            setTimeout(() => {
                document.body.removeChild(notification);
                document.head.removeChild(style);
            }, 500);
        }, 2000);
    }
    
    showSurpriseNotification() {
        const notification = document.createElement('div');
        notification.className = 'surprise-notification';
        notification.innerHTML = `
            <div class="surprise-icon">✨</div>
            <div class="surprise-text">SURPRISE HEXAGONS!</div>
        `;
        notification.style.cssText = `
            position: fixed;
            top: 40%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            background: linear-gradient(135deg, #00ffff, #ff00ff);
            color: white;
            padding: 15px 30px;
            border-radius: 20px;
            font-size: 22px;
            font-weight: bold;
            box-shadow: 0 10px 40px rgba(0, 255, 255, 0.5);
            z-index: 3000;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: surprisePopup 1.5s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes surprisePopup {
                0% {
                    transform: translate(-50%, -50%) scale(0) rotate(-180deg);
                    opacity: 0;
                }
                30% {
                    transform: translate(-50%, -50%) scale(1.2) rotate(10deg);
                    opacity: 1;
                }
                60% {
                    transform: translate(-50%, -50%) scale(0.9) rotate(-5deg);
                }
                100% {
                    transform: translate(-50%, -50%) scale(1) rotate(0deg);
                    opacity: 0;
                }
            }
            .surprise-icon {
                font-size: 30px;
                animation: sparkle 0.5s ease-in-out infinite alternate;
            }
            @keyframes sparkle {
                from { transform: scale(1) rotate(0deg); }
                to { transform: scale(1.2) rotate(15deg); }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
            document.head.removeChild(style);
        }, 1500);
    }
    
    showRainNotification() {
        const notification = document.createElement('div');
        notification.className = 'rain-notification';
        notification.innerHTML = `
            <div class="rain-icon">🌧️</div>
            <div class="rain-text">HEXAGON RAIN!</div>
        `;
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            background: linear-gradient(135deg, #4444ff, #44ffff);
            color: white;
            padding: 20px 40px;
            border-radius: 20px;
            font-size: 28px;
            font-weight: bold;
            box-shadow: 0 10px 40px rgba(68, 68, 255, 0.5);
            z-index: 3000;
            display: flex;
            align-items: center;
            gap: 15px;
            animation: rainPopup 2s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes rainPopup {
                0% {
                    transform: translate(-50%, -50%) scale(0) rotate(0deg);
                    opacity: 0;
                }
                20% {
                    transform: translate(-50%, -50%) scale(1.2) rotate(5deg);
                    opacity: 1;
                }
                40% {
                    transform: translate(-50%, -50%) scale(0.9) rotate(-3deg);
                }
                60% {
                    transform: translate(-50%, -50%) scale(1) rotate(0deg);
                }
                100% {
                    transform: translate(-50%, -50%) scale(1) rotate(0deg);
                    opacity: 0;
                }
            }
            .rain-icon {
                font-size: 40px;
                animation: bounce 0.5s ease-in-out infinite alternate;
            }
            @keyframes bounce {
                from { transform: translateY(-5px); }
                to { transform: translateY(5px); }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
            document.head.removeChild(style);
        }, 2000);
    }
    
    showLevelUpNotification(level) {
        const notification = document.createElement('div');
        notification.className = 'level-up-notification';
        notification.innerHTML = `
            <div class="level-icon">⭐</div>
            <div class="level-text">LEVEL ${level}</div>
            <div class="level-bonus">+30 seconds!</div>
        `;
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            background: linear-gradient(135deg, #ffd700, #ffa500);
            color: #333;
            padding: 25px 40px;
            border-radius: 25px;
            font-size: 28px;
            font-weight: bold;
            box-shadow: 0 15px 50px rgba(255, 215, 0, 0.6);
            z-index: 3000;
            text-align: center;
            animation: levelUpAnimation 2s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes levelUpAnimation {
                0% {
                    transform: translate(-50%, -50%) scale(0) rotate(-360deg);
                    opacity: 0;
                }
                30% {
                    transform: translate(-50%, -50%) scale(1.3) rotate(10deg);
                    opacity: 1;
                }
                50% {
                    transform: translate(-50%, -50%) scale(0.9) rotate(-5deg);
                }
                70% {
                    transform: translate(-50%, -50%) scale(1.05) rotate(2deg);
                }
                90% {
                    transform: translate(-50%, -50%) scale(1) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translate(-50%, -50%) scale(1) rotate(0deg);
                    opacity: 0;
                }
            }
            .level-icon {
                font-size: 50px;
                margin-bottom: 10px;
                animation: spin 1s linear infinite;
            }
            .level-bonus {
                font-size: 18px;
                color: #555;
                margin-top: 10px;
            }
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
            document.head.removeChild(style);
        }, 2000);
    }
    
    showTutorial() {
        const tutorial = document.createElement('div');
        tutorial.className = 'tutorial-overlay';
        tutorial.innerHTML = `
            <div class="tutorial-content">
                <h2>How to Play</h2>
                <div class="tutorial-steps">
                    <div class="tutorial-step">
                        <span class="step-number">1</span>
                        <p>Drag colored pieces from the queue onto the hexagonal grid</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">2</span>
                        <p>Stack matching colors on top of each other</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">3</span>
                        <p>Create stacks of 5 pieces to clear them and score points</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">4</span>
                        <p>Place all pieces before the timer runs out or they'll be placed randomly</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">5</span>
                        <p>Keep the board as full as possible to maximize your score!</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">6</span>
                        <p>Use power-ups strategically - they cost points but can save you!</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">7</span>
                        <p>Complete achievements to earn bonus points and unlock rewards!</p>
                    </div>
                    <div class="tutorial-step">
                        <span class="step-number">8</span>
                        <p>Build combos and level up for score multipliers!</p>
                    </div>
                </div>
                <button class="close-tutorial">Got it!</button>
            </div>
        `;
        
        const tutorialStyle = document.createElement('style');
        tutorialStyle.textContent = `
            .tutorial-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.9);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 3000;
            }
            
            .tutorial-content {
                background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05));
                backdrop-filter: blur(10px);
                padding: 40px;
                border-radius: 30px;
                max-width: 600px;
                width: 90%;
                text-align: center;
            }
            
            .tutorial-content h2 {
                color: white;
                font-size: 32px;
                margin-bottom: 30px;
            }
            
            .tutorial-steps {
                text-align: left;
                margin-bottom: 30px;
            }
            
            .tutorial-step {
                display: flex;
                align-items: center;
                margin-bottom: 20px;
                color: white;
            }
            
            .step-number {
                display: inline-block;
                width: 30px;
                height: 30px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                border-radius: 50%;
                color: white;
                text-align: center;
                line-height: 30px;
                margin-right: 15px;
                flex-shrink: 0;
            }
            
            .close-tutorial {
                padding: 15px 40px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                border: none;
                border-radius: 15px;
                font-size: 18px;
                font-weight: bold;
                cursor: pointer;
                transition: transform 0.3s;
            }
            
            .close-tutorial:hover {
                transform: scale(1.05);
            }
        `;
        
        document.head.appendChild(tutorialStyle);
        document.body.appendChild(tutorial);
        
        const closeBtn = tutorial.querySelector('.close-tutorial');
        closeBtn.addEventListener('click', () => {
            tutorial.style.opacity = '0';
            tutorial.style.transition = 'opacity 0.3s';
            
            setTimeout(() => {
                document.body.removeChild(tutorial);
                document.head.removeChild(tutorialStyle);
            }, 300);
        });
        
        this.fadeIn(tutorial);
    }
}