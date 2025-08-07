export class HexGrid {
    constructor(scene, gridSize = 7) {
        this.scene = scene;
        this.gridSize = gridSize;
        this.hexagons = new Map();
        this.hexRadius = 0.5; // Smaller for better layout
        this.hexHeight = 0.08;
        this.hexGap = 0.015; // Tiny gap for definition
        this.colorStacks = new Map();
        
        this.colors = {
            red: 0xff0000,      // Pure red
            blue: 0x0088ff,     // Bright blue
            green: 0x00ff00,    // Pure green
            yellow: 0xffff00,   // Pure bright yellow
            purple: 0xcc00ff,   // Bright purple
            orange: 0xff5500    // More reddish orange for distinction
        };
        
        this.hexGeometry = this.createHexGeometry();
        this.hexMaterial = new THREE.MeshPhongMaterial({
            color: 0x1a1a2a,
            emissive: 0x0a0a1a,
            emissiveIntensity: 0.02,
            shininess: 10,
            flatShading: false
        });
        
        this.outlineMaterial = new THREE.LineBasicMaterial({
            color: 0x4a4a5a,
            linewidth: 2,
            transparent: true,
            opacity: 0.5
        });
        
        this.highlightMaterial = new THREE.MeshPhongMaterial({
            color: 0x4a4a6a,
            emissive: 0x6666ff,
            emissiveIntensity: 0.5,
            shininess: 150
        });
        
        this.createGrid();
    }
    
    createHexGeometry() {
        const shape = new THREE.Shape();
        
        // Create point-top hexagon for offset honeycomb pattern
        const size = this.hexRadius - this.hexGap;
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i + Math.PI / 6; // 30 degree rotation for point-top
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            
            if (i === 0) {
                shape.moveTo(x, y);
            } else {
                shape.lineTo(x, y);
            }
        }
        shape.closePath();
        
        const extrudeSettings = {
            depth: this.hexHeight,
            bevelEnabled: false
        };
        
        return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }
    
    createGrid() {
        const group = new THREE.Group();
        
        // Create perfect honeycomb pattern
        const halfSize = Math.floor(this.gridSize / 2);
        
        for (let q = -this.gridSize; q <= this.gridSize; q++) {
            const r1 = Math.max(-this.gridSize, -q - this.gridSize);
            const r2 = Math.min(this.gridSize, -q + this.gridSize);
            
            for (let r = r1; r <= r2; r++) {
                const hex = this.createHexagon(q, r);
                group.add(hex.mesh);
                group.add(hex.outline);
                
                const key = `${q},${r}`;
                this.hexagons.set(key, hex);
                this.colorStacks.set(key, []);
            }
        }
        
        this.gridGroup = group;
        this.scene.add(group);
    }
    
    createHexagon(q, r) {
        const mesh = new THREE.Mesh(this.hexGeometry, this.hexMaterial.clone());
        
        const position = this.hexToPixel(q, r);
        mesh.position.set(position.x, 0, position.y);
        mesh.rotation.x = -Math.PI / 2;
        
        mesh.userData = { q, r, originalMaterial: mesh.material };
        
        const edges = new THREE.EdgesGeometry(this.hexGeometry);
        const outline = new THREE.LineSegments(edges, this.outlineMaterial);
        outline.position.copy(mesh.position);
        outline.rotation.copy(mesh.rotation);
        
        return {
            mesh,
            outline,
            q,
            r,
            highlighted: false
        };
    }
    
    hexToPixel(q, r) {
        // Point-top hexagon layout for offset honeycomb pattern
        const size = this.hexRadius;
        const x = size * Math.sqrt(3) * (q + r / 2);
        const y = size * 3/2 * r;
        
        return { x, y };
    }
    
    pixelToHex(x, y) {
        const width = Math.sqrt(3) * this.hexRadius;
        const height = 2 * this.hexRadius;
        
        const q = (x * Math.sqrt(3)/3 - y/3) / this.hexRadius;
        const r = (y * 2/3) / this.hexRadius;
        
        return this.hexRound(q, r);
    }
    
    hexRound(q, r) {
        const s = -q - r;
        
        let rq = Math.round(q);
        let rr = Math.round(r);
        let rs = Math.round(s);
        
        const qDiff = Math.abs(rq - q);
        const rDiff = Math.abs(rr - r);
        const sDiff = Math.abs(rs - s);
        
        if (qDiff > rDiff && qDiff > sDiff) {
            rq = -rr - rs;
        } else if (rDiff > sDiff) {
            rr = -rq - rs;
        }
        
        return { q: rq, r: rr };
    }
    
    getHexAtPosition(worldX, worldZ) {
        const hex = this.pixelToHex(worldX, worldZ);
        const key = `${hex.q},${hex.r}`;
        return this.hexagons.get(key);
    }
    
    highlightHex(hex) {
        if (!hex || hex.highlighted) return;
        
        hex.mesh.material = this.highlightMaterial.clone();
        hex.highlighted = true;
    }
    
    unhighlightHex(hex) {
        if (!hex || !hex.highlighted) return;
        
        hex.mesh.material = hex.mesh.userData.originalMaterial;
        hex.highlighted = false;
    }
    
    unhighlightAll() {
        this.hexagons.forEach(hex => this.unhighlightHex(hex));
    }
    
    addColorPiece(q, r, color, isRainDrop = false) {
        const key = `${q},${r}`;
        const stack = this.colorStacks.get(key) || [];
        
        // Check if this hexagon is locked (destroyed)
        const hex = this.hexagons.get(key);
        if (!hex || hex.locked) return null;
        
        // Maximum 10 pieces per stack - then lock and destroy
        if (stack.length >= 10) {
            this.lockAndDestroyHexagon(q, r);
            return null;
        }
        
        const colorHex = this.colors[color];
        const pieceRadius = (this.hexRadius - this.hexGap) * 0.8;
        const geometry = new THREE.CylinderGeometry(
            pieceRadius,
            pieceRadius,
            0.15,
            6
        );
        
        const material = new THREE.MeshPhongMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: 0.2,
            shininess: 100,
            transparent: true,
            opacity: 0.9
        });
        
        const piece = new THREE.Mesh(geometry, material);
        const position = this.hexToPixel(q, r);
        
        piece.position.set(
            position.x,
            0.1 + stack.length * 0.16,
            position.y
        );
        
        // No rotation needed for flat-top hexagons
        
        piece.userData = { color, stackIndex: stack.length };
        
        stack.push({ piece, color });
        this.colorStacks.set(key, stack);
        this.scene.add(piece);
        
        this.animatePiecePlacement(piece, isRainDrop);
        
        // Check if stack is full (10 pieces) - lock and destroy
        if (stack.length === 10) {
            setTimeout(() => {
                this.lockAndDestroyHexagon(q, r);
            }, 500);
        }
        // Check if top 5 pieces are the same color
        else if (stack.length >= 5) {
            this.checkForClear(q, r);
        }
        
        return piece;
    }
    
    animatePiecePlacement(piece, isRainDrop = false) {
        const startY = isRainDrop ? piece.position.y + 8 : piece.position.y + 3;
        const targetY = piece.position.y;
        piece.position.y = startY;
        
        const duration = isRainDrop ? 600 : 300;
        const startTime = Date.now();
        
        // Add rotation for rain effect
        const startRotation = isRainDrop ? Math.random() * Math.PI * 2 : 0;
        piece.rotation.y = startRotation;
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Bounce effect for rain drops
            const easeProgress = isRainDrop ? 
                1 - Math.pow(1 - progress, 2) * Math.cos(progress * Math.PI * 2) * 0.1 :
                1 - Math.pow(1 - progress, 3);
            
            piece.position.y = startY + (targetY - startY) * easeProgress;
            
            const scale = 0.5 + 0.5 * easeProgress;
            piece.scale.set(scale, scale, scale);
            
            // Spin while falling if rain drop
            if (isRainDrop) {
                piece.rotation.y = startRotation + progress * Math.PI;
            }
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }
    
    checkForClear(q, r) {
        const key = `${q},${r}`;
        const stack = this.colorStacks.get(key);
        
        if (!stack || stack.length < 5) return;
        
        // Check if top 5 pieces are the same color
        const topFive = stack.slice(-5);
        const topColor = topFive[0].color;
        const allSameColor = topFive.every(item => item.color === topColor);
        
        if (allSameColor) {
            // Remove only the top 5 pieces
            const remainingStack = stack.slice(0, -5);
            
            topFive.forEach((item, index) => {
                setTimeout(() => {
                    this.animateRemoval(item.piece);
                }, index * 50);
            });
            
            this.colorStacks.set(key, remainingStack);
            
            if (this.onStackCleared) {
                this.onStackCleared(topColor);
            }
        }
    }
    
    animateRemoval(piece) {
        const duration = 500;
        const startTime = Date.now();
        const startScale = piece.scale.x;
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const scale = startScale * (1 - progress);
            piece.scale.set(scale, scale, scale);
            piece.rotation.y += 0.2;
            piece.position.y += 0.05;
            
            piece.material.opacity = 1 - progress;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(piece);
                piece.geometry.dispose();
                piece.material.dispose();
            }
        };
        
        animate();
    }
    
    canPlaceColor(q, r, color) {
        const key = `${q},${r}`;
        const hex = this.hexagons.get(key);
        
        // Can't place if hexagon is locked/destroyed
        if (!hex || hex.locked) return false;
        
        const stack = this.colorStacks.get(key);
        
        // Can't place if stack is full (10 pieces)
        if (stack && stack.length >= 10) return false;
        
        // Otherwise, can always place
        return true;
    }
    
    lockAndDestroyHexagon(q, r) {
        const key = `${q},${r}`;
        const hex = this.hexagons.get(key);
        const stack = this.colorStacks.get(key);
        
        if (!hex || hex.locked) return;
        
        hex.locked = true;
        
        // Animate pieces falling with gravity
        if (stack) {
            stack.forEach((item, index) => {
                setTimeout(() => {
                    this.animateGravityFall(item.piece);
                }, index * 50);
            });
        }
        
        // Remove hexagon base with animation
        setTimeout(() => {
            this.animateHexagonDestruction(hex);
        }, stack.length * 50);
        
        // Clear the stack reference
        this.colorStacks.set(key, []);
    }
    
    animateGravityFall(piece) {
        const duration = 1500;
        const startTime = Date.now();
        const startY = piece.position.y;
        const gravity = 0.5;
        let velocity = 0;
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            velocity += gravity * 0.1;
            piece.position.y -= velocity;
            piece.rotation.x += 0.1;
            piece.rotation.z += 0.05;
            
            // Fade out
            if (piece.material.opacity > 0) {
                piece.material.opacity -= 0.02;
            }
            
            if (progress < 1 && piece.position.y > -20) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(piece);
                piece.geometry.dispose();
                piece.material.dispose();
            }
        };
        
        animate();
    }
    
    animateHexagonDestruction(hex) {
        // Turn hexagon gray
        hex.mesh.material.color.setHex(0x333333);
        hex.mesh.material.emissive.setHex(0x111111);
        
        const duration = 1000;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            // Shrink and fall
            const scale = 1 - progress;
            hex.mesh.scale.set(scale, scale, scale);
            hex.mesh.position.y -= 0.1;
            hex.mesh.rotation.y += 0.1;
            
            if (hex.outline) {
                hex.outline.scale.set(scale, scale, scale);
                hex.outline.position.y = hex.mesh.position.y;
            }
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(hex.mesh);
                if (hex.outline) {
                    this.scene.remove(hex.outline);
                }
                hex.mesh.geometry.dispose();
                hex.mesh.material.dispose();
            }
        };
        
        animate();
    }
    
    getStackHeight(q, r) {
        const key = `${q},${r}`;
        const stack = this.colorStacks.get(key);
        return stack ? stack.length : 0;
    }
    
    getTopColor(q, r) {
        const key = `${q},${r}`;
        const stack = this.colorStacks.get(key);
        
        if (!stack || stack.length === 0) return null;
        return stack[stack.length - 1].color;
    }
    
    getEmptyHexagons() {
        const empty = [];
        this.hexagons.forEach((hex, key) => {
            const stack = this.colorStacks.get(key);
            if (!stack || stack.length === 0) {
                empty.push(hex);
            }
        });
        return empty;
    }
    
    getRandomEmptyHex() {
        const empty = this.getEmptyHexagons();
        if (empty.length === 0) return null;
        return empty[Math.floor(Math.random() * empty.length)];
    }
    
    getRandomAvailableHex() {
        const available = [];
        
        this.hexagons.forEach((hex, key) => {
            const stack = this.colorStacks.get(key);
            // Only hexagons with less than 10 pieces
            if (!stack || stack.length < 10) {
                available.push(hex);
            }
        });
        
        return available.length > 0 ? available[Math.floor(Math.random() * available.length)] : null;
    }
    
    reset() {
        this.colorStacks.forEach(stack => {
            stack.forEach(item => {
                this.scene.remove(item.piece);
                item.piece.geometry.dispose();
                item.piece.material.dispose();
            });
        });
        
        this.colorStacks.clear();
        this.hexagons.forEach((hex, key) => {
            this.colorStacks.set(key, []);
        });
    }
}