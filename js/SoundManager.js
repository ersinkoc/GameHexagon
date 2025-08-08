export class SoundManager {
    constructor() {
        this.enabled = true;
        this.context = null;
        this.sounds = {};
        this.musicVolume = 0.3;
        this.effectsVolume = 0.5;
        this.currentMusic = null;
        
        this.initAudioContext();
        this.createSounds();
    }
    
    initAudioContext() {
        try {
            window.AudioContext = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContext();
            
            // Resume context on user interaction
            document.addEventListener('click', () => {
                if (this.context.state === 'suspended') {
                    this.context.resume();
                }
            }, { once: true });
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    createSounds() {
        // Create synthesized sounds
        this.sounds = {
            place: () => this.createTone(440, 0.1, 'sine'),
            clear: () => this.createTone(880, 0.3, 'square', true),
            combo: () => this.createComboSound(),
            levelUp: () => this.createLevelUpSound(),
            powerUp: () => this.createPowerUpSound(),
            click: () => this.createTone(600, 0.05, 'sine'),
            warning: () => this.createTone(220, 0.2, 'sawtooth'),
            gameOver: () => this.createGameOverSound(),
            meteor: () => this.createMeteorSound(),
            achievement: () => this.createAchievementSound()
        };
    }
    
    createTone(frequency, duration, type = 'sine', sweep = false) {
        if (!this.context || !this.enabled) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
        
        if (sweep) {
            oscillator.frequency.exponentialRampToValueAtTime(
                frequency * 2,
                this.context.currentTime + duration
            );
        }
        
        gainNode.gain.setValueAtTime(this.effectsVolume, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.context.currentTime + duration
        );
        
        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + duration);
    }
    
    createComboSound() {
        if (!this.context || !this.enabled) return;
        
        const notes = [523, 659, 784, 1047]; // C, E, G, C (octave higher)
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this.createTone(freq, 0.2, 'sine', false);
            }, i * 50);
        });
    }
    
    createLevelUpSound() {
        if (!this.context || !this.enabled) return;
        
        const notes = [392, 440, 523, 659, 784]; // G, A, C, E, G
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this.createTone(freq, 0.3, 'square', false);
            }, i * 100);
        });
    }
    
    createPowerUpSound() {
        if (!this.context || !this.enabled) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        const filter = this.context.createBiquadFilter();
        
        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(100, this.context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(
            2000,
            this.context.currentTime + 0.5
        );
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(100, this.context.currentTime);
        filter.frequency.exponentialRampToValueAtTime(
            5000,
            this.context.currentTime + 0.5
        );
        
        gainNode.gain.setValueAtTime(this.effectsVolume * 0.5, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.context.currentTime + 0.5
        );
        
        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.5);
    }
    
    createGameOverSound() {
        if (!this.context || !this.enabled) return;
        
        const notes = [440, 415, 392, 349]; // A, G#, G, F
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this.createTone(freq, 0.4, 'sawtooth', false);
            }, i * 150);
        });
    }
    
    createMeteorSound() {
        if (!this.context || !this.enabled) return;
        
        // Create white noise for meteor sound
        const bufferSize = this.context.sampleRate * 0.5;
        const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
        const output = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        
        const whiteNoise = this.context.createBufferSource();
        whiteNoise.buffer = buffer;
        
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, this.context.currentTime);
        filter.frequency.exponentialRampToValueAtTime(
            100,
            this.context.currentTime + 0.5
        );
        
        const gainNode = this.context.createGain();
        gainNode.gain.setValueAtTime(this.effectsVolume * 0.7, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.context.currentTime + 0.5
        );
        
        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        whiteNoise.start(this.context.currentTime);
    }
    
    createAchievementSound() {
        if (!this.context || !this.enabled) return;
        
        const notes = [523, 659, 784, 1047, 1319]; // C major arpeggio
        notes.forEach((freq, i) => {
            setTimeout(() => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                
                osc.connect(gain);
                gain.connect(this.context.destination);
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, this.context.currentTime);
                
                gain.gain.setValueAtTime(this.effectsVolume * 0.3, this.context.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.5);
                
                osc.start(this.context.currentTime);
                osc.stop(this.context.currentTime + 0.5);
            }, i * 50);
        });
    }
    
    playBackgroundMusic() {
        if (!this.context || !this.enabled) return;
        
        // Create a simple looping melody
        const playMelody = () => {
            if (!this.enabled) return;
            
            const melody = [
                { note: 261, duration: 0.5 }, // C
                { note: 293, duration: 0.5 }, // D
                { note: 329, duration: 0.5 }, // E
                { note: 261, duration: 0.5 }, // C
                { note: 261, duration: 0.5 }, // C
                { note: 293, duration: 0.5 }, // D
                { note: 329, duration: 0.5 }, // E
                { note: 261, duration: 0.5 }, // C
                { note: 329, duration: 0.5 }, // E
                { note: 349, duration: 0.5 }, // F
                { note: 392, duration: 1.0 }, // G
            ];
            
            let time = 0;
            melody.forEach(({ note, duration }) => {
                setTimeout(() => {
                    if (this.enabled) {
                        const osc = this.context.createOscillator();
                        const gain = this.context.createGain();
                        
                        osc.connect(gain);
                        gain.connect(this.context.destination);
                        
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(note, this.context.currentTime);
                        
                        gain.gain.setValueAtTime(this.musicVolume * 0.2, this.context.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);
                        
                        osc.start(this.context.currentTime);
                        osc.stop(this.context.currentTime + duration);
                    }
                }, time * 1000);
                time += duration;
            });
            
            // Loop the melody
            this.currentMusic = setTimeout(() => playMelody(), time * 1000);
        };
        
        playMelody();
    }
    
    stopBackgroundMusic() {
        if (this.currentMusic) {
            clearTimeout(this.currentMusic);
            this.currentMusic = null;
        }
    }
    
    play(soundName) {
        if (this.sounds[soundName] && this.enabled) {
            this.sounds[soundName]();
        }
    }
    
    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.stopBackgroundMusic();
        } else if (this.currentMusic === null) {
            this.playBackgroundMusic();
        }
        return this.enabled;
    }
    
    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
    }
    
    setEffectsVolume(volume) {
        this.effectsVolume = Math.max(0, Math.min(1, volume));
    }
}