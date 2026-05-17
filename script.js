// --- 1. Scene Setup ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020813);
scene.fog = new THREE.FogExp2(0x020813, 0.015);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// --- 2. Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(50, 100, 50);
dirLight.castShadow = true;
dirLight.shadow.camera.top = 50;
dirLight.shadow.camera.bottom = -50;
dirLight.shadow.camera.left = -50;
dirLight.shadow.camera.right = 50;
scene.add(dirLight);

// --- 3. Environment (Ground Grid) ---
const gridHelper = new THREE.GridHelper(200, 100, 0x00ffcc, 0x113333);
gridHelper.position.y = 0;
scene.add(gridHelper);

const groundGeo = new THREE.PlaneGeometry(200, 200);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x01050a, depthWrite: false });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// --- 4. Drone Model Creation ---
const droneGroup = new THREE.Group();

// Materials
const metalMat = new THREE.MeshStandardMaterial({ 
    color: 0x2a2e35, 
    metalness: 0.9, 
    roughness: 0.4 
});
const darkMetalMat = new THREE.MeshStandardMaterial({ 
    color: 0x111214, 
    metalness: 0.8, 
    roughness: 0.6 
});
const glowCyan = new THREE.MeshBasicMaterial({ color: 0x00ffcc });
const glowPink = new THREE.MeshBasicMaterial({ color: 0xff0055 });
const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    metalness: 0.9,
    roughness: 0.1,
    envMapIntensity: 1.0,
    transparent: true,
    opacity: 0.6
});

// Central Core
const coreGeo = new THREE.CylinderGeometry(0.6, 0.5, 0.25, 8); // Octagon shape
const core = new THREE.Mesh(coreGeo, metalMat);
core.castShadow = true;
droneGroup.add(core);

// Top Dome (Camera/Sensor housing)
const domeGeo = new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
const dome = new THREE.Mesh(domeGeo, glassMat);
dome.position.y = 0.125;
droneGroup.add(dome);

// Core Glow Ring
const ringGeo = new THREE.TorusGeometry(0.55, 0.02, 8, 24);
const coreRing = new THREE.Mesh(ringGeo, glowCyan);
coreRing.rotation.x = Math.PI / 2;
coreRing.position.y = 0.05;
droneGroup.add(coreRing);

// Front Indicator Lens
const lensGeo = new THREE.SphereGeometry(0.08, 16, 16);
const lens = new THREE.Mesh(lensGeo, glowPink);
lens.position.set(0, 0, 0.55);
droneGroup.add(lens);

// Arms & Propellers
const propGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.02, 32);
const propMat = new THREE.MeshPhysicalMaterial({ 
    color: 0xffffff, 
    transparent: true, 
    opacity: 0.2,
    roughness: 0.1,
    transmission: 0.5
});

const props = [];
const armPositions = [
    { x: 0.8, z: 0.8, isFront: true },
    { x: -0.8, z: 0.8, isFront: true },
    { x: 0.8, z: -0.8, isFront: false },
    { x: -0.8, z: -0.8, isFront: false }
];

armPositions.forEach(pos => {
    // Arm base
    const armGeo = new THREE.BoxGeometry(0.9, 0.08, 0.15);
    const arm = new THREE.Mesh(armGeo, metalMat);
    const angle = Math.atan2(pos.z, pos.x);
    arm.rotation.y = -angle;
    arm.position.set(pos.x/2, 0, pos.z/2);
    arm.castShadow = true;
    droneGroup.add(arm);

    // Motor Mount
    const motorGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 16);
    const motor = new THREE.Mesh(motorGeo, darkMetalMat);
    motor.position.set(pos.x, 0.05, pos.z);
    motor.castShadow = true;
    droneGroup.add(motor);
    
    // Motor LED
    const motorLedGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.05, 16);
    const motorLed = new THREE.Mesh(motorLedGeo, pos.isFront ? glowCyan : glowPink);
    motorLed.position.set(pos.x, 0.15, pos.z);
    droneGroup.add(motorLed);

    // Propeller Guard
    const guardGeo = new THREE.TorusGeometry(0.45, 0.02, 8, 32);
    const guard = new THREE.Mesh(guardGeo, darkMetalMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(pos.x, 0.2, pos.z);
    droneGroup.add(guard);

    // Propeller (Simple cylinder for high speed motion blur look)
    const prop = new THREE.Mesh(propGeo, propMat);
    prop.position.set(pos.x, 0.22, pos.z);
    prop.castShadow = true;
    
    // Propeller blades detail
    const bladeGeo = new THREE.BoxGeometry(0.8, 0.03, 0.05);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.5 });
    const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
    const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
    blade2.rotation.y = Math.PI / 2;
    prop.add(blade1);
    prop.add(blade2);
    
    props.push(prop);
    droneGroup.add(prop);
});

droneGroup.position.y = 0.5; // Initial height
scene.add(droneGroup);

