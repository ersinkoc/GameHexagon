import { HexGrid } from './HexGrid.js';
import { ColorQueue } from './ColorPiece.js';
import { GameController } from './GameController.js';
import { EffectsManager } from './EffectsManager.js';
import { UIManager } from './UIManager.js';
import { InputHandler } from './InputHandler.js';
import { OrbitControls } from './OrbitControls.js';

class HexagonGame {
    constructor() {
        this.init();
    }
    
    init() {
        this.setupScene();
        this.setupLighting();
        this.setupCamera();
        this.setupRenderer();
        
        this.hexGrid = new HexGrid(this.scene, 5); // 5 creates a nice 7x7 grid
        this.colorQueue = new ColorQueue(this.scene, this.camera);
        this.effectsManager = new EffectsManager(this.scene, this.camera);
        this.uiManager = new UIManager();
        
        this.gameController = new GameController(
            this.hexGrid,
            this.colorQueue,
            this.uiManager,
            this.effectsManager
        );
        
        // Set game reference for control management
        this.gameController.game = this;
        
        this.inputHandler = new InputHandler(
            this.scene,
            this.camera,
            this.hexGrid,
            this.colorQueue,
            this.gameController
        );
        
        this.setupTutorialButton();
        this.animate();
        
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x0f0c29, 10, 50);
        
        const gradientTexture = this.createGradientTexture();
        this.scene.background = gradientTexture;
    }
    
    createGradientTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 2;
        canvas.height = 512;
        
        const context = canvas.getContext('2d');
        const gradient = context.createLinearGradient(0, 0, 0, 512);
        
        gradient.addColorStop(0, '#0f0c29');
        gradient.addColorStop(0.5, '#302b63');
        gradient.addColorStop(1, '#24243e');
        
        context.fillStyle = gradient;
        context.fillRect(0, 0, 2, 512);
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        return texture;
    }
    
    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        directionalLight.shadow.camera.near = 0.1;
        directionalLight.shadow.camera.far = 50;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
        
        const pointLight1 = new THREE.PointLight(0x667eea, 0.5, 20);
        pointLight1.position.set(-10, 5, -10);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0x764ba2, 0.5, 20);
        pointLight2.position.set(10, 5, 10);
        this.scene.add(pointLight2);
        
        const spotLight = new THREE.SpotLight(0xffffff, 0.3);
        spotLight.position.set(0, 20, 0);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.2;
        spotLight.decay = 2;
        spotLight.distance = 50;
        this.scene.add(spotLight);
    }
    
    setupCamera() {
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        this.camera.position.set(0, 12, 8);
        this.camera.lookAt(0, 0, 0);
        
        this.controls = new OrbitControls(this.camera, document.getElementById('game-canvas'));
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 6;
        this.controls.maxDistance = 20;
        this.controls.maxPolarAngle = Math.PI / 2.2;
        this.controls.minPolarAngle = Math.PI / 4;
        this.controls.enablePan = false;
        this.controls.enableRotate = true;
        this.controls.rotateSpeed = 0.3;
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('game-canvas'),
            antialias: true,
            alpha: false
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
    }
    
    setupTutorialButton() {
        const tutorialBtn = document.getElementById('tutorial-btn');
        if (tutorialBtn) {
            tutorialBtn.addEventListener('click', () => {
                this.uiManager.showTutorial();
            });
        }
    }
    
    animate() {
        requestAnimationFrame(this.animate.bind(this));
        
        this.controls.update();
        this.effectsManager.update();
        
        this.renderer.render(this.scene, this.camera);
    }
    
    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    // Expose game instance globally for challenge system
    window.hexagonGame = null;
    
    window.gsap = {
        to: (target, options) => {
            const duration = (options.duration || 1) * 1000;
            const startTime = Date.now();
            const startValues = {};
            const endValues = {};
            
            for (const key in options) {
                if (key !== 'duration' && key !== 'ease' && key !== 'onComplete') {
                    if (target[key] !== undefined) {
                        startValues[key] = target[key];
                        endValues[key] = options[key];
                    }
                }
            }
            
            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                let easedProgress = progress;
                if (options.ease === 'power2.out') {
                    easedProgress = 1 - Math.pow(1 - progress, 2);
                } else if (options.ease === 'power2.in') {
                    easedProgress = Math.pow(progress, 2);
                } else if (options.ease === 'back.out(1.7)') {
                    const c1 = 1.70158;
                    const c3 = c1 + 1;
                    easedProgress = 1 + c3 * Math.pow(progress - 1, 3) + c1 * Math.pow(progress - 1, 2);
                } else if (options.ease === 'back.in(2)') {
                    const c1 = 2;
                    easedProgress = (c1 + 1) * progress * progress * progress - c1 * progress * progress;
                } else if (options.ease === 'elastic.out(1, 0.5)') {
                    const c4 = (2 * Math.PI) / 3;
                    easedProgress = progress === 0 ? 0 : progress === 1 ? 1 : Math.pow(2, -10 * progress) * Math.sin((progress * 10 - 0.75) * c4) + 1;
                }
                
                for (const key in startValues) {
                    target[key] = startValues[key] + (endValues[key] - startValues[key]) * easedProgress;
                }
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else if (options.onComplete) {
                    options.onComplete();
                }
            };
            
            animate();
        },
        timeline: () => {
            const timeline = {
                animations: [],
                to: function(target, options, position = null) {
                    this.animations.push({ target, options, position });
                    return this;
                },
                play: function() {
                    this.animations.forEach(anim => {
                        window.gsap.to(anim.target, anim.options);
                    });
                }
            };
            return timeline;
        }
    };
    
    window.hexagonGame = new HexagonGame();
});