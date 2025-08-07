export class OrbitControls {
    constructor(camera, domElement) {
        this.camera = camera;
        this.domElement = domElement;
        
        this.enabled = true;
        this.enableDamping = true;
        this.dampingFactor = 0.05;
        
        this.enableRotate = true;
        this.rotateSpeed = 1.0;
        this.enableZoom = true;
        this.zoomSpeed = 1.0;
        this.enablePan = true;
        this.panSpeed = 1.0;
        
        this.minDistance = 0;
        this.maxDistance = Infinity;
        this.minPolarAngle = 0;
        this.maxPolarAngle = Math.PI;
        this.minAzimuthAngle = -Infinity;
        this.maxAzimuthAngle = Infinity;
        
        this.target = new THREE.Vector3();
        
        this.spherical = new THREE.Spherical();
        this.sphericalDelta = new THREE.Spherical();
        this.scale = 1;
        this.panOffset = new THREE.Vector3();
        
        this.rotateStart = new THREE.Vector2();
        this.rotateEnd = new THREE.Vector2();
        this.rotateDelta = new THREE.Vector2();
        
        this.panStart = new THREE.Vector2();
        this.panEnd = new THREE.Vector2();
        this.panDelta = new THREE.Vector2();
        
        this.dollyStart = new THREE.Vector2();
        this.dollyEnd = new THREE.Vector2();
        this.dollyDelta = new THREE.Vector2();
        
        this.state = 0;
        this.STATE = {
            NONE: -1,
            ROTATE: 0,
            DOLLY: 1,
            PAN: 2
        };
        
        this.mouseButtons = {
            LEFT: THREE.MOUSE.LEFT,
            MIDDLE: THREE.MOUSE.MIDDLE,
            RIGHT: THREE.MOUSE.RIGHT
        };
        
        this.init();
    }
    
    init() {
        const scope = this;
        const offset = new THREE.Vector3();
        const quat = new THREE.Quaternion().setFromUnitVectors(
            this.camera.up,
            new THREE.Vector3(0, 1, 0)
        );
        const quatInverse = quat.clone().invert();
        
        this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
        this.domElement.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.domElement.addEventListener('wheel', this.onMouseWheel.bind(this));
        this.domElement.addEventListener('touchstart', this.onTouchStart.bind(this));
        this.domElement.addEventListener('touchmove', this.onTouchMove.bind(this));
        
        this.update();
    }
    
    update() {
        const offset = new THREE.Vector3();
        const quat = new THREE.Quaternion().setFromUnitVectors(
            this.camera.up,
            new THREE.Vector3(0, 1, 0)
        );
        const quatInverse = quat.clone().invert();
        
        const position = this.camera.position;
        
        offset.copy(position).sub(this.target);
        offset.applyQuaternion(quat);
        
        this.spherical.setFromVector3(offset);
        
        if (this.enableDamping) {
            this.spherical.theta += this.sphericalDelta.theta * this.dampingFactor;
            this.spherical.phi += this.sphericalDelta.phi * this.dampingFactor;
        } else {
            this.spherical.theta += this.sphericalDelta.theta;
            this.spherical.phi += this.sphericalDelta.phi;
        }
        
        this.spherical.theta = Math.max(
            this.minAzimuthAngle,
            Math.min(this.maxAzimuthAngle, this.spherical.theta)
        );
        this.spherical.phi = Math.max(
            this.minPolarAngle,
            Math.min(this.maxPolarAngle, this.spherical.phi)
        );
        
        this.spherical.makeSafe();
        
        this.spherical.radius *= this.scale;
        this.spherical.radius = Math.max(
            this.minDistance,
            Math.min(this.maxDistance, this.spherical.radius)
        );
        
        this.target.add(this.panOffset);
        
        offset.setFromSpherical(this.spherical);
        offset.applyQuaternion(quatInverse);
        
        position.copy(this.target).add(offset);
        
        this.camera.lookAt(this.target);
        
        if (this.enableDamping) {
            this.sphericalDelta.theta *= 1 - this.dampingFactor;
            this.sphericalDelta.phi *= 1 - this.dampingFactor;
            this.panOffset.multiplyScalar(1 - this.dampingFactor);
        } else {
            this.sphericalDelta.set(0, 0, 0);
            this.panOffset.set(0, 0, 0);
        }
        
        this.scale = 1;
    }
    
    onMouseDown(event) {
        if (!this.enabled) return;
        
        event.preventDefault();
        
        switch (event.button) {
            case this.mouseButtons.LEFT:
                if (this.enableRotate) {
                    this.handleRotateStart(event);
                    this.state = this.STATE.ROTATE;
                }
                break;
            case this.mouseButtons.MIDDLE:
                if (this.enableZoom) {
                    this.handleDollyStart(event);
                    this.state = this.STATE.DOLLY;
                }
                break;
            case this.mouseButtons.RIGHT:
                if (this.enablePan) {
                    this.handlePanStart(event);
                    this.state = this.STATE.PAN;
                }
                break;
        }
        
        if (this.state !== this.STATE.NONE) {
            document.addEventListener('mousemove', this.onMouseMove.bind(this));
            document.addEventListener('mouseup', this.onMouseUp.bind(this));
        }
    }
    
    onMouseMove(event) {
        if (!this.enabled) return;
        
        event.preventDefault();
        
        switch (this.state) {
            case this.STATE.ROTATE:
                if (this.enableRotate) {
                    this.handleRotateMove(event);
                }
                break;
            case this.STATE.DOLLY:
                if (this.enableZoom) {
                    this.handleDollyMove(event);
                }
                break;
            case this.STATE.PAN:
                if (this.enablePan) {
                    this.handlePanMove(event);
                }
                break;
        }
    }
    
    onMouseUp(event) {
        if (!this.enabled) return;
        
        this.handleMouseUp(event);
        
        document.removeEventListener('mousemove', this.onMouseMove.bind(this));
        document.removeEventListener('mouseup', this.onMouseUp.bind(this));
        
        this.state = this.STATE.NONE;
    }
    
    onMouseWheel(event) {
        if (!this.enabled || !this.enableZoom) return;
        
        event.preventDefault();
        event.stopPropagation();
        
        this.handleMouseWheel(event);
    }
    
    onTouchStart(event) {
        if (!this.enabled) return;
        
        event.preventDefault();
        
        switch (event.touches.length) {
            case 1:
                if (this.enableRotate) {
                    this.handleTouchRotateStart(event);
                    this.state = this.STATE.ROTATE;
                }
                break;
            case 2:
                if (this.enableZoom) {
                    this.handleTouchDollyStart(event);
                    this.state = this.STATE.DOLLY;
                }
                break;
        }
    }
    
    onTouchMove(event) {
        if (!this.enabled) return;
        
        event.preventDefault();
        event.stopPropagation();
        
        switch (event.touches.length) {
            case 1:
                if (this.enableRotate && this.state === this.STATE.ROTATE) {
                    this.handleTouchRotateMove(event);
                }
                break;
            case 2:
                if (this.enableZoom && this.state === this.STATE.DOLLY) {
                    this.handleTouchDollyMove(event);
                }
                break;
        }
    }
    
    handleRotateStart(event) {
        this.rotateStart.set(event.clientX, event.clientY);
    }
    
    handleRotateMove(event) {
        this.rotateEnd.set(event.clientX, event.clientY);
        this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart);
        
        const element = this.domElement;
        
        this.rotateLeft(2 * Math.PI * this.rotateDelta.x / element.clientWidth * this.rotateSpeed);
        this.rotateUp(2 * Math.PI * this.rotateDelta.y / element.clientHeight * this.rotateSpeed);
        
        this.rotateStart.copy(this.rotateEnd);
        
        this.update();
    }
    
    handleDollyStart(event) {
        this.dollyStart.set(event.clientX, event.clientY);
    }
    
    handleDollyMove(event) {
        this.dollyEnd.set(event.clientX, event.clientY);
        this.dollyDelta.subVectors(this.dollyEnd, this.dollyStart);
        
        if (this.dollyDelta.y > 0) {
            this.dollyIn(this.getZoomScale());
        } else if (this.dollyDelta.y < 0) {
            this.dollyOut(this.getZoomScale());
        }
        
        this.dollyStart.copy(this.dollyEnd);
        
        this.update();
    }
    
    handlePanStart(event) {
        this.panStart.set(event.clientX, event.clientY);
    }
    
    handlePanMove(event) {
        this.panEnd.set(event.clientX, event.clientY);
        this.panDelta.subVectors(this.panEnd, this.panStart);
        
        this.pan(this.panDelta.x, this.panDelta.y);
        
        this.panStart.copy(this.panEnd);
        
        this.update();
    }
    
    handleMouseUp(event) {
        // Mouse up handler
    }
    
    handleMouseWheel(event) {
        if (event.deltaY < 0) {
            this.dollyOut(this.getZoomScale());
        } else if (event.deltaY > 0) {
            this.dollyIn(this.getZoomScale());
        }
        
        this.update();
    }
    
    handleTouchRotateStart(event) {
        this.rotateStart.set(event.touches[0].pageX, event.touches[0].pageY);
    }
    
    handleTouchRotateMove(event) {
        this.rotateEnd.set(event.touches[0].pageX, event.touches[0].pageY);
        this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart);
        
        const element = this.domElement;
        
        this.rotateLeft(2 * Math.PI * this.rotateDelta.x / element.clientWidth * this.rotateSpeed);
        this.rotateUp(2 * Math.PI * this.rotateDelta.y / element.clientHeight * this.rotateSpeed);
        
        this.rotateStart.copy(this.rotateEnd);
    }
    
    handleTouchDollyStart(event) {
        const dx = event.touches[0].pageX - event.touches[1].pageX;
        const dy = event.touches[0].pageY - event.touches[1].pageY;
        
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        this.dollyStart.set(0, distance);
    }
    
    handleTouchDollyMove(event) {
        const dx = event.touches[0].pageX - event.touches[1].pageX;
        const dy = event.touches[0].pageY - event.touches[1].pageY;
        
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        this.dollyEnd.set(0, distance);
        this.dollyDelta.subVectors(this.dollyEnd, this.dollyStart);
        
        if (this.dollyDelta.y > 0) {
            this.dollyIn(this.getZoomScale());
        } else if (this.dollyDelta.y < 0) {
            this.dollyOut(this.getZoomScale());
        }
        
        this.dollyStart.copy(this.dollyEnd);
    }
    
    getZoomScale() {
        return Math.pow(0.95, this.zoomSpeed);
    }
    
    rotateLeft(angle) {
        this.sphericalDelta.theta -= angle;
    }
    
    rotateUp(angle) {
        this.sphericalDelta.phi -= angle;
    }
    
    pan(deltaX, deltaY) {
        const offset = new THREE.Vector3();
        
        if (this.camera.isPerspectiveCamera) {
            const position = this.camera.position;
            offset.copy(position).sub(this.target);
            let targetDistance = offset.length();
            
            targetDistance *= Math.tan((this.camera.fov / 2) * Math.PI / 180.0);
            
            this.panLeft(2 * deltaX * targetDistance / this.domElement.clientHeight, this.camera.matrix);
            this.panUp(2 * deltaY * targetDistance / this.domElement.clientHeight, this.camera.matrix);
        }
    }
    
    panLeft(distance, objectMatrix) {
        const v = new THREE.Vector3();
        v.setFromMatrixColumn(objectMatrix, 0);
        v.multiplyScalar(-distance);
        
        this.panOffset.add(v);
    }
    
    panUp(distance, objectMatrix) {
        const v = new THREE.Vector3();
        v.setFromMatrixColumn(objectMatrix, 1);
        v.multiplyScalar(distance);
        
        this.panOffset.add(v);
    }
    
    dollyIn(dollyScale) {
        if (this.camera.isPerspectiveCamera) {
            this.scale /= dollyScale;
        }
    }
    
    dollyOut(dollyScale) {
        if (this.camera.isPerspectiveCamera) {
            this.scale *= dollyScale;
        }
    }
    
    dispose() {
        this.domElement.removeEventListener('contextmenu', (e) => e.preventDefault());
        this.domElement.removeEventListener('mousedown', this.onMouseDown.bind(this));
        this.domElement.removeEventListener('wheel', this.onMouseWheel.bind(this));
        this.domElement.removeEventListener('touchstart', this.onTouchStart.bind(this));
        this.domElement.removeEventListener('touchmove', this.onTouchMove.bind(this));
    }
}