export class AchievementSystem {
    constructor(gameController) {
        this.gameController = gameController;
        this.achievements = {
            firstStack: {
                id: 'firstStack',
                name: 'First Clear',
                description: 'Clear your first stack',
                icon: '🎯',
                points: 10,
                unlocked: false,
                progress: 0,
                target: 1
            },
            combo5: {
                id: 'combo5',
                name: 'Combo Master',
                description: 'Achieve a 5x combo',
                icon: '🔥',
                points: 50,
                unlocked: false,
                progress: 0,
                target: 5
            },
            score1000: {
                id: 'score1000',
                name: 'Thousand Club',
                description: 'Score 1000 points',
                icon: '💯',
                points: 25,
                unlocked: false,
                progress: 0,
                target: 1000
            },
            level5: {
                id: 'level5',
                name: 'Level Up Pro',
                description: 'Reach level 5',
                icon: '⭐',
                points: 30,
                unlocked: false,
                progress: 0,
                target: 5
            },
            perfectClear: {
                id: 'perfectClear',
                name: 'Perfect Clear',
                description: 'Clear 5 stacks without missing',
                icon: '✨',
                points: 100,
                unlocked: false,
                progress: 0,
                target: 5
            },
            survivor: {
                id: 'survivor',
                name: 'Survivor',
                description: 'Survive for 5 minutes',
                icon: '⏱️',
                points: 40,
                unlocked: false,
                progress: 0,
                target: 300
            },
            rainbow: {
                id: 'rainbow',
                name: 'Rainbow Master',
                description: 'Clear all 6 colors in one game',
                icon: '🌈',
                points: 60,
                unlocked: false,
                progress: 0,
                target: 6,
                clearedColors: new Set()
            },
            speedDemon: {
                id: 'speedDemon',
                name: 'Speed Demon',
                description: 'Clear 10 stacks in 60 seconds',
                icon: '⚡',
                points: 80,
                unlocked: false,
                progress: 0,
                target: 10,
                timeWindow: []
            },
            noMiss: {
                id: 'noMiss',
                name: 'No Miss',
                description: 'Place 20 pieces perfectly',
                icon: '🎪',
                points: 70,
                unlocked: false,
                progress: 0,
                target: 20
            },
            powerUser: {
                id: 'powerUser',
                name: 'Power User',
                description: 'Use all power-ups in one game',
                icon: '💪',
                points: 90,
                unlocked: false,
                progress: 0,
                target: 6,
                usedPowerUps: new Set()
            }
        };
        
        this.loadAchievements();
        this.createAchievementUI();
        this.totalPoints = 0;
        this.calculateTotalPoints();
    }
    
    loadAchievements() {
        const saved = localStorage.getItem('hexagonAchievements');
        if (saved) {
            const data = JSON.parse(saved);
            Object.keys(data).forEach(key => {
                if (this.achievements[key]) {
                    this.achievements[key].unlocked = data[key].unlocked;
                    this.achievements[key].progress = data[key].progress || 0;
                }
            });
        }
    }
    
    saveAchievements() {
        const data = {};
        Object.entries(this.achievements).forEach(([key, achievement]) => {
            data[key] = {
                unlocked: achievement.unlocked,
                progress: achievement.progress
            };
        });
        localStorage.setItem('hexagonAchievements', JSON.stringify(data));
    }
    
