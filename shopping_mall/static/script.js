// ===== 1. Scene: the 3D world =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe9f5);

// ===== 2. Camera: your eyes =====
const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 1.7, 8);

// ===== 3. Renderer: the painter =====
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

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
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// ===== 6. Back wall =====
const wall = new THREE.Mesh(
  new THREE.BoxGeometry(30, 6, 0.5),
  new THREE.MeshStandardMaterial({ color: 0x0f1e3d })
);
wall.position.set(0, 3, -8);
scene.add(wall);

// ===== 6.5 Professional supermarket shelves =====
const productColors = [0xe74c3c, 0xf39c12, 0x27ae60, 0x2980b9, 0x8e44ad, 0xe91e63];

const productData = [
  { name: 'Momo Pack',   price: 250 },
  { name: 'Chowmein',    price: 180 },
  { name: 'Cold Drink',  price: 80 },
  { name: 'Chocolate',   price: 120 },
  { name: 'Biscuit',     price: 60 },
  { name: 'Juice',       price: 150 },
];
const clickableProducts = [];

function makeShelf(x, z, rotationY = 0, width = 4, doubleSided = false) {
  const shelf = new THREE.Group();
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f1e3d });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xe8edf5 });
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x1769f5 });

  // Back panel (only for wall shelves)
  if (!doubleSided) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, 2.2, 0.08), navyMat);
    back.position.set(0, 1.1, -0.4);
    shelf.add(back);
  }

  // Side posts
  for (let side = -1; side <= 1; side += 2) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.9), navyMat);
    post.position.set(side * width / 2, 1.1, 0);
    shelf.add(post);
  }

  // Top sign board
  const sign = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, 0.1), stripMat);
  sign.position.set(0, 2.35, 0);
  shelf.add(sign);

  // Base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, 0.9), navyMat);
  base.position.set(0, 0.12, 0);
  shelf.add(base);

  // 3 levels of boards + products
  const sides = doubleSided ? [-0.22, 0.22] : [0.05];
  const productCount = Math.floor(width / 0.5);

  for (let level = 0; level < 3; level++) {
    const boardY = 0.55 + level * 0.6;

    const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.9), boardMat);
    board.position.set(0, boardY, 0);
    shelf.add(board);

    // Price strip on board front edge
    const strip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.03), stripMat);
    strip.position.set(0, boardY, 0.46);
    shelf.add(strip);

    for (const sideZ of sides) {
      for (let i = 0; i < productCount; i++) {
        const product = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.4, 0.3),
          new THREE.MeshStandardMaterial({ color: productColors[(i + level) % 6] })
        );
        product.position.set(-width / 2 + 0.3 + i * 0.5, boardY + 0.23, sideZ);
        product.userData = productData[(i + level) % 6];
        clickableProducts.push(product);
        shelf.add(product);
      }
    }
  }

  shelf.position.set(x, 0, z);
  shelf.rotation.y = rotationY;
  scene.add(shelf);
}

// ===== LAYOUT: wide aisles, clear entrance =====
// FRONT wall (3 large)
makeShelf(-6.5, -7.4, 0, 6);
makeShelf(0, -7.4, 0, 6);
makeShelf(6.5, -7.4, 0, 6);

// LEFT wall (2 large, rotated)
makeShelf(-10, -3, Math.PI / 2, 6);
makeShelf(-10, 3.5, Math.PI / 2, 6);

// RIGHT wall (2 large, rotated)
makeShelf(10, -3, -Math.PI / 2, 6);
makeShelf(10, 3.5, -Math.PI / 2, 6);

// MIDDLE: front-to-back gondola columns, aisles running deep
makeShelf(-5, -1, Math.PI / 2, 7, true);
makeShelf(0, -1, Math.PI / 2, 7, true);
makeShelf(5, -1, Math.PI / 2, 7, true);

// ===== 6.6 Mouse drag look-around =====
let yaw = 0;
let pitch = 0;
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
  pitch = Math.max(-0.6, Math.min(0.6, pitch));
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

  camera.position.y = 1.7;
}

// ===== 6.8 Window resize =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== 6.9 Click product -> add to cart =====
const cart = [];
const raycaster = new THREE.Raycaster();
let downX = 0, downY = 0;

document.addEventListener('mousedown', (e) => { downX = e.clientX; downY = e.clientY; });

document.addEventListener('mouseup', (e) => {
  if (Math.abs(e.clientX - downX) > 5 || Math.abs(e.clientY - downY) > 5) return;

  const mouse = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(clickableProducts);
  if (hits.length > 0) {
    addToCart(hits[0].object.userData);
  }
});

function addToCart(item) {
  cart.push(item);
  renderCart();
  showToast('✅ ' + item.name + ' added — Rs. ' + item.price);
}

function renderCart() {
  const box = document.getElementById('cart-items');
  if (cart.length === 0) {
    box.innerHTML = '<p class="cart-empty">Cart is empty.<br>Click a product on the shelf!</p>';
  } else {
    box.innerHTML = cart.map(item =>
      '<div class="cart-item"><span>' + item.name + '</span><b>Rs. ' + item.price + '</b></div>'
    ).join('');
  }
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  document.getElementById('cart-total').textContent = 'Total: Rs. ' + total;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.style.opacity = 1;
  setTimeout(() => toast.style.opacity = 0, 1800);
}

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






// ===== Checkout + bill =====
function checkout() {
  if (cart.length === 0) {
    showToast('🛒 Cart is empty — click products first!');
    return;
  }

  const grouped = {};
  cart.forEach(item => {
    if (!grouped[item.name]) grouped[item.name] = { price: item.price, qty: 0 };
    grouped[item.name].qty++;
  });

  const orderId = 'ORD' + Date.now().toString().slice(-6);
  document.getElementById('bill-order').textContent =
    'Order ID: ' + orderId + ' · ' + new Date().toLocaleString();

  document.getElementById('bill-items').innerHTML =
    Object.entries(grouped).map(([name, info]) =>
      '<div class="bill-row"><span>' + name + ' × ' + info.qty +
      '</span><b>Rs. ' + (info.price * info.qty) + '</b></div>'
    ).join('');

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  document.getElementById('bill-total').textContent = 'Grand Total: Rs. ' + total;

  document.getElementById('bill-overlay').style.display = 'flex';
}

function closeBill() {
  document.getElementById('bill-overlay').style.display = 'none';
  cart.length = 0;
  renderCart();
}