// Initialize variables
let scene, camera, renderer, sierpinskiMesh, vignetteScene, vignetteCamera;
let mouseX = 0, mouseY = 0;
let cameraDistance = 3.5; // Zoomed in more by default
const minZoom = 2;
const maxZoom = 10;
let time = 0;
let isBarrelRolling = false;
let barrelRollStartTime = 0;
const barrelRollDuration = 1000; // 1 second for a full barrel roll
let barrelRollStartRotation = 0; // Store the starting rotation

// Initialize the scene
function init() {
    // Create scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    
    // Create camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = cameraDistance;
    
    // Create renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('sphere-canvas').appendChild(renderer.domElement);
    
    // Create lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(-1, 1, 1);
    scene.add(directionalLight);
    
    // Create Sierpinski Triangle
    createSierpinskiTriangle(5); // 5 iterations
    
    // Create vignette effect
    createVignette();
    
    // Create barrel roll button
    createBarrelRollButton();
    
    // Add event listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onMouseWheel);
    
    // Start animation
    animate();
}

// Create barrel roll button
function createBarrelRollButton() {
    const button = document.createElement('button');
    button.textContent = 'Do a barrel roll!';
    button.style.position = 'fixed';
    button.style.bottom = '20px';
    button.style.right = '20px';
    button.style.padding = '10px 15px';
    button.style.backgroundColor = 'rgba(255, 255, 255, 0.7)';
    button.style.border = '1px solid rgba(0, 0, 0, 0.3)';
    button.style.borderRadius = '4px';
    button.style.fontSize = '14px';
    button.style.fontWeight = 'bold';
    button.style.cursor = 'pointer';
    button.style.zIndex = '1000';
    button.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.1)';
    button.style.transition = 'all 0.3s ease';
    
    button.addEventListener('mouseover', () => {
        button.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
        button.style.transform = 'translateY(-2px)';
        button.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.15)';
    });
    
    button.addEventListener('mouseout', () => {
        button.style.backgroundColor = 'rgba(255, 255, 255, 0.7)';
        button.style.transform = 'translateY(0)';
        button.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.1)';
    });
    
    button.addEventListener('click', startBarrelRoll);
    
    document.body.appendChild(button);
}

// Start barrel roll animation
function startBarrelRoll() {
    if (!isBarrelRolling && sierpinskiMesh) {
        isBarrelRolling = true;
        barrelRollStartTime = Date.now();
        // Store the current rotation as the starting point
        barrelRollStartRotation = sierpinskiMesh.rotation.z;
    }
}

// Create Sierpinski Triangle with iridescent material
function createSierpinskiTriangle(iterations) {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const colors = [];
    
    // Initial triangle vertices
    const v1 = new THREE.Vector3(0, 2, 0);
    const v2 = new THREE.Vector3(-2, -1, 0);
    const v3 = new THREE.Vector3(2, -1, 0);
    
    // Generate Sierpinski vertices recursively
    generateSierpinskiPoints(v1, v2, v3, iterations, vertices);
    
    // Set vertices
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    // Create custom shader material for iridescent effect
    const material = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            baseColor: { value: new THREE.Color(0x66a0ff) } // Brighter blue
        },
        vertexShader: `
            varying vec3 vPosition;
            
            void main() {
                vPosition = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float time;
            uniform vec3 baseColor;
            varying vec3 vPosition;
            
            void main() {
                // Create iridescent gradient based on position and time
                float iridescence = sin(vPosition.x * 2.0 + time) * 0.5 + 0.5;
                iridescence += cos(vPosition.y * 2.0 + time * 0.7) * 0.5 + 0.5;
                iridescence *= 0.5;
                
                // Mix base color with iridescent colors
                vec3 color1 = baseColor;
                vec3 color2 = vec3(0.3, 0.8, 1.0); // Light blue
                vec3 color3 = vec3(0.5, 0.3, 1.0); // Purple
                
                vec3 finalColor = mix(color1, color2, iridescence);
                finalColor = mix(finalColor, color3, iridescence * sin(time * 0.2) * 0.5 + 0.5);
                
                gl_FragColor = vec4(finalColor, 1.0); // Fully opaque
            }
        `,
        side: THREE.DoubleSide
    });
    
    // Create mesh
    sierpinskiMesh = new THREE.Mesh(geometry, material);
    
    // Randomize initial rotation
    sierpinskiMesh.rotation.x = Math.random() * Math.PI * 2;
    sierpinskiMesh.rotation.y = Math.random() * Math.PI * 2;
    sierpinskiMesh.rotation.z = Math.random() * Math.PI * 2;
    
    scene.add(sierpinskiMesh);
}

