export class InputHandler {
    constructor(scene, camera, hexGrid, colorQueue, gameController) {
        this.scene = scene;
        this.camera = camera;
        this.hexGrid = hexGrid;
        this.colorQueue = colorQueue;
        this.gameController = gameController;
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isDragging = false;
        this.draggedPiece = null;
        this.hoveredHex = null;
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        const canvas = document.getElementById('game-canvas');
        
        canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        
        canvas.addEventListener('touchstart', this.onTouchStart.bind(this));
        canvas.addEventListener('touchmove', this.onTouchMove.bind(this));
        canvas.addEventListener('touchend', this.onTouchEnd.bind(this));
        
        const queueContainer = document.getElementById('queue-container');
        queueContainer.addEventListener('mousedown', this.onQueueMouseDown.bind(this));
        queueContainer.addEventListener('touchstart', this.onQueueTouchStart.bind(this));
    }
    
    onQueueMouseDown(event) {
        if (this.gameController.gameState !== 'playing' || this.gameController.isPaused) return;
        
        const target = event.target.closest('.queue-item');
        if (!target) return;
        
        // Don't allow dragging if already placed
        if (target.classList.contains('placed')) return;
        
        // Get all non-placed items
        const nonPlacedItems = Array.from(document.querySelectorAll('.queue-item:not(.placed)'));
        const actualIndex = nonPlacedItems.indexOf(target);
        
        if (actualIndex >= 0 && actualIndex < this.colorQueue.pieces.length) {
            // Use actual index and let startDragFromQueue get the color from the piece
            this.startDragFromQueue(actualIndex, null, event.clientX, event.clientY);
        }
    }
    
    onQueueTouchStart(event) {
        if (this.gameController.gameState !== 'playing' || this.gameController.isPaused) return;
        
        const touch = event.touches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.queue-item');
        
        if (!target || target.classList.contains('placed')) return;
        
        // Get all non-placed items
        const nonPlacedItems = Array.from(document.querySelectorAll('.queue-item:not(.placed)'));
        const actualIndex = nonPlacedItems.indexOf(target);
        
        if (actualIndex >= 0 && actualIndex < this.colorQueue.pieces.length) {
            event.preventDefault();
            this.startDragFromQueue(actualIndex, null, touch.clientX, touch.clientY);
        }
    }
    
    startDragFromQueue(index, color, clientX, clientY) {
        const piece = this.colorQueue.pieces[index];
        if (!piece) return;
        
        this.isDragging = true;
        this.draggedPieceIndex = index;
        this.draggedColor = piece.color; // Use the actual piece color
        
        // Get the specific dragged element from non-placed items
        const nonPlacedItems = document.querySelectorAll('.queue-item:not(.placed)');
        this.draggedQueueItem = nonPlacedItems[index];
        
        // Disable camera controls while dragging
        if (this.gameController.game && this.gameController.game.controls) {
            this.gameController.game.controls.enabled = false;
        }
        
        if (this.draggedQueueItem) {
            this.draggedQueueItem.classList.add('dragging');
            this.draggedQueueItem.style.opacity = '0.3';
        }
        
        // Create hexagon-shaped drag indicator with the correct color
        this.createHexagonDragIndicator(this.draggedColor);
        
        // Add dragging class to body
        document.body.classList.add('dragging');
        
        this.updateMousePosition(clientX, clientY);
    }
    
    onMouseDown(event) {
        // Removed - no 3D pieces to interact with
    }
    
