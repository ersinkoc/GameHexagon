export class ColorPiece {
    constructor(scene, color, colorHex) {
        this.scene = scene;
        this.color = color;
        this.colorHex = colorHex;
        this.radius = 0.8;
        this.height = 0.3;
        
        this.createMesh();
        this.isDragging = false;
        this.originalPosition = new THREE.Vector3();
    }
    
    createMesh() {
        const geometry = new THREE.CylinderGeometry(
            this.radius,
            this.radius,
            this.height,
            6
        );
        
        const material = new THREE.MeshPhongMaterial({
            color: this.colorHex,
            emissive: this.colorHex,
            emissiveIntensity: 0.3,
            shininess: 150,
            transparent: true,
            opacity: 0.95
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        
        const glowGeometry = new THREE.CylinderGeometry(
            this.radius * 1.1,
            this.radius * 1.1,
            this.height * 0.9,
            6
        );
        
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: this.colorHex,
            transparent: true,
            opacity: 0.3,
            side: THREE.BackSide
        });
        
        this.glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
        this.mesh.add(this.glowMesh);
        
        this.mesh.userData = {
            type: 'colorPiece',
            color: this.color,
            piece: this
        };
    }
    
    setPosition(x, y, z) {
        this.mesh.position.set(x, y, z);
        this.originalPosition.copy(this.mesh.position);
    }
    
    startDrag() {
        this.isDragging = true;
        this.mesh.scale.set(1.2, 1.2, 1.2);
        
        gsap.to(this.mesh.material, {
            emissiveIntensity: 0.5,
            duration: 0.2
        });
        
        gsap.to(this.glowMesh.material, {
            opacity: 0.5,
            duration: 0.2
        });
    }
    
    updateDragPosition(x, y, z) {
        if (!this.isDragging) return;
        
        gsap.to(this.mesh.position, {
            x: x,
            y: y + 1,
            z: z,
            duration: 0.1,
            ease: "power2.out"
        });
    }
    
    endDrag(success = false) {
        this.isDragging = false;
        
        if (success) {
            this.animatePlacement();
        } else {
            this.returnToOrigin();
        }
        
        gsap.to(this.mesh.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 0.3,
            ease: "back.out(1.7)"
        });
        
        gsap.to(this.mesh.material, {
            emissiveIntensity: 0.3,
            duration: 0.3
        });
        
        gsap.to(this.glowMesh.material, {
            opacity: 0.3,
            duration: 0.3
        });
    }
    
    returnToOrigin() {
        gsap.to(this.mesh.position, {
            x: this.originalPosition.x,
            y: this.originalPosition.y,
            z: this.originalPosition.z,
            duration: 0.5,
            ease: "back.out(1.7)"
        });
    }
    
    animatePlacement() {
        const startScale = this.mesh.scale.x;
        
        gsap.to(this.mesh.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 0.3,
            ease: "back.in(2)",
            onComplete: () => {
                this.dispose();
            }
        });
        
        gsap.to(this.mesh.rotation, {
            y: Math.PI * 2,
            duration: 0.3,
            ease: "power2.in"
        });
    }
    
    hover() {
        if (this.isDragging) return;
        
        gsap.to(this.mesh.position, {
            y: this.originalPosition.y + 0.3,
            duration: 0.2,
            ease: "power2.out"
        });
        
        gsap.to(this.mesh.rotation, {
            y: Math.PI / 6,
            duration: 0.2,
            ease: "power2.out"
        });
    }
    
    unhover() {
        if (this.isDragging) return;
        
        gsap.to(this.mesh.position, {
            y: this.originalPosition.y,
            duration: 0.2,
            ease: "power2.out"
        });
        
        gsap.to(this.mesh.rotation, {
            y: 0,
            duration: 0.2,
            ease: "power2.out"
        });
    }
    
    pulse() {
        const timeline = gsap.timeline();
        
        timeline.to(this.mesh.scale, {
            x: 1.3,
            y: 0.7,
            z: 1.3,
            duration: 0.2,
            ease: "power2.out"
        });
        
        timeline.to(this.mesh.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 0.3,
            ease: "elastic.out(1, 0.5)"
        });
        
        timeline.to(this.glowMesh.material, {
            opacity: 0.6,
            duration: 0.2,
            ease: "power2.out"
        }, 0);
        
        timeline.to(this.glowMesh.material, {
            opacity: 0.3,
            duration: 0.3,
            ease: "power2.out"
        }, 0.2);
    }
    
    dispose() {
        this.scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        this.glowMesh.geometry.dispose();
        this.glowMesh.material.dispose();
    }
}

export class ColorQueue {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.pieces = [];
        this.colors = ['red', 'green', 'blue', 'yellow', 'purple', 'gray'];
        this.colorValues = {
            red: 0xff0000,       // Kırmızı
            green: 0x00ff00,     // Yeşil
            blue: 0x0000ff,      // Mavi
            yellow: 0xffff00,    // Sarı
            purple: 0x800080,    // Mor
            gray: 0x808080       // Gri - hiçbirine benzemiyor
        };
        
        this.queueSize = 3;
        // No more 3D pieces in scene - just UI elements
    }
    
    generateQueue() {
        this.clearQueue();
        
        console.log('[DEBUG] Available colors:', this.colors);
        console.log('[DEBUG] Color values:', this.colorValues);
        
        for (let i = 0; i < this.queueSize; i++) {
            const randomColor = this.colors[Math.floor(Math.random() * this.colors.length)];
            const colorHex = this.colorValues[randomColor];
            
            console.log('[DEBUG] Generated color:', randomColor, 'Hex value:', colorHex);
            
            // Just store the color data, no 3D mesh
            this.pieces.push({
                color: randomColor,
                colorHex: colorHex
            });
        }
        
        console.log('[DEBUG] Generated queue pieces:', this.pieces);
    }
    
    removePiece(index) {
        if (index >= 0 && index < this.pieces.length) {
            console.log('[DEBUG] Removing piece at index', index, 'color:', this.pieces[index].color);
            this.pieces.splice(index, 1);
            console.log('[DEBUG] Queue now has', this.pieces.length, 'pieces remaining');
        }
    }
    
    removePieceByColor(color) {
        console.log('[DEBUG] Trying to remove piece by color:', color);
        console.log('[DEBUG] Current queue pieces:', this.pieces.map(p => p.color));
        
        const index = this.pieces.findIndex(p => p.color === color);
        if (index !== -1) {
            console.log('[DEBUG] Found piece', color, 'at index', index, '- removing it');
            this.pieces.splice(index, 1);
            console.log('[DEBUG] Queue after removal:', this.pieces.map(p => p.color));
            return true;
        } else {
            console.log('[DEBUG] Could not find piece with color', color, 'in queue!');
            return false;
        }
    }
    
    clearQueue() {
        // No 3D objects to dispose
        this.pieces = [];
    }
    
    isEmpty() {
        return this.pieces.length === 0;
    }
    
    getRandomPiece() {
        if (this.pieces.length === 0) return null;
        return this.pieces[Math.floor(Math.random() * this.pieces.length)];
    }
    
    autoPlace(hexGrid) {
        console.warn('[WARNING] ColorQueue.autoPlace() called - this should NOT happen during timeout!');
        console.log('[DEBUG] ColorQueue had', this.pieces.length, 'pieces to auto-place');
        
        // DO NOT place any pieces - just clear the queue
        // Only GameController.autoPlaceColors() should handle timeout penalty
        this.pieces = [];
        console.log('[DEBUG] ColorQueue cleared without placing pieces');
    }
}