// Create vignette effect using a full-screen quad with a shader
function createVignette() {
    // Create a camera that renders last
    vignetteCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    
    // Create a scene for the vignette
    vignetteScene = new THREE.Scene();
    
    // Create a full-screen quad
    const vignetteGeometry = new THREE.PlaneGeometry(2, 2);
    
    // Create a shader material for the vignette effect - with reduced opacity
    const vignetteMaterial = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
            intensity: { value: 1.2 } // Keep the same intensity
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float intensity;
            varying vec2 vUv;
            void main() {
                vec2 uv = vUv * 2.0 - 1.0;
                float vignetteAmount = 1.0 - length(uv) * 0.7; // Keep the same size
                vignetteAmount = pow(vignetteAmount, intensity);
                
                // Make the edges 10% opaque (0.1)
                float edgeOpacity = 1.0 - vignetteAmount;
                // Adjust to ensure edges are at least 10% opaque
                edgeOpacity = max(edgeOpacity, 0.1);
                
                // Reduce the overall opacity by 70%
                edgeOpacity *= 0.3;
                
                gl_FragColor = vec4(0.0, 0.0, 0.0, edgeOpacity);
            }
        `
    });
    
    // Create the vignette mesh
    const vignetteMesh = new THREE.Mesh(vignetteGeometry, vignetteMaterial);
    vignetteScene.add(vignetteMesh);
    
    // Store the vignette objects for rendering
    renderer.autoClear = false;
}

// Recursive function to generate Sierpinski points
function generateSierpinskiPoints(a, b, c, depth, vertices) {
    if (depth === 0) {
        // Add triangle vertices
        vertices.push(a.x, a.y, a.z);
        vertices.push(b.x, b.y, b.z);
        vertices.push(c.x, c.y, c.z);
        return;
    }
    
    // Calculate midpoints
    const ab = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const bc = new THREE.Vector3().addVectors(b, c).multiplyScalar(0.5);
    const ca = new THREE.Vector3().addVectors(c, a).multiplyScalar(0.5);
    
    // Recursive calls for three sub-triangles
    generateSierpinskiPoints(a, ab, ca, depth - 1, vertices);
    generateSierpinskiPoints(ab, b, bc, depth - 1, vertices);
    generateSierpinskiPoints(ca, bc, c, depth - 1, vertices);
}

// Handle window resize
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Handle mouse move
function onMouseMove(event) {
    // Calculate normalized mouse coordinates (-1 to 1)
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
}

// Handle mouse wheel for zooming
function onMouseWheel(event) {
    // Get scroll direction
    const delta = Math.sign(event.deltaY);
    
    // Update camera distance (zoom)
    cameraDistance += delta * 0.5;
    
    // Clamp to min/max zoom levels
    cameraDistance = Math.max(minZoom, Math.min(maxZoom, cameraDistance));
    
    // Update camera position
    camera.position.z = cameraDistance;
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    // Update time for iridescent effect
    time += 0.15;
    if (sierpinskiMesh && sierpinskiMesh.material.uniforms) {
        sierpinskiMesh.material.uniforms.time.value = time;
    }
    
    // Handle barrel roll animation
    if (isBarrelRolling) {
        const elapsedTime = Date.now() - barrelRollStartTime;
        const progress = Math.min(elapsedTime / barrelRollDuration, 1);
        
        // Apply easing function for smooth in/out motion
        // Using cubic easing: easeInOutCubic
        let easedProgress;
        if (progress < 0.5) {
            // Ease in (first half)
            easedProgress = 4 * progress * progress * progress;
        } else {
            // Ease out (second half)
            const t = progress - 1;
            easedProgress = 1 + 4 * t * t * t;
        }
        
        // Rotate around Z axis for barrel roll effect
        if (sierpinskiMesh) {
            // Complete 360 degree rotation (2π radians) starting from current rotation
            sierpinskiMesh.rotation.z = barrelRollStartRotation + easedProgress * Math.PI * 2;
            
            // Reset when animation completes
            if (progress === 1) {
                isBarrelRolling = false;
                // Keep the final rotation value to avoid snapping back
            }
        }
    } else {
        // Normal subtle rotation based on mouse position when not barrel rolling
        if (sierpinskiMesh) {
            // Reduced multiplier from 0.2 to 0.1 for less responsiveness
            sierpinskiMesh.rotation.x = mouseY * 0.1;
            sierpinskiMesh.rotation.y = mouseX * 0.1;
            
            // Add very subtle automatic rotation
            sierpinskiMesh.rotation.z += 0.001;
        }
    }
    
    // Clear the renderer
    renderer.clear();
    
    // Render the main scene
    renderer.render(scene, camera);
    
    // Render the vignette effect
    renderer.render(vignetteScene, vignetteCamera);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', init);