export class PowerUpSystem {
    constructor(scene, hexGrid, gameController) {
        this.scene = scene;
        this.hexGrid = hexGrid;
        this.gameController = gameController;
        
        this.powerUps = {
            bomb: {
                name: 'Bomb',
                icon: '💣',
                color: 0xff0000,
                cost: 100,
                description: 'Clear 3x3 area',
                cooldown: 10000,
                lastUsed: 0
            },
            colorChanger: {
                name: 'Color Changer',
                icon: '🎨',
                color: 0x00ff00,
                cost: 75,
                description: 'Change piece color',
                cooldown: 5000,
                lastUsed: 0
            },
            timeFreeze: {
                name: 'Time Freeze',
                icon: '⏰',
                color: 0x00ffff,
                cost: 150,
                description: 'Freeze time for 10s',
                cooldown: 30000,
                lastUsed: 0
            },
            rainbow: {
                name: 'Rainbow',
                icon: '🌈',
                color: 0xff00ff,
                cost: 200,
                description: 'Joker piece - matches any color',
                cooldown: 20000,
                lastUsed: 0
            },
            multiplier: {
                name: '2X Multiplier',
                icon: '⭐',
                color: 0xffd700,
                cost: 250,
                description: 'Double points for 30s',
                cooldown: 60000,
                lastUsed: 0
            },
            shuffle: {
                name: 'Shuffle',
                icon: '🔀',
                color: 0x9400d3,
                cost: 50,
                description: 'Shuffle all pieces',
                cooldown: 15000,
                lastUsed: 0
            }
        };
        
        this.activePowerUps = [];
        this.createPowerUpUI();
    }
    