    createAchievementUI() {
        // Achievement button
        const achievementBtn = document.createElement('div');
        achievementBtn.id = 'achievement-btn';
        achievementBtn.innerHTML = `
            <span class="achievement-icon">🏆</span>
            <span class="achievement-count">0</span>
        `;
        achievementBtn.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            width: 60px;
            height: 60px;
            background: linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,215,0,0.1));
            backdrop-filter: blur(10px);
            border: 2px solid rgba(255,215,0,0.5);
            border-radius: 15px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s;
            z-index: 200;
        `;
        
        achievementBtn.addEventListener('click', () => this.showAchievementPanel());
        document.getElementById('game-container').appendChild(achievementBtn);
        
        // Achievement panel
        const panel = document.createElement('div');
        panel.id = 'achievement-panel';
        panel.className = 'hidden';
        panel.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 600px;
            max-width: 90%;
            max-height: 80vh;
            background: rgba(0,0,0,0.95);
            backdrop-filter: blur(20px);
            border: 2px solid rgba(255,215,0,0.5);
            border-radius: 20px;
            padding: 30px;
            z-index: 2000;
            overflow-y: auto;
        `;
        
        document.getElementById('game-container').appendChild(panel);
        
        // Styles
        const style = document.createElement('style');
        style.textContent = `
            #achievement-btn:hover {
                transform: scale(1.1);
                border-color: rgba(255,215,0,0.8);
            }
            
            .achievement-icon {
                font-size: 30px;
            }
            
            .achievement-count {
                font-size: 14px;
                color: #ffd700;
                font-weight: bold;
            }
            
            .achievement-item {
                background: rgba(255,255,255,0.05);
                border: 1px solid rgba(255,255,255,0.2);
                border-radius: 15px;
                padding: 15px;
                margin-bottom: 15px;
                display: flex;
                gap: 15px;
                transition: all 0.3s;
            }
            
            .achievement-item.unlocked {
                background: linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,215,0,0.1));
                border-color: rgba(255,215,0,0.5);
            }
            
            .achievement-item:hover {
                transform: translateX(5px);
            }
            
            .achievement-icon-box {
                font-size: 40px;
                width: 60px;
                height: 60px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .achievement-info {
                flex: 1;
                color: white;
            }
            
            .achievement-name {
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 5px;
            }
            
            .achievement-desc {
                font-size: 14px;
                color: rgba(255,255,255,0.7);
                margin-bottom: 8px;
            }
            
            .achievement-progress {
                height: 8px;
                background: rgba(255,255,255,0.1);
                border-radius: 4px;
                overflow: hidden;
            }
            
            .achievement-progress-bar {
                height: 100%;
                background: linear-gradient(90deg, #ffd700, #ffed4e);
                transition: width 0.3s;
            }
            
            .achievement-points {
                font-size: 16px;
                color: #ffd700;
                font-weight: bold;
            }
            
            .achievement-notification {
                position: fixed;
                top: 100px;
                right: -400px;
                width: 350px;
                background: linear-gradient(135deg, rgba(255,215,0,0.9), rgba(255,140,0,0.9));
                color: white;
                padding: 20px;
                border-radius: 15px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.5);
                z-index: 3000;
                animation: slideIn 0.5s forwards, slideOut 0.5s 3s forwards;
            }
            
            @keyframes slideIn {
                to { right: 20px; }
            }
            
            @keyframes slideOut {
                to { right: -400px; }
            }
            
            .achievement-panel-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
                color: white;
            }
            
            .achievement-panel-title {
                font-size: 28px;
                font-weight: bold;
                color: #ffd700;
            }
            
            .achievement-close-btn {
                font-size: 24px;
                cursor: pointer;
                color: white;
                transition: transform 0.3s;
            }
            
            .achievement-close-btn:hover {
                transform: scale(1.2);
            }
            
            .achievement-total-points {
                text-align: center;
                font-size: 20px;
                color: #ffd700;
                margin-bottom: 20px;
                padding: 10px;
                background: rgba(255,215,0,0.1);
                border-radius: 10px;
            }
        `;
        document.head.appendChild(style);
        
        this.updateAchievementCount();
    }
    
    showAchievementPanel() {
        const panel = document.getElementById('achievement-panel');
        
        let html = `
            <div class="achievement-panel-header">
                <div class="achievement-panel-title">🏆 Achievements</div>
                <div class="achievement-close-btn" onclick="document.getElementById('achievement-panel').classList.add('hidden')">✖</div>
            </div>
            <div class="achievement-total-points">Total Points: ${this.totalPoints}</div>
        `;
        
        Object.values(this.achievements).forEach(achievement => {
            const progress = Math.min(100, (achievement.progress / achievement.target) * 100);
            html += `
                <div class="achievement-item ${achievement.unlocked ? 'unlocked' : ''}">
                    <div class="achievement-icon-box">${achievement.icon}</div>
                    <div class="achievement-info">
                        <div class="achievement-name">${achievement.name}</div>
                        <div class="achievement-desc">${achievement.description}</div>
                        <div class="achievement-progress">
                            <div class="achievement-progress-bar" style="width: ${progress}%"></div>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-top: 5px;">
                            <span style="font-size: 12px; color: rgba(255,255,255,0.5);">
                                ${achievement.progress}/${achievement.target}
                            </span>
                            <span class="achievement-points">+${achievement.points} pts</span>
                        </div>
                    </div>
                </div>
            `;
        });
        
        panel.innerHTML = html;
        panel.classList.remove('hidden');
    }
    
    checkAchievement(type, value = 1) {
        switch(type) {
            case 'stack_cleared':
                this.updateProgress('firstStack', 1);
                this.updateProgress('perfectClear', 1);
                this.checkSpeedDemon();
                break;
            
            case 'combo':
                if (value >= 5) {
                    this.updateProgress('combo5', value);
                }
                break;
            
            case 'score':
                if (value >= 1000) {
                    this.updateProgress('score1000', value);
                }
                break;
            
            case 'level':
                if (value >= 5) {
                    this.updateProgress('level5', value);
                }
                break;
            
            case 'time_survived':
                this.updateProgress('survivor', value);
                break;
            
            case 'color_cleared':
                if (this.achievements.rainbow.clearedColors) {
                    this.achievements.rainbow.clearedColors.add(value);
                    this.updateProgress('rainbow', this.achievements.rainbow.clearedColors.size);
                }
                break;
            
            case 'perfect_placement':
                this.updateProgress('noMiss', 1);
                break;
            
            case 'power_up_used':
                if (this.achievements.powerUser.usedPowerUps) {
                    this.achievements.powerUser.usedPowerUps.add(value);
                    this.updateProgress('powerUser', this.achievements.powerUser.usedPowerUps.size);
                }
                break;
        }
    }
    
    checkSpeedDemon() {
        const now = Date.now();
        const achievement = this.achievements.speedDemon;
        
        if (!achievement.timeWindow) {
            achievement.timeWindow = [];
        }
        
        achievement.timeWindow.push(now);
        achievement.timeWindow = achievement.timeWindow.filter(time => now - time < 60000);
        
        if (achievement.timeWindow.length >= 10) {
            this.updateProgress('speedDemon', 10);
        }
    }
    
    updateProgress(achievementId, value) {
        const achievement = this.achievements[achievementId];
        if (!achievement || achievement.unlocked) return;
        
        achievement.progress = Math.min(achievement.target, value);
        
        if (achievement.progress >= achievement.target && !achievement.unlocked) {
            this.unlockAchievement(achievementId);
        }
        
        this.saveAchievements();
    }
    
    unlockAchievement(achievementId) {
        const achievement = this.achievements[achievementId];
        if (!achievement || achievement.unlocked) return;
        
        achievement.unlocked = true;
        achievement.progress = achievement.target;
        this.totalPoints += achievement.points;
        
        // Show notification
        this.showAchievementNotification(achievement);
        
        // Update UI
        this.updateAchievementCount();
        
        // Play sound
        if (this.gameController.soundManager) {
            this.gameController.soundManager.play('achievement');
        }
        
        // Save
        this.saveAchievements();
    }
    
    showAchievementNotification(achievement) {
        const notification = document.createElement('div');
        notification.className = 'achievement-notification';
        notification.innerHTML = `
            <div style="font-size: 20px; font-weight: bold; margin-bottom: 10px;">
                🏆 Achievement Unlocked!
            </div>
            <div style="display: flex; align-items: center; gap: 15px;">
                <div style="font-size: 40px;">${achievement.icon}</div>
                <div>
                    <div style="font-size: 18px; font-weight: bold;">${achievement.name}</div>
                    <div style="font-size: 14px; opacity: 0.9;">${achievement.description}</div>
                    <div style="font-size: 16px; margin-top: 5px;">+${achievement.points} points</div>
                </div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 4000);
    }
    
    updateAchievementCount() {
        const unlocked = Object.values(this.achievements).filter(a => a.unlocked).length;
        const total = Object.keys(this.achievements).length;
        
        const countElement = document.querySelector('.achievement-count');
        if (countElement) {
            countElement.textContent = `${unlocked}/${total}`;
        }
    }
    
    calculateTotalPoints() {
        this.totalPoints = Object.values(this.achievements)
            .filter(a => a.unlocked)
            .reduce((sum, a) => sum + a.points, 0);
    }
    
    reset() {
        // Reset per-game achievements
        this.achievements.rainbow.clearedColors = new Set();
        this.achievements.powerUser.usedPowerUps = new Set();
        this.achievements.speedDemon.timeWindow = [];
        this.achievements.perfectClear.progress = 0;
        this.achievements.noMiss.progress = 0;
    }
}