    onTouchStart(event) {
        if (this.gameController.gameState !== 'playing' || this.gameController.isPaused) return;
        
        event.preventDefault();
        const touch = event.touches[0];
        this.onMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    onMouseMove(event) {
        this.updateMousePosition(event.clientX, event.clientY);
        
        if (this.isDragging) {
            this.highlightValidHex();
        } else if (!this.isDragging) {
            this.checkHexHover();
        }
    }
    
    onTouchMove(event) {
        event.preventDefault();
        const touch = event.touches[0];
        this.onMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    onMouseUp(event) {
        if (!this.isDragging) return;
        
        this.updateMousePosition(event.clientX, event.clientY);
        
        const targetHex = this.getHexUnderMouse();
        let placementSuccess = false;
        
        if (targetHex && this.hexGrid.canPlaceColor(targetHex.q, targetHex.r, this.draggedColor)) {
            placementSuccess = this.gameController.onColorPlaced(targetHex, this.draggedColor);
        }
        
        if (placementSuccess) {
            // Mark the specific dragged item as placed
            if (this.draggedQueueItem) {
                this.draggedQueueItem.classList.add('placed');
                this.draggedQueueItem.style.pointerEvents = 'none';
                this.draggedQueueItem.style.opacity = '0.2';
            }
            
            // Remove the correct piece from the queue
            this.colorQueue.removePiece(this.draggedPieceIndex);
            
            if (this.colorQueue.isEmpty()) {
                // Add surprise hexagons before new queue
                this.gameController.addSurpriseHexagons();
                
                setTimeout(() => {
                    this.colorQueue.generateQueue();
                    this.gameController.updateQueueDisplay();
                    this.gameController.resetPlacementTimer();
                }, 1000);
            }
        } else {
            // Reset only if not placed
            const queueItems = document.querySelectorAll('.queue-item');
            queueItems.forEach(item => {
                if (!item.classList.contains('placed')) {
                    item.classList.remove('dragging');
                    item.style.opacity = '1';
                }
            });
        }
        
        // Re-enable camera controls
        if (this.gameController.game && this.gameController.game.controls) {
            this.gameController.game.controls.enabled = true;
        }
        
        // Remove drag indicator
        this.removeDragIndicator();
        
        // Remove dragging class from body
        document.body.classList.remove('dragging');
        
        this.hexGrid.unhighlightAll();
        this.isDragging = false;
        this.draggedPieceIndex = null;
        this.draggedColor = null;
        this.draggedQueueItem = null;
    }
    
    onTouchEnd(event) {
        event.preventDefault();
        const touch = event.changedTouches[0];
        this.onMouseUp({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    updateMousePosition(clientX, clientY) {
        const rect = document.getElementById('game-canvas').getBoundingClientRect();
        this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }
    
    getIntersects() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        return this.raycaster.intersectObjects(this.scene.children, true);
    }
    
    
    getHexUnderMouse() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const intersectPoint = new THREE.Vector3();
        
        this.raycaster.ray.intersectPlane(plane, intersectPoint);
        
        return this.hexGrid.getHexAtPosition(intersectPoint.x, intersectPoint.z);
    }
    
    highlightValidHex() {
        const hex = this.getHexUnderMouse();
        
        this.hexGrid.unhighlightAll();
        
        if (hex && this.draggedColor) {
            if (this.hexGrid.canPlaceColor(hex.q, hex.r, this.draggedColor)) {
                this.hexGrid.highlightHex(hex);
            }
        }
    }
    
    checkHexHover() {
        const hex = this.getHexUnderMouse();
        
        if (hex !== this.hoveredHex) {
            if (this.hoveredHex) {
                this.hexGrid.unhighlightHex(this.hoveredHex);
            }
            
            if (hex) {
                this.hexGrid.highlightHex(hex);
            }
            
            this.hoveredHex = hex;
        }
    }
    
    createHexagonDragIndicator(color) {
        // Create a hexagon-shaped indicator that follows the cursor
        this.dragIndicator = document.createElement('div');
        this.dragIndicator.className = 'drag-indicator';
        
        const colors = {
            red: '#ff0000',      // Pure red
            blue: '#0088ff',     // Bright blue
            green: '#00ff00',    // Pure green
            yellow: '#ffff00',   // Pure bright yellow
            purple: '#cc00ff',   // Bright purple
            orange: '#ff5500'    // More reddish orange for distinction
        };
        
        const hexColor = colors[color] || colors.red;
        
        this.dragIndicator.style.cssText = `
            position: fixed;
            width: 60px;
            height: 60px;
            pointer-events: none;
            z-index: 10000;
            transform: translate(-50%, -50%);
        `;
        
        // Create SVG hexagon with solid color
        this.dragIndicator.innerHTML = `
            <svg width="60" height="60" viewBox="0 0 60 60">
                <polygon points="30,7.5 48,16.5 48,43.5 30,52.5 12,43.5 12,16.5" 
                         fill="${hexColor}" 
                         stroke="rgba(0,0,0,0.3)" 
                         stroke-width="1"
                         opacity="0.9"
                         style="filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5))"/>
            </svg>
        `;
        
        document.body.appendChild(this.dragIndicator);
        
        // Add mouse move listener for indicator
        this.mouseMoveHandler = (e) => {
            if (this.dragIndicator) {
                this.dragIndicator.style.left = e.clientX + 'px';
                this.dragIndicator.style.top = e.clientY + 'px';
            }
        };
        
        document.addEventListener('mousemove', this.mouseMoveHandler);
    }
    
    darkenColor(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent * 100);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return '#' + (0x1000000 + (R < 255 ? (R < 0 ? 0 : R) : 255) * 0x10000 +
            (G < 255 ? (G < 0 ? 0 : G) : 255) * 0x100 +
            (B < 255 ? (B < 0 ? 0 : B) : 255)).toString(16).slice(1);
    }
    
    removeDragIndicator() {
        if (this.dragIndicator) {
            document.body.removeChild(this.dragIndicator);
            this.dragIndicator = null;
        }
        
        if (this.mouseMoveHandler) {
            document.removeEventListener('mousemove', this.mouseMoveHandler);
            this.mouseMoveHandler = null;
        }
    }
}