    createPowerUpUI() {
        const powerUpContainer = document.createElement('div');
        powerUpContainer.id = 'power-up-container';
        powerUpContainer.style.cssText = `
            position: fixed;
            left: 20px;
            top: 50%;
            transform: translateY(-50%);
            display: flex;
            flex-direction: column;
            gap: 15px;
            z-index: 200;
        `;
        
        Object.entries(this.powerUps).forEach(([key, powerUp]) => {
            const button = document.createElement('div');
            button.className = 'power-up-btn';
            button.id = `power-${key}`;
            button.innerHTML = `
                <div class="power-icon">${powerUp.icon}</div>
                <div class="power-cost">${powerUp.cost}</div>
                <div class="power-cooldown"></div>
            `;
            button.style.cssText = `
                width: 70px;
                height: 70px;
                background: linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05));
                backdrop-filter: blur(10px);
                border: 2px solid rgba(255,255,255,0.3);
                border-radius: 15px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                position: relative;
                transition: all 0.3s;
            `;
            
            button.addEventListener('click', () => this.usePowerUp(key));
            button.addEventListener('mouseenter', () => this.showTooltip(powerUp, button));
            button.addEventListener('mouseleave', () => this.hideTooltip());
            
            powerUpContainer.appendChild(button);
        });
        
        document.getElementById('game-container').appendChild(powerUpContainer);
        
        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .power-up-btn:hover {
                transform: scale(1.1);
                border-color: rgba(255,255,255,0.6) !important;
                box-shadow: 0 0 20px rgba(255,255,255,0.3);
            }
            
            .power-up-btn.disabled {
                opacity: 0.5;
                cursor: not-allowed !important;
                transform: scale(1) !important;
            }
            
            .power-up-btn.on-cooldown {
                opacity: 0.7;
                cursor: not-allowed !important;
            }
            
            .power-icon {
                font-size: 30px;
                margin-bottom: 5px;
            }
            
            .power-cost {
                font-size: 12px;
                color: #ffd700;
                font-weight: bold;
            }
            
            .power-cooldown {
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 100%;
                background: rgba(0,0,0,0.7);
                border-radius: 13px;
                display: none;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 18px;
                font-weight: bold;
            }
            
            .power-cooldown.active {
                display: flex;
            }
            
            .power-tooltip {
                position: fixed;
                background: rgba(0,0,0,0.9);
                color: white;
                padding: 10px 15px;
                border-radius: 10px;
                font-size: 14px;
                z-index: 1000;
                pointer-events: none;
                max-width: 200px;
                box-shadow: 0 5px 20px rgba(0,0,0,0.5);
            }
            
            .power-active-effect {
                position: fixed;
                top: 100px;
                right: 20px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 15px 20px;
                border-radius: 15px;
                font-weight: bold;
                animation: pulse 1s infinite;
                z-index: 300;
            }
        `;
        document.head.appendChild(style);
    }
    
    showTooltip(powerUp, button) {
        const tooltip = document.createElement('div');
        tooltip.className = 'power-tooltip';
        tooltip.innerHTML = `
            <strong>${powerUp.name}</strong><br>
            ${powerUp.description}<br>
            <span style="color: #ffd700;">Cost: ${powerUp.cost} points</span>
        `;
        
        const rect = button.getBoundingClientRect();
        tooltip.style.left = rect.right + 10 + 'px';
        tooltip.style.top = rect.top + 'px';
        
        document.body.appendChild(tooltip);
        this.currentTooltip = tooltip;
    }
    
    hideTooltip() {
        if (this.currentTooltip) {
            document.body.removeChild(this.currentTooltip);
            this.currentTooltip = null;
        }
    }
    
    usePowerUp(type) {
        const powerUp = this.powerUps[type];
        const now = Date.now();
        
        // Check cooldown
        if (now - powerUp.lastUsed < powerUp.cooldown) {
            this.showMessage('Power-up on cooldown!', 'warning');
            return;
        }
        
        // Check cost
        if (this.gameController.score < powerUp.cost) {
            this.showMessage('Not enough points!', 'error');
            return;
        }
        
        // Deduct cost
        this.gameController.score -= powerUp.cost;
        this.gameController.uiManager.updateScore(this.gameController.score);
        
        // Set cooldown
        powerUp.lastUsed = now;
        this.startCooldown(type, powerUp.cooldown);
        
        // Execute power-up
        switch(type) {
            case 'bomb':
                this.useBomb();
                break;
            case 'colorChanger':
                this.useColorChanger();
                break;
            case 'timeFreeze':
                this.useTimeFreeze();
                break;
            case 'rainbow':
                this.useRainbow();
                break;
            case 'multiplier':
                this.useMultiplier();
                break;
            case 'shuffle':
                this.useShuffle();
                break;
        }
        
        // Play sound
        if (this.gameController.soundManager) {
            this.gameController.soundManager.play('powerUp');
        }
    }
    
    startCooldown(type, duration) {
        const button = document.getElementById(`power-${type}`);
        const cooldownDiv = button.querySelector('.power-cooldown');
        
        button.classList.add('on-cooldown');
        cooldownDiv.classList.add('active');
        
        const startTime = Date.now();
        const updateCooldown = () => {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, duration - elapsed);
            
            if (remaining > 0) {
                cooldownDiv.textContent = Math.ceil(remaining / 1000) + 's';
                requestAnimationFrame(updateCooldown);
            } else {
                button.classList.remove('on-cooldown');
                cooldownDiv.classList.remove('active');
                cooldownDiv.textContent = '';
            }
        };
        
        updateCooldown();
    }
    
    useBomb() {
        // Select a random hex with pieces
        const filledHexes = [];
        this.hexGrid.hexagons.forEach((hex, key) => {
            const stack = this.hexGrid.colorStacks.get(key);
            if (stack && stack.length > 0) {
                filledHexes.push({ hex, key });
            }
        });
        
        if (filledHexes.length === 0) return;
        
        const target = filledHexes[Math.floor(Math.random() * filledHexes.length)];
        const [q, r] = target.key.split(',').map(Number);
        
        // Clear 3x3 area
        for (let dq = -1; dq <= 1; dq++) {
            for (let dr = -1; dr <= 1; dr++) {
                const key = `${q + dq},${r + dr}`;
                const stack = this.hexGrid.colorStacks.get(key);
                
                if (stack && stack.length > 0) {
                    // Clear all pieces with explosion
                    stack.forEach(item => {
                        this.hexGrid.animateRemoval(item.piece);
                    });
                    this.hexGrid.colorStacks.set(key, []);
                    
                    // Add explosion effect
                    const pos = this.hexGrid.hexToPixel(q + dq, r + dr);
                    this.gameController.effectsManager.createExplosion(pos.x, 1, pos.y, 'red');
                }
            }
        }
        
        // Big explosion at center
        const centerPos = this.hexGrid.hexToPixel(q, r);
        this.gameController.effectsManager.createExplosion(centerPos.x, 2, centerPos.y, 'orange');
        this.gameController.effectsManager.shakeCamera(0.8, 500);
        
        this.showMessage('💣 BOOM!', 'success');
    }
    
    useColorChanger() {
        this.showMessage('🎨 Select a piece to change color!', 'info');
        this.colorChangerActive = true;
        
        // Add visual indicator
        document.body.style.cursor = 'crosshair';
    }
    
    useTimeFreeze() {
        this.gameController.timeFrozen = true;
        
        // Create visual effect
        const freezeEffect = document.createElement('div');
        freezeEffect.className = 'power-active-effect';
        freezeEffect.innerHTML = '⏰ TIME FROZEN - 10s';
        document.body.appendChild(freezeEffect);
        
        // Add blue tint to game
        this.scene.fog = new THREE.Fog(0x00ffff, 5, 30);
        
        setTimeout(() => {
            this.gameController.timeFrozen = false;
            document.body.removeChild(freezeEffect);
            this.scene.fog = new THREE.Fog(0x0f0c29, 10, 50);
            this.showMessage('Time resumed!', 'info');
        }, 10000);
        
        this.showMessage('⏰ Time frozen for 10 seconds!', 'success');
    }
    
    useRainbow() {
        // Add a rainbow joker piece to queue
        this.gameController.colorQueue.pieces.push({
            color: 'rainbow',
            colorHex: 0xffffff,
            isJoker: true
        });
        
        this.gameController.updateQueueDisplay();
        this.showMessage('🌈 Rainbow joker added to queue!', 'success');
    }
    
    useMultiplier() {
        this.gameController.scoreMultiplier = 2;
        
        // Create visual effect
        const multiplierEffect = document.createElement('div');
        multiplierEffect.className = 'power-active-effect';
        multiplierEffect.innerHTML = '⭐ 2X POINTS - 30s';
        multiplierEffect.style.background = 'linear-gradient(135deg, #ffd700, #ff6b6b)';
        document.body.appendChild(multiplierEffect);
        
        // Golden glow effect
        const goldLight = new THREE.PointLight(0xffd700, 2, 15);
        goldLight.position.set(0, 5, 0);
        this.scene.add(goldLight);
        
        setTimeout(() => {
            this.gameController.scoreMultiplier = 1;
            document.body.removeChild(multiplierEffect);
            this.scene.remove(goldLight);
            this.showMessage('Multiplier ended!', 'info');
        }, 30000);
        
        this.showMessage('⭐ 2X points for 30 seconds!', 'success');
    }
    
    useShuffle() {
        const allStacks = [];
        const positions = [];
        
        // Collect all pieces
        this.hexGrid.colorStacks.forEach((stack, key) => {
            if (stack.length > 0) {
                positions.push(key);
                stack.forEach(item => {
                    allStacks.push(item.color);
                    this.scene.remove(item.piece);
                    item.piece.geometry.dispose();
                    item.piece.material.dispose();
                });
            }
        });
        
        // Shuffle colors
        for (let i = allStacks.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allStacks[i], allStacks[j]] = [allStacks[j], allStacks[i]];
        }
        
        // Clear all stacks
        this.hexGrid.colorStacks.forEach((stack, key) => {
            this.hexGrid.colorStacks.set(key, []);
        });
        
        // Redistribute pieces
        let colorIndex = 0;
        positions.forEach(key => {
            const [q, r] = key.split(',').map(Number);
            const stackSize = Math.min(3, Math.ceil(allStacks.length / positions.length));
            
            for (let i = 0; i < stackSize && colorIndex < allStacks.length; i++) {
                this.hexGrid.addColorPiece(q, r, allStacks[colorIndex++]);
            }
        });
        
        this.gameController.effectsManager.shakeCamera(0.5, 300);
        this.showMessage('🔀 Board shuffled!', 'success');
    }
    
    showMessage(text, type = 'info') {
        const message = document.createElement('div');
        message.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            padding: 20px 40px;
            border-radius: 20px;
            font-size: 24px;
            font-weight: bold;
            z-index: 5000;
            animation: messagePopup 1s ease-out;
            pointer-events: none;
        `;
        
        const colors = {
            success: 'linear-gradient(135deg, #4caf50, #8bc34a)',
            error: 'linear-gradient(135deg, #f44336, #ff5722)',
            warning: 'linear-gradient(135deg, #ff9800, #ffc107)',
            info: 'linear-gradient(135deg, #2196f3, #03a9f4)'
        };
        
        message.style.background = colors[type];
        message.style.color = 'white';
        message.textContent = text;
        
        document.body.appendChild(message);
        
        setTimeout(() => {
            message.style.animation = 'fadeOut 0.5s ease-out';
            setTimeout(() => {
                document.body.removeChild(message);
            }, 500);
        }, 1500);
    }
    
    update() {
        // Update power-up button states
        Object.entries(this.powerUps).forEach(([key, powerUp]) => {
            const button = document.getElementById(`power-${key}`);
            if (button) {
                if (this.gameController.score < powerUp.cost) {
                    button.classList.add('disabled');
                } else {
                    button.classList.remove('disabled');
                }
            }
        });
    }
}