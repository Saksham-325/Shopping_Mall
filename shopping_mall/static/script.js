// ===== 1. Scene: the 3D world =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe9f5); // light blue-grey sky/walls colour

// ===== 2. Camera: your eyes =====
const camera = new THREE.PerspectiveCamera(
  70,                                        // view angle
  window.innerWidth / window.innerHeight,    // screen shape
  0.1,                                       // nearest visible
  100                                        // farthest visible
);
camera.position.set(0, 1.7, 8); // x=0 centre, y=1.7 eye height, z=8 standing back

// ===== 3. Renderer: the painter =====
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement); // canvas appears on page

// ===== 4. Lights =====
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.6);
sunLight.position.set(5, 10, 5);
scene.add(sunLight);

// ===== 5. Floor =====
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0xc9d6ee })
);
floor.rotation.x = -Math.PI / 2; // lay the plane flat
scene.add(floor);

// ===== 6. Back wall =====
const wall = new THREE.Mesh(
  new THREE.BoxGeometry(30, 6, 0.5),
  new THREE.MeshStandardMaterial({ color: 0x0f1e3d })
);
wall.position.set(0, 3, -8);
scene.add(wall);

// ===== 6.6 Mouse drag look-around =====
let yaw = 0;    // left-right angle
let pitch = 0;  // up-down angle
let dragging = false;
let lastX = 0, lastY = 0;

document.addEventListener('mousedown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});

document.addEventListener('mouseup', () => dragging = false);

document.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  yaw   -= (e.clientX - lastX) * 0.003;
  pitch -= (e.clientY - lastY) * 0.003;
  pitch = Math.max(-0.6, Math.min(0.6, pitch)); // don't flip upside down
  lastX = e.clientX;
  lastY = e.clientY;
});

// ===== 6.7 Keyboard walking =====
const keys = {};
document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
document.addEventListener('keyup',   (e) => keys[e.key.toLowerCase()] = false);

function moveCamera() {
  const speed = 0.08;
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  if (keys['w'] || keys['arrowup'])    { camera.position.x += forwardX * speed; camera.position.z += forwardZ * speed; }
  if (keys['s'] || keys['arrowdown'])  { camera.position.x -= forwardX * speed; camera.position.z -= forwardZ * speed; }
  if (keys['a'] || keys['arrowleft'])  { camera.position.x -= rightX * speed;   camera.position.z -= rightZ * speed; }
  if (keys['d'] || keys['arrowright']) { camera.position.x += rightX * speed;   camera.position.z += rightZ * speed; }

  camera.position.y = 1.7; // always eye height
}

// ===== 6.8 Window resize =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});




// ===== 7. Animation loop: redraw again and again =====
// ===== 7. Animation loop =====
function animate() {
  requestAnimationFrame(animate);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  moveCamera();
  renderer.render(scene, camera);
}
animate();




// ===== 6.5 Shelves with products =====
const productColors = [0xe74c3c, 0xf39c12, 0x27ae60, 0x2980b9, 0x8e44ad, 0xe91e63];

function makeShelf(x, z) {
  // Side supports (2 tall posts)
  for (let side = -1; side <= 1; side += 2) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x0f1e3d })
    );
    post.position.set(x + side * 1.5, 1, z);
    scene.add(post);
  }

  // 3 boards with products
  for (let level = 0; level < 3; level++) {
    const boardY = 0.5 + level * 0.6;

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.08, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x1769f5 })
    );
    board.position.set(x, boardY, z);
    scene.add(board);

    // 6 products on this board
    for (let i = 0; i < 6; i++) {
      const product = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.35, 0.35),
        new THREE.MeshStandardMaterial({ color: productColors[i] })
      );
      product.position.set(x - 1.25 + i * 0.5, boardY + 0.22, z);
      scene.add(product);
    }
  }
}

// Place 5 shelves in the mall
makeShelf(-4, -2);
makeShelf(-4, 2);
makeShelf(4, -2);
makeShelf(4, 2);
makeShelf(0, -5);