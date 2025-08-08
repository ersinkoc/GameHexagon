export class ChallengeSystem {
    constructor(gameController) {
        this.gameController = gameController;
        this.dailyChallenge = null;
        this.weeklyChallenge = null;
        this.leaderboard = [];
        this.playerStats = {
            dailyBest: 0,
            weeklyBest: 0,
            totalChallenges: 0,
            streak: 0
        };
        
        this.challenges = {
            speedRun: {
                name: 'Speed Run',
                description: 'Score 2000 points in 2 minutes',
                icon: '⚡',
                timeLimit: 120,
                targetScore: 2000,
                reward: 500
            },
            perfectionist: {
                name: 'Perfectionist',
                description: 'Complete 5 minutes without auto-placement',
                icon: '💎',
                duration: 300,
                reward: 750
            },
            colorMaster: {
                name: 'Color Master',
                description: 'Clear only one color for entire game',
                icon: '🎨',
                restriction: 'single_color',
                reward: 1000
            },
            comboKing: {
                name: 'Combo King',
                description: 'Achieve 10x combo',
                icon: '👑',
                targetCombo: 10,
                reward: 600
            },
            survivor: {
                name: 'Survivor',
                description: 'Survive 10 minutes on hard mode',
                icon: '🛡️',
                duration: 600,
                difficulty: 'hard',
                reward: 1200
            },
            noPowerUps: {
                name: 'Pure Skill',
                description: 'Score 3000 without using power-ups',
                icon: '🚫',
                targetScore: 3000,
                restriction: 'no_powerups',
                reward: 900
            }
        };
        
        this.initializeChallenges();
        this.createChallengeUI();
        this.loadLeaderboard();
    }
    
    initializeChallenges() {
        // Get today's challenge
        const today = new Date().toDateString();
        const savedDaily = localStorage.getItem('dailyChallenge');
        
        if (savedDaily) {
            const saved = JSON.parse(savedDaily);
            if (saved.date === today) {
                this.dailyChallenge = saved.challenge;
            } else {
                this.generateDailyChallenge();
            }
        } else {
            this.generateDailyChallenge();
        }
        
        // Get weekly challenge
        this.generateWeeklyChallenge();
    }
    
    generateDailyChallenge() {
        const challenges = Object.keys(this.challenges);
        const randomIndex = Math.floor(Math.random() * challenges.length);
        const challengeKey = challenges[randomIndex];
        
        this.dailyChallenge = {
            ...this.challenges[challengeKey],
            key: challengeKey,
            type: 'daily',
            multiplier: 2, // Double rewards for daily
            completed: false
        };
        
        // Save to localStorage
        localStorage.setItem('dailyChallenge', JSON.stringify({
            date: new Date().toDateString(),
            challenge: this.dailyChallenge
        }));
    }
    
    generateWeeklyChallenge() {
        // Special weekly challenges - harder but better rewards
        const weeklySpecials = [
            {
                name: 'Marathon',
                description: 'Score 10000 points in endless mode',
                icon: '🏃',
                targetScore: 10000,
                reward: 2500
            },
            {
                name: 'Flawless',
                description: 'Complete 15 minutes without losing a hexagon',
                icon: '✨',
                duration: 900,
                reward: 3000
            },
            {
                name: 'Grand Master',
                description: 'Reach level 15',
                icon: '🏆',
                targetLevel: 15,
                reward: 2000
            }
        ];
        
        const weekNumber = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
        const weeklyIndex = weekNumber % weeklySpecials.length;
        
        this.weeklyChallenge = {
            ...weeklySpecials[weeklyIndex],
            key: 'weekly_' + weeklyIndex,
            type: 'weekly',
            multiplier: 3,
            completed: false
        };
    }
    
    createChallengeUI() {
        // Challenge button
        const challengeBtn = document.createElement('div');
        challengeBtn.id = 'challenge-btn';
        challengeBtn.innerHTML = `
            <span class="challenge-icon">🎯</span>
            <span class="challenge-label">Challenges</span>
        `;
        challengeBtn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 15px 25px;
            background: linear-gradient(135deg, #ff6b6b, #ffd93d);
            border-radius: 25px;
            cursor: pointer;
            font-weight: bold;
            color: white;
            box-shadow: 0 5px 20px rgba(255, 107, 107, 0.4);
            transition: all 0.3s;
            z-index: 200;
            animation: pulse 2s infinite;
        `;
        
        challengeBtn.addEventListener('click', () => this.showChallengePanel());
        document.getElementById('game-container').appendChild(challengeBtn);
        
        // Challenge panel
        const panel = document.createElement('div');
        panel.id = 'challenge-panel';
        panel.className = 'hidden';
        panel.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 700px;
            max-width: 90%;
            max-height: 80vh;
            background: linear-gradient(135deg, rgba(15, 12, 41, 0.98), rgba(48, 43, 99, 0.98));
            backdrop-filter: blur(20px);
            border: 2px solid rgba(255, 107, 107, 0.5);
            border-radius: 30px;
            padding: 40px;
            z-index: 2000;
            overflow-y: auto;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        `;
        
        document.getElementById('game-container').appendChild(panel);
        
        // Leaderboard display
        const leaderboardDisplay = document.createElement('div');
        leaderboardDisplay.id = 'leaderboard-display';
        leaderboardDisplay.style.cssText = `
            position: fixed;
            right: 20px;
            top: 50%;
            transform: translateY(-50%);
            width: 200px;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 215, 0, 0.3);
            border-radius: 15px;
            padding: 20px;
            z-index: 150;
            display: none;
        `;
        document.getElementById('game-container').appendChild(leaderboardDisplay);
        
        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            #challenge-btn:hover {
                transform: scale(1.1);
                box-shadow: 0 8px 30px rgba(255, 107, 107, 0.6);
            }
            
            .challenge-card {
                background: rgba(255, 255, 255, 0.05);
                border: 2px solid rgba(255, 255, 255, 0.2);
                border-radius: 20px;
                padding: 20px;
                margin-bottom: 20px;
                transition: all 0.3s;
            }
            
            .challenge-card.daily {
                border-color: rgba(255, 215, 0, 0.5);
                background: linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05));
            }
            
            .challenge-card.weekly {
                border-color: rgba(255, 107, 107, 0.5);
                background: linear-gradient(135deg, rgba(255, 107, 107, 0.1), rgba(255, 107, 107, 0.05));
            }
            
            .challenge-card:hover {
                transform: translateY(-5px);
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            }
            
            .challenge-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 15px;
            }
            
            .challenge-title {
                font-size: 24px;
                font-weight: bold;
                color: white;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .challenge-reward {
                background: linear-gradient(135deg, #ffd700, #ffed4e);
                color: #333;
                padding: 5px 15px;
                border-radius: 15px;
                font-weight: bold;
            }
            
            .challenge-description {
                color: rgba(255, 255, 255, 0.8);
                margin-bottom: 15px;
                font-size: 16px;
            }
            
            .challenge-progress {
                height: 10px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 5px;
                overflow: hidden;
                margin-bottom: 10px;
            }
            
            .challenge-progress-bar {
                height: 100%;
                background: linear-gradient(90deg, #4caf50, #8bc34a);
                transition: width 0.3s;
            }
            
            .challenge-status {
                display: flex;
                justify-content: space-between;
                font-size: 14px;
                color: rgba(255, 255, 255, 0.6);
            }
            
            .leaderboard-title {
                font-size: 20px;
                font-weight: bold;
                color: #ffd700;
                margin-bottom: 15px;
                text-align: center;
            }
            
            .leaderboard-entry {
                display: flex;
                justify-content: space-between;
                padding: 10px;
                margin-bottom: 5px;
                background: rgba(255, 255, 255, 0.05);
                border-radius: 10px;
                color: white;
            }
            
            .leaderboard-entry.player {
                background: linear-gradient(135deg, rgba(76, 175, 80, 0.2), rgba(139, 195, 74, 0.2));
                border: 1px solid rgba(76, 175, 80, 0.5);
            }
            
            .leaderboard-rank {
                font-weight: bold;
                color: #ffd700;
            }
            
            .challenge-start-btn {
                width: 100%;
                padding: 15px;
                background: linear-gradient(135deg, #4caf50, #8bc34a);
                color: white;
                border: none;
                border-radius: 15px;
                font-size: 18px;
                font-weight: bold;
                cursor: pointer;
                transition: all 0.3s;
                margin-top: 15px;
            }
            
            .challenge-start-btn:hover:not(:disabled) {
                transform: scale(1.05);
                box-shadow: 0 5px 20px rgba(76, 175, 80, 0.4);
            }
            
            .challenge-start-btn:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
            
            .challenge-active-indicator {
                position: fixed;
                top: 100px;
                left: 50%;
                transform: translateX(-50%);
                background: linear-gradient(135deg, #ff6b6b, #ffd93d);
                color: white;
                padding: 10px 30px;
                border-radius: 20px;
                font-weight: bold;
                z-index: 300;
                animation: slideDown 0.5s ease-out;
            }
            
            @keyframes slideDown {
                from {
                    transform: translateX(-50%) translateY(-100px);
                    opacity: 0;
                }
                to {
                    transform: translateX(-50%) translateY(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    showChallengePanel() {
        const panel = document.getElementById('challenge-panel');
        
        let html = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
                <h2 style="font-size: 32px; color: white; margin: 0;">🎯 Challenges</h2>
                <div class="achievement-close-btn" onclick="document.getElementById('challenge-panel').classList.add('hidden')" style="font-size: 24px; cursor: pointer; color: white;">✖</div>
            </div>
        `;
        
        // Daily Challenge
        if (this.dailyChallenge) {
            const progress = this.getChallengeProgress(this.dailyChallenge);
            html += `
                <div class="challenge-card daily">
                    <div class="challenge-header">
                        <div class="challenge-title">
                            <span style="font-size: 40px;">${this.dailyChallenge.icon}</span>
                            <span>Daily: ${this.dailyChallenge.name}</span>
                        </div>
                        <div class="challenge-reward">🏅 ${this.dailyChallenge.reward * this.dailyChallenge.multiplier}</div>
                    </div>
                    <div class="challenge-description">${this.dailyChallenge.description}</div>
                    <div class="challenge-progress">
                        <div class="challenge-progress-bar" style="width: ${progress}%"></div>
                    </div>
                    <div class="challenge-status">
                        <span>Progress: ${Math.floor(progress)}%</span>
                        <span>${this.dailyChallenge.completed ? '✅ Completed' : '⏳ In Progress'}</span>
                    </div>
                    ${!this.dailyChallenge.completed ? 
                        `<button class="challenge-start-btn" onclick="window.hexagonGame.challengeSystem.startChallenge('daily')">
                            Start Daily Challenge
                        </button>` : ''}
                </div>
            `;
        }
        
        // Weekly Challenge
        if (this.weeklyChallenge) {
            const progress = this.getChallengeProgress(this.weeklyChallenge);
            html += `
                <div class="challenge-card weekly">
                    <div class="challenge-header">
                        <div class="challenge-title">
                            <span style="font-size: 40px;">${this.weeklyChallenge.icon}</span>
                            <span>Weekly: ${this.weeklyChallenge.name}</span>
                        </div>
                        <div class="challenge-reward">🏆 ${this.weeklyChallenge.reward * this.weeklyChallenge.multiplier}</div>
                    </div>
                    <div class="challenge-description">${this.weeklyChallenge.description}</div>
                    <div class="challenge-progress">
                        <div class="challenge-progress-bar" style="width: ${progress}%"></div>
                    </div>
                    <div class="challenge-status">
                        <span>Progress: ${Math.floor(progress)}%</span>
                        <span>${this.weeklyChallenge.completed ? '✅ Completed' : '⏳ In Progress'}</span>
                    </div>
                    ${!this.weeklyChallenge.completed ? 
                        `<button class="challenge-start-btn" onclick="window.hexagonGame.challengeSystem.startChallenge('weekly')">
                            Start Weekly Challenge
                        </button>` : ''}
                </div>
            `;
        }
        
        // Player Stats
        html += `
            <div style="margin-top: 30px; padding: 20px; background: rgba(255, 255, 255, 0.05); border-radius: 15px;">
                <h3 style="color: #ffd700; margin-bottom: 15px;">Your Stats</h3>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; color: white;">
                    <div>Daily Best: <span style="color: #4caf50; font-weight: bold;">${this.playerStats.dailyBest}</span></div>
                    <div>Weekly Best: <span style="color: #4caf50; font-weight: bold;">${this.playerStats.weeklyBest}</span></div>
                    <div>Challenges Completed: <span style="color: #4caf50; font-weight: bold;">${this.playerStats.totalChallenges}</span></div>
                    <div>Current Streak: <span style="color: #4caf50; font-weight: bold;">${this.playerStats.streak} days</span></div>
                </div>
            </div>
        `;
        
        panel.innerHTML = html;
        panel.classList.remove('hidden');
    }
    
    startChallenge(type) {
        const challenge = type === 'daily' ? this.dailyChallenge : this.weeklyChallenge;
        if (!challenge || challenge.completed) return;
        
        // Set active challenge
        this.activeChallenge = challenge;
        this.activeChallengeType = type;
        
        // Show indicator
        this.showChallengeIndicator(challenge);
        
        // Apply challenge restrictions
        this.applyChallengeRestrictions(challenge);
        
        // Start the game with challenge mode
        this.gameController.startGame();
        
        // Close panel
        document.getElementById('challenge-panel').classList.add('hidden');
        
        // Show leaderboard
        this.showLeaderboard();
    }
    
    showChallengeIndicator(challenge) {
        const indicator = document.createElement('div');
        indicator.className = 'challenge-active-indicator';
        indicator.innerHTML = `${challenge.icon} ${challenge.name} Challenge Active`;
        document.body.appendChild(indicator);
        
        setTimeout(() => {
            if (indicator.parentElement) {
                indicator.remove();
            }
        }, 5000);
    }
    
    applyChallengeRestrictions(challenge) {
        if (challenge.difficulty) {
            this.gameController.difficulty = challenge.difficulty;
        }
        
        if (challenge.timeLimit) {
            this.gameController.gameTime = challenge.timeLimit;
        }
        
        if (challenge.restriction === 'no_powerups' && this.gameController.powerUpSystem) {
            // Disable power-ups
            document.getElementById('power-up-container').style.display = 'none';
        }
        
        if (challenge.restriction === 'single_color') {
            // Track allowed color
            this.allowedColor = null;
        }
    }
    
    updateChallengeProgress() {
        if (!this.activeChallenge) return;
        
        let completed = false;
        
        // Check various challenge conditions
        if (this.activeChallenge.targetScore && this.gameController.score >= this.activeChallenge.targetScore) {
            completed = true;
        }
        
        if (this.activeChallenge.targetCombo && this.gameController.maxCombo >= this.activeChallenge.targetCombo) {
            completed = true;
        }
        
        if (this.activeChallenge.targetLevel && this.gameController.level >= this.activeChallenge.targetLevel) {
            completed = true;
        }
        
        if (completed) {
            this.completeChallenge();
        }
    }
    
    completeChallenge() {
        if (!this.activeChallenge) return;
        
        this.activeChallenge.completed = true;
        const reward = this.activeChallenge.reward * this.activeChallenge.multiplier;
        
        // Add reward to score
        this.gameController.score += reward;
        this.gameController.uiManager.updateScore(this.gameController.score);
        
        // Update stats
        this.playerStats.totalChallenges++;
        if (this.activeChallengeType === 'daily') {
            this.playerStats.dailyBest = Math.max(this.playerStats.dailyBest, this.gameController.score);
            this.playerStats.streak++;
        } else {
            this.playerStats.weeklyBest = Math.max(this.playerStats.weeklyBest, this.gameController.score);
        }
        
        // Save stats
        localStorage.setItem('challengeStats', JSON.stringify(this.playerStats));
        
        // Show completion notification
        this.showChallengeComplete(this.activeChallenge, reward);
        
        // Update leaderboard
        this.updateLeaderboard(this.gameController.score);
        
        // Play sound
        if (this.gameController.soundManager) {
            this.gameController.soundManager.play('achievement');
        }
        
        this.activeChallenge = null;
        this.activeChallengeType = null;
    }
    
    showChallengeComplete(challenge, reward) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #ffd700, #ff6b6b);
            color: white;
            padding: 30px 50px;
            border-radius: 25px;
            font-size: 24px;
            font-weight: bold;
            z-index: 5000;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            animation: challengeComplete 2s ease-out;
        `;
        
        notification.innerHTML = `
            <div style="font-size: 50px; margin-bottom: 15px;">${challenge.icon}</div>
            <div>Challenge Complete!</div>
            <div style="font-size: 20px; margin-top: 10px;">+${reward} points</div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
    
    getChallengeProgress(challenge) {
        // Calculate progress based on current game state
        if (challenge.targetScore) {
            return Math.min(100, (this.gameController.score / challenge.targetScore) * 100);
        }
        if (challenge.targetCombo) {
            return Math.min(100, (this.gameController.maxCombo / challenge.targetCombo) * 100);
        }
        if (challenge.targetLevel) {
            return Math.min(100, (this.gameController.level / challenge.targetLevel) * 100);
        }
        if (challenge.duration) {
            const elapsed = this.gameController.difficultySettings[this.gameController.difficulty].gameTime - this.gameController.gameTime;
            return Math.min(100, (elapsed / challenge.duration) * 100);
        }
        return 0;
    }
    
    loadLeaderboard() {
        const saved = localStorage.getItem('hexagonLeaderboard');
        if (saved) {
            this.leaderboard = JSON.parse(saved);
        } else {
            // Generate fake leaderboard
            this.leaderboard = [
                { name: 'ProPlayer', score: 15000 },
                { name: 'HexMaster', score: 12000 },
                { name: 'PuzzleKing', score: 10000 },
                { name: 'ColorWizard', score: 8500 },
                { name: 'ComboQueen', score: 7000 }
            ];
        }
    }
    
    updateLeaderboard(score) {
        const playerName = 'You';
        const playerEntry = { name: playerName, score: score, isPlayer: true };
        
        // Add player score to leaderboard
        this.leaderboard.push(playerEntry);
        this.leaderboard.sort((a, b) => b.score - a.score);
        this.leaderboard = this.leaderboard.slice(0, 10); // Keep top 10
        
        // Save leaderboard
        localStorage.setItem('hexagonLeaderboard', JSON.stringify(this.leaderboard));
        
        // Update display
        this.showLeaderboard();
    }
    
    showLeaderboard() {
        const display = document.getElementById('leaderboard-display');
        
        let html = `<div class="leaderboard-title">🏆 Leaderboard</div>`;
        
        this.leaderboard.forEach((entry, index) => {
            html += `
                <div class="leaderboard-entry ${entry.isPlayer ? 'player' : ''}">
                    <span class="leaderboard-rank">#${index + 1}</span>
                    <span>${entry.name}</span>
                    <span style="color: #ffd700;">${entry.score}</span>
                </div>
            `;
        });
        
        display.innerHTML = html;
        display.style.display = 'block';
    }
    
    hideLeaderboard() {
        document.getElementById('leaderboard-display').style.display = 'none';
    }
}