export class EffectsManager {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.particles = [];
        this.activeEffects = [];
    }
    
    createExplosion(x, y, z, color) {
        const particleCount = 30;
        const colorMap = {
            red: 0xff4444,
            blue: 0x4444ff,
            green: 0x44ff44,
            yellow: 0xffff44,
            purple: 0xff44ff,
            orange: 0xff8844
        };
        
        const particleColor = colorMap[color] || 0xffffff;
        
        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.SphereGeometry(0.1 + Math.random() * 0.1, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: particleColor,
                transparent: true,
                opacity: 1
            });
            
            const particle = new THREE.Mesh(geometry, material);
            particle.position.set(x, y, z);
            
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 0.3,
                Math.random() * 0.4 + 0.2,
                (Math.random() - 0.5) * 0.3
            );
            
            particle.userData = {
                velocity: velocity,
                life: 1,
                decay: Math.random() * 0.02 + 0.01
            };
            
            this.scene.add(particle);
            this.particles.push(particle);
        }
        
        const light = new THREE.PointLight(particleColor, 2, 10);
        light.position.set(x, y, z);
        this.scene.add(light);
        
        const lightFade = {
            intensity: 2,
            light: light
        };
        
        const fadeLight = () => {
            lightFade.intensity -= 0.1;
            light.intensity = Math.max(0, lightFade.intensity);
            
            if (lightFade.intensity > 0) {
                requestAnimationFrame(fadeLight);
            } else {
                this.scene.remove(light);
            }
        };
        
        fadeLight();
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            const userData = particle.userData;
            
            particle.position.add(userData.velocity);
            userData.velocity.y -= 0.01;
            userData.velocity.multiplyScalar(0.98);
            
            userData.life -= userData.decay;
            particle.material.opacity = userData.life;
            particle.scale.setScalar(userData.life);
            
            particle.rotation.x += 0.1;
            particle.rotation.y += 0.1;
            
            if (userData.life <= 0) {
                this.scene.remove(particle);
                particle.geometry.dispose();
                particle.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }
    
    shakeCamera(intensity = 0.5, duration = 300) {
        const originalPosition = this.camera.position.clone();
        const startTime = Date.now();
        
        const shake = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            if (progress < 1) {
                const currentIntensity = intensity * (1 - progress);
                
                this.camera.position.x = originalPosition.x + (Math.random() - 0.5) * currentIntensity;
                this.camera.position.y = originalPosition.y + (Math.random() - 0.5) * currentIntensity;
                this.camera.position.z = originalPosition.z + (Math.random() - 0.5) * currentIntensity;
                
                requestAnimationFrame(shake);
            } else {
                this.camera.position.copy(originalPosition);
            }
        };
        
        shake();
    }
    
    createGlowEffect(mesh, color, duration = 1000) {
        const originalEmissive = mesh.material.emissive ? mesh.material.emissive.getHex() : 0x000000;
        const originalIntensity = mesh.material.emissiveIntensity || 0;
        
        const startTime = Date.now();
        
        const glow = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            if (progress < 1) {
                const intensity = Math.sin(progress * Math.PI) * 0.5;
                mesh.material.emissive = new THREE.Color(color);
                mesh.material.emissiveIntensity = intensity;
                
                requestAnimationFrame(glow);
            } else {
                mesh.material.emissive = new THREE.Color(originalEmissive);
                mesh.material.emissiveIntensity = originalIntensity;
            }
        };
        
        glow();
    }
    
    createRippleEffect(x, z, color) {
        const geometry = new THREE.RingGeometry(0.1, 0.2, 32);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        
        const ripple = new THREE.Mesh(geometry, material);
        ripple.position.set(x, 0.1, z);
        ripple.rotation.x = -Math.PI / 2;
        
        this.scene.add(ripple);
        
        const animate = () => {
            ripple.scale.x += 0.1;
            ripple.scale.y += 0.1;
            material.opacity -= 0.02;
            
            if (material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(ripple);
                geometry.dispose();
                material.dispose();
            }
        };
        
        animate();
    }
    
    createFloatingText(text, x, y, z, color = 0xffffff) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 128;
        
        context.fillStyle = '#ffffff';
        context.font = 'bold 48px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, 128, 64);
        
        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            opacity: 1,
            color: color
        });
        
        const sprite = new THREE.Sprite(material);
        sprite.position.set(x, y, z);
        sprite.scale.set(2, 1, 1);
        
        this.scene.add(sprite);
        
        const startY = y;
        const animate = () => {
            sprite.position.y += 0.02;
            material.opacity -= 0.01;
            
            if (material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(sprite);
                material.dispose();
                texture.dispose();
            }
        };
        
        animate();
    }
    
    createTrail(mesh, color, length = 10) {
        const positions = [];
        const trailGeometry = new THREE.BufferGeometry();
        const trailMaterial = new THREE.LineBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.5
        });
        
        const trail = new THREE.Line(trailGeometry, trailMaterial);
        this.scene.add(trail);
        
        const updateTrail = () => {
            positions.push(mesh.position.clone());
            
            if (positions.length > length) {
                positions.shift();
            }
            
            const points = [];
            positions.forEach((pos, index) => {
                points.push(pos.x, pos.y, pos.z);
            });
            
            trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
            trailGeometry.attributes.position.needsUpdate = true;
        };
        
        return {
            update: updateTrail,
            dispose: () => {
                this.scene.remove(trail);
                trailGeometry.dispose();
                trailMaterial.dispose();
            }
        };
    }
    
    createStarBurst(x, y, z, color) {
        const starCount = 8;
        const angleStep = (Math.PI * 2) / starCount;
        
        for (let i = 0; i < starCount; i++) {
            const angle = i * angleStep;
            const geometry = new THREE.ConeGeometry(0.1, 1, 4);
            const material = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1
            });
            
            const star = new THREE.Mesh(geometry, material);
            star.position.set(x, y, z);
            star.rotation.z = angle;
            
            this.scene.add(star);
            
            const velocity = new THREE.Vector3(
                Math.cos(angle) * 0.2,
                0,
                Math.sin(angle) * 0.2
            );
            
            const animate = () => {
                star.position.add(velocity);
                star.scale.multiplyScalar(0.95);
                material.opacity -= 0.02;
                star.rotation.y += 0.1;
                
                if (material.opacity > 0) {
                    requestAnimationFrame(animate);
                } else {
                    this.scene.remove(star);
                    geometry.dispose();
                    material.dispose();
                }
            };
            
            animate();
        }
    }
    
    update() {
        this.updateParticles();
    }
    
    dispose() {
        this.particles.forEach(particle => {
            this.scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();
        });
        this.particles = [];
    }
}