// Camera Setup (Follow Drone)
const cameraOffset = new THREE.Vector3(0, 3, -6);

// --- 5. Physics & Controls ---
const physics = {
    velocity: new THREE.Vector3(0, 0, 0),
    rotationVelocity: new THREE.Vector3(0, 0, 0),
    gravity: -9.8,
    mass: 1.0,
    drag: 0.95, // Air resistance
    rotDrag: 0.85
};

const input = {
    pitch: 0, // W/S
    roll: 0,  // A/D
    yaw: 0,   // Q/E
    throttle: 0 // Shift/Space
};

const maxTilt = Math.PI / 4; // 45 degrees
const thrustPower = 30; // Increased for better lift

document.addEventListener('keydown', (e) => {
    switch(e.code) {
        case 'KeyW': input.pitch = 1; break;
        case 'KeyS': input.pitch = -1; break;
        case 'KeyA': input.roll = 1; break; // Fixed Roll direction
        case 'KeyD': input.roll = -1; break;
        case 'KeyQ': input.yaw = 1; break;
        case 'KeyE': input.yaw = -1; break;
        case 'ShiftLeft':
        case 'ShiftRight': input.throttle = 1; break;
        case 'Space': input.throttle = -0.5; break;
    }
});

document.addEventListener('keyup', (e) => {
    switch(e.code) {
        case 'KeyW':
        case 'KeyS': input.pitch = 0; break;
        case 'KeyA':
        case 'KeyD': input.roll = 0; break;
        case 'KeyQ':
        case 'KeyE': input.yaw = 0; break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'Space': input.throttle = 0; break;
    }
});

// --- 6. DOM Elements for HUD ---
const altEl = document.getElementById('alt-val');
const spdEl = document.getElementById('spd-val');
const pitchEl = document.getElementById('pitch-val');
const rollEl = document.getElementById('roll-val');

// --- 7. Main Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const dt = Math.min(clock.getDelta(), 0.1);

    // Apply Controls to target rotations
    const targetPitch = input.pitch * maxTilt;
    const targetRoll = input.roll * maxTilt;
    
    // Smooth rotation application
    droneGroup.rotation.x += (targetPitch - droneGroup.rotation.x) * 5 * dt;
    droneGroup.rotation.z += (targetRoll - droneGroup.rotation.z) * 5 * dt;
    droneGroup.rotation.y += input.yaw * 2 * dt;

    // Calculate Thrust vector based on rotation
    const thrustVector = new THREE.Vector3(0, 1, 0);
    thrustVector.applyEuler(droneGroup.rotation);
    
    // Base hover thrust (counters gravity) + input throttle
    let currentThrust = 0;
    if (droneGroup.position.y > 0.1) {
        currentThrust = -physics.gravity * physics.mass; // Hover baseline
    } else if (input.throttle > 0) {
        currentThrust = -physics.gravity * physics.mass; // Need baseline to takeoff
    }

    currentThrust += input.throttle * thrustPower;
    
    thrustVector.multiplyScalar(currentThrust);

    // Apply forces
    physics.velocity.x += thrustVector.x * dt;
    physics.velocity.y += (thrustVector.y + physics.gravity) * dt;
    physics.velocity.z += thrustVector.z * dt;

    // Apply Drag
    physics.velocity.multiplyScalar(physics.drag);

    // Update Position
    droneGroup.position.addScaledVector(physics.velocity, dt);

    // Ground Collision
    if (droneGroup.position.y < 0.2) {
        droneGroup.position.y = 0.2;
        physics.velocity.y = 0;
        physics.velocity.x *= 0.8; // Ground friction
        physics.velocity.z *= 0.8;
        droneGroup.rotation.x *= 0.9;
        droneGroup.rotation.z *= 0.9;
    }

    // Animate Propellers based on thrust
    const propSpeed = 15 + Math.abs(currentThrust);
    props.forEach((prop, i) => {
        // Alternate rotation direction
        prop.rotation.y += propSpeed * dt * (i % 2 === 0 ? 1 : -1);
    });

    // Update Camera Position smoothly
    const relativeCameraOffset = cameraOffset.clone().applyMatrix4(new THREE.Matrix4().extractRotation(droneGroup.matrix));
    const targetCamPos = droneGroup.position.clone().add(relativeCameraOffset);
    camera.position.lerp(targetCamPos, 5 * dt);
    camera.lookAt(droneGroup.position);

    // Update HUD
    altEl.innerText = Math.max(0, droneGroup.position.y - 0.2).toFixed(2);
    const speedKmh = Math.sqrt(physics.velocity.x**2 + physics.velocity.z**2) * 3.6; 
    spdEl.innerText = speedKmh.toFixed(1);
    pitchEl.innerText = (THREE.MathUtils.radToDeg(droneGroup.rotation.x)).toFixed(1);
    rollEl.innerText = (THREE.MathUtils.radToDeg(droneGroup.rotation.z)).toFixed(1);

    renderer.render(scene, camera);
}

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
