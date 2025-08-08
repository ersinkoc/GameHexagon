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
            red: 0xff0000,
            green: 0x00ff00,
            blue: 0x0000ff,
            yellow: 0xffff00,
            purple: 0x800080,
            gray: 0x808080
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
    
    createLightningStrike(startX, startY, startZ, endX, endY, endZ, color = 0x00ffff) {
        const segments = 10;
        const points = [];
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const x = startX + (endX - startX) * t + (Math.random() - 0.5) * 2;
            const y = startY + (endY - startY) * t;
            const z = startZ + (endZ - startZ) * t + (Math.random() - 0.5) * 2;
            points.push(new THREE.Vector3(x, y, z));
        }
        
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: color,
            linewidth: 3,
            transparent: true,
            opacity: 1
        });
        
        const lightning = new THREE.Line(geometry, material);
        this.scene.add(lightning);
        
        // Flash effect
        const light = new THREE.PointLight(color, 5, 20);
        light.position.set((startX + endX) / 2, (startY + endY) / 2, (startZ + endZ) / 2);
        this.scene.add(light);
        
        // Animate
        const animate = () => {
            material.opacity -= 0.05;
            light.intensity -= 0.25;
            
            if (material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(lightning);
                this.scene.remove(light);
                geometry.dispose();
                material.dispose();
            }
        };
        
        animate();
    }
    
    createParticleStorm(x, y, z, color = 0xff00ff, particleCount = 100) {
        const particles = [];
        
        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.SphereGeometry(0.05 + Math.random() * 0.05, 4, 4);
            const material = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1,
                emissive: color,
                emissiveIntensity: 0.5
            });
            
            const particle = new THREE.Mesh(geometry, material);
            particle.position.set(
                x + (Math.random() - 0.5) * 10,
                y + Math.random() * 5,
                z + (Math.random() - 0.5) * 10
            );
            
            particle.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.5,
                    -Math.random() * 0.3,
                    (Math.random() - 0.5) * 0.5
                ),
                rotationSpeed: new THREE.Vector3(
                    Math.random() * 0.2,
                    Math.random() * 0.2,
                    Math.random() * 0.2
                ),
                life: 1,
                decay: Math.random() * 0.01 + 0.005
            };
            
            this.scene.add(particle);
            particles.push(particle);
        }
        
        // Storm animation
        const animateStorm = () => {
            let alive = false;
            
            particles.forEach(particle => {
                if (particle.userData.life > 0) {
                    alive = true;
                    
                    // Swirl motion
                    const angle = Date.now() * 0.001;
                    particle.userData.velocity.x = Math.sin(angle) * 0.3;
                    particle.userData.velocity.z = Math.cos(angle) * 0.3;
                    
                    particle.position.add(particle.userData.velocity);
                    particle.rotation.x += particle.userData.rotationSpeed.x;
                    particle.rotation.y += particle.userData.rotationSpeed.y;
                    particle.rotation.z += particle.userData.rotationSpeed.z;
                    
                    particle.userData.life -= particle.userData.decay;
                    particle.material.opacity = particle.userData.life;
                    particle.scale.setScalar(particle.userData.life);
                } else {
                    this.scene.remove(particle);
                    particle.geometry.dispose();
                    particle.material.dispose();
                }
            });
            
            if (alive) {
                requestAnimationFrame(animateStorm);
            }
        };
        
        animateStorm();
    }
    
    createFireworks(x, y, z, colors = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff]) {
        const bursts = 5;
        
        for (let b = 0; b < bursts; b++) {
            setTimeout(() => {
                const color = colors[Math.floor(Math.random() * colors.length)];
                const particleCount = 50;
                
                for (let i = 0; i < particleCount; i++) {
                    const geometry = new THREE.SphereGeometry(0.1, 4, 4);
                    const material = new THREE.MeshBasicMaterial({
                        color: color,
                        transparent: true,
                        opacity: 1
                    });
                    
                    const particle = new THREE.Mesh(geometry, material);
                    particle.position.set(x, y, z);
                    
                    const phi = Math.random() * Math.PI * 2;
                    const theta = Math.random() * Math.PI;
                    const speed = 0.2 + Math.random() * 0.3;
                    
                    particle.userData = {
                        velocity: new THREE.Vector3(
                            Math.sin(theta) * Math.cos(phi) * speed,
                            Math.sin(theta) * Math.sin(phi) * speed,
                            Math.cos(theta) * speed
                        ),
                        life: 1,
                        decay: 0.02
                    };
                    
                    this.scene.add(particle);
                    this.particles.push(particle);
                }
                
                // Flash
                const flash = new THREE.PointLight(color, 3, 15);
                flash.position.set(x, y, z);
                this.scene.add(flash);
                
                setTimeout(() => {
                    this.scene.remove(flash);
                }, 200);
                
            }, b * 300);
        }
    }
    
    createEnergyWave(centerX, centerZ, color = 0x00ffff) {
        const radius = 0.5;
        const height = 0.2;
        const segments = 32;
        
        const geometry = new THREE.RingGeometry(radius, radius + 0.2, segments);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        
        const wave = new THREE.Mesh(geometry, material);
        wave.position.set(centerX, 0.1, centerZ);
        wave.rotation.x = -Math.PI / 2;
        
        this.scene.add(wave);
        
        // Create vertical energy beam
        const beamGeometry = new THREE.CylinderGeometry(0.1, 0.3, 5, 8);
        const beamMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.6
        });
        
        const beam = new THREE.Mesh(beamGeometry, beamMaterial);
        beam.position.set(centerX, 2.5, centerZ);
        
        this.scene.add(beam);
        
        // Animate
        const animate = () => {
            wave.scale.x += 0.2;
            wave.scale.y += 0.2;
            material.opacity -= 0.015;
            
            beam.scale.y += 0.1;
            beam.position.y += 0.1;
            beamMaterial.opacity -= 0.02;
            
            if (material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(wave);
                this.scene.remove(beam);
                geometry.dispose();
                material.dispose();
                beamGeometry.dispose();
                beamMaterial.dispose();
            }
        };
        
        animate();
    }
    
    createMagicCircle(x, z, radius = 3, color = 0xff00ff) {
        const segments = 64;
        const points = [];
        
        // Create outer circle
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            points.push(new THREE.Vector3(
                x + Math.cos(angle) * radius,
                0.1,
                z + Math.sin(angle) * radius
            ));
        }
        
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: color,
            linewidth: 2,
            transparent: true,
            opacity: 1
        });
        
        const circle = new THREE.Line(geometry, material);
        this.scene.add(circle);
        
        // Create inner patterns
        const patterns = [];
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const innerPoints = [
                new THREE.Vector3(x, 0.1, z),
                new THREE.Vector3(
                    x + Math.cos(angle) * radius,
                    0.1,
                    z + Math.sin(angle) * radius
                )
            ];
            
            const lineGeom = new THREE.BufferGeometry().setFromPoints(innerPoints);
            const line = new THREE.Line(lineGeom, material.clone());
            this.scene.add(line);
            patterns.push({ line, geom: lineGeom });
        }
        
        // Add glow
        const glowLight = new THREE.PointLight(color, 2, radius * 2);
        glowLight.position.set(x, 1, z);
        this.scene.add(glowLight);
        
        // Animate
        let rotation = 0;
        const animate = () => {
            rotation += 0.05;
            circle.rotation.y = rotation;
            
            patterns.forEach((pattern, index) => {
                pattern.line.rotation.y = rotation * (index % 2 ? 1 : -1);
            });
            
            material.opacity -= 0.01;
            glowLight.intensity -= 0.02;
            
            if (material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(circle);
                this.scene.remove(glowLight);
                patterns.forEach(pattern => {
                    this.scene.remove(pattern.line);
                    pattern.geom.dispose();
                });
                geometry.dispose();
                material.dispose();
            }
        };
        
        animate();
    }
    
    createComboVisualizer(combo, x, y, z) {
        const colors = [
            0xff0000, // Red
            0xff8800, // Orange
            0xffff00, // Yellow
            0x00ff00, // Green
            0x00ffff, // Cyan
            0x0088ff, // Blue
            0xff00ff  // Magenta
        ];
        
        const color = colors[Math.min(combo - 1, colors.length - 1)];
        
        // Create combo ring
        for (let i = 0; i < combo; i++) {
            const angle = (i / combo) * Math.PI * 2;
            const radius = 2 + combo * 0.2;
            
            setTimeout(() => {
                const geometry = new THREE.SphereGeometry(0.2, 8, 8);
                const material = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    opacity: 1
                });
                
                const sphere = new THREE.Mesh(geometry, material);
                sphere.position.set(
                    x + Math.cos(angle) * radius,
                    y,
                    z + Math.sin(angle) * radius
                );
                
                this.scene.add(sphere);
                
                // Animate inward
                const targetX = x;
                const targetZ = z;
                const animate = () => {
                    sphere.position.x += (targetX - sphere.position.x) * 0.1;
                    sphere.position.z += (targetZ - sphere.position.z) * 0.1;
                    sphere.position.y += 0.05;
                    
                    material.opacity -= 0.02;
                    sphere.scale.multiplyScalar(0.95);
                    
                    if (material.opacity > 0) {
                        requestAnimationFrame(animate);
                    } else {
                        this.scene.remove(sphere);
                        geometry.dispose();
                        material.dispose();
                    }
                };
                
                animate();
            }, i * 50);
        }
        
        // Create combo text
        this.createFloatingText(`COMBO x${combo}!`, x, y + 2, z, color);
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