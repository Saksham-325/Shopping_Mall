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
let productData = [];
const textureLoader = new THREE.TextureLoader();
const clickableProducts = [];
const materialCache = {};

const atlasTextures = {};
const atlasTexturePromises = {};

function loadAtlasTexture(category) {
  if (!atlasTexturePromises[category]) {
    const file = category.toLowerCase().replaceAll(' ', '-');
    atlasTexturePromises[category] = textureLoader
      .loadAsync('/static/atlas/' + file + '.webp')
      .then(texture => {
        atlasTextures[category] = texture;
        return texture;
      })
      .catch(error => {
        console.error('Could not load atlas for ' + category + ':', error);
        atlasTextures[category] = null;
        return null;
      });
  }
  return atlasTexturePromises[category];
}

function makeFallbackProductTexture(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = item.color || '#1769f5';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.name, 128, 128, 220);
  return new THREE.CanvasTexture(canvas);
}

function getProductMaterials(item) {
  if (materialCache[item.name]) return materialCache[item.name];
  const sideMat = new THREE.MeshStandardMaterial({ color: item.color });
  const atlas = atlasTextures[item.category];
  let tex;

  if (atlas && atlas.image) {
    tex = atlas.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const col = item.atlasIndex % 6;
    const row = Math.floor(item.atlasIndex / 6);
    tex.repeat.set(1 / 6, 1 / 6);
    tex.offset.set(col / 6, 1 - (row + 1) / 6);
    tex.needsUpdate = true;
  } else {
    tex = makeFallbackProductTexture(item);
  }

  const frontMat = new THREE.MeshStandardMaterial({ map: tex });
  const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat];
  materialCache[item.name] = materials;
  return materials;
}

function makeSignTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1769f5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 54px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2);
  return new THREE.CanvasTexture(canvas);
}

function makeShelf(x, z, rotationY = 0, width = 4, doubleSided = false, category = '') {
  const shelfProducts = productData.filter(p => p.category === category);
  const items = shelfProducts.length > 0 ? shelfProducts : productData;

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

  // Top sign board with category name
  const signMat = new THREE.MeshStandardMaterial({ map: makeSignTexture(category) });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.35, 0.1),
    [stripMat, stripMat, stripMat, stripMat, signMat, signMat]
  );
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
        const item = items[(i + level * 3) % items.length];
        const product = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.4, 0.3),
          getProductMaterials(item)
        );
        product.position.set(-width / 2 + 0.3 + i * 0.5, boardY + 0.23, sideZ);
        product.userData = item;
        clickableProducts.push(product);
        shelf.add(product);
      }
    }
  }

  shelf.position.set(x, 0, z);
  shelf.rotation.y = rotationY;
  scene.add(shelf);
}

// ===== LAYOUT: load products from Django, then build category shelves =====
fetch('/api/products/')
  .then(response => {
    if (!response.ok) throw new Error('Product request failed: ' + response.status);
    return response.json();
  })
  .then(async data => {
    productData = data;
const counters = {};
productData.forEach(p => {
  counters[p.category] = counters[p.category] || 0;
  p.atlasIndex = counters[p.category]++;
});

    // Wait for atlas images before cloning per-product textures.
    // Cloning before TextureLoader finishes leaves each clone image undefined.
    const atlasCategories = [...new Set(productData.map(item => item.category))];
    await Promise.all(atlasCategories.map(loadAtlasTexture));

    const categoryContainer = document.getElementById('category-jumps');
    atlasCategories.forEach(category => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = category;
      button.addEventListener('click', () => jumpToCategory(category));
      categoryContainer.appendChild(button);
    });

    // FRONT wall (3 large)
    makeShelf(-6.5, -7.4, 0, 6, false, 'Beverages');
    makeShelf(0, -7.4, 0, 6, false, 'Noodles');
    makeShelf(6.5, -7.4, 0, 6, false, 'Chocolates');

    // LEFT wall (2 large, rotated)
    makeShelf(-10, -3, Math.PI / 2, 6, false, 'Snacks');
    makeShelf(-10, 3.5, Math.PI / 2, 6, false, 'Ice Creams');

    // RIGHT wall (2 large, rotated)
    makeShelf(10, -3, -Math.PI / 2, 6, false, 'Chips and Crisps');
    makeShelf(10, 3.5, -Math.PI / 2, 6, false, 'Cakes and Pastries');

    // MIDDLE: front-to-back gondola columns
    makeShelf(-5, -1, Math.PI / 2, 7, true, 'Street Food');
    makeShelf(0, -1, Math.PI / 2, 7, true, 'Home Appliances');
    makeShelf(5, -1, Math.PI / 2, 7, true, 'Body Products');
  })
  .catch(error => {
    console.error('The supermarket could not be built:', error);
    showToast('Products could not load. Refresh the page to try again.');
  });

// ===== 6.6 Mouse drag look-around (360) =====
let yaw = 0;
let pitch = 0;
let dragging = false;
let lastX = 0, lastY = 0;

renderer.domElement.style.cursor = 'grab';

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
  renderer.domElement.style.cursor = 'grabbing';
});

window.addEventListener('pointerup', () => {
  dragging = false;
  renderer.domElement.style.cursor = 'grab';
});

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw   -= (e.clientX - lastX) * 0.012;
  pitch -= (e.clientY - lastY) * 0.012;
  pitch = Math.max(-0.6, Math.min(0.6, pitch));
  lastX = e.clientX;
  lastY = e.clientY;
});

// ===== 6.7 Keyboard walking =====
const keys = {};
const movementKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  const key = e.key.toLowerCase();
  if (movementKeys.includes(key)) e.preventDefault();
  keys[key] = true;
});
document.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => Object.keys(keys).forEach(key => { keys[key] = false; }));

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

  camera.position.x = Math.max(-13, Math.min(13, camera.position.x));
  camera.position.z = Math.max(-6.8, Math.min(13, camera.position.z));
  camera.position.y = 1.7;
}

// ===== 6.8 Window resize =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== 6.9 Click product -> add to cart =====
let cart = [];
try {
  cart = JSON.parse(localStorage.getItem('saksham-cart') || '[]');
  if (!Array.isArray(cart)) cart = [];
} catch (_) {
  cart = [];
}
const raycaster = new THREE.Raycaster();
let downX = 0, downY = 0;

document.addEventListener('pointerdown', (e) => {
  if (e.target === renderer.domElement) { downX = e.clientX; downY = e.clientY; }
});

document.addEventListener('pointerup', (e) => {
  if (e.target !== renderer.domElement) return;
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
  const existing = cart.find(entry => entry.id === item.id);
  if (existing) existing.quantity += 1;
  else cart.push({ id: item.id, name: item.name, price: Number(item.price), category: item.category, quantity: 1 });
  saveCart();
  renderCart();
  showToast('✅ ' + item.name + ' added to cart');
}

function saveCart() {
  localStorage.setItem('saksham-cart', JSON.stringify(cart));
}

function changeCartQuantity(productId, change) {
  const item = cart.find(entry => entry.id === Number(productId));
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== item.id);
  saveCart();
  renderCart();
}

function renderCart() {
  const box = document.getElementById('cart-items');
  box.replaceChildren();
  if (cart.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'cart-empty';
    empty.textContent = 'Cart is empty. Click a product on a shelf!';
    box.appendChild(empty);
  } else {
    cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      const name = document.createElement('span');
      name.textContent = item.name + ' · Rs. ' + item.price;
      const controls = document.createElement('span');
      controls.className = 'quantity-controls';
      [-1, 1].forEach(change => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = change < 0 ? '−' : '+';
        button.setAttribute('aria-label', (change < 0 ? 'Remove one ' : 'Add one ') + item.name);
        button.addEventListener('click', () => changeCartQuantity(item.id, change));
        controls.appendChild(button);
      });
      const quantity = document.createElement('b');
      quantity.textContent = '×' + item.quantity;
      controls.appendChild(quantity);
      row.append(name, controls);
      box.appendChild(row);
    });
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cart-count').textContent = count;
  document.getElementById('cart-total').textContent = 'Total: Rs. ' + total;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.style.opacity = 1;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.style.opacity = 0, 1800);
}

// ===== Saved order + receipt =====
function renderReceipt(orderId, total, items) {
  document.getElementById('bill-order').textContent = 'Order #' + orderId + ' · ' + new Date().toLocaleString();
  const rows = document.getElementById('bill-items');
  rows.replaceChildren();
  items.forEach(item => {
    const row = document.createElement('div');
    row.className = 'bill-row';
    const name = document.createElement('span');
    name.textContent = item.name + ' × ' + item.quantity;
    const price = document.createElement('b');
    price.textContent = 'Rs. ' + (item.price * item.quantity);
    row.append(name, price);
    rows.appendChild(row);
  });
  document.getElementById('bill-total').textContent = 'Grand Total: Rs. ' + total;
  document.getElementById('bill-overlay').style.display = 'flex';
}

async function checkout() {
  if (cart.length === 0) {
    showToast('🛒 Cart is empty — click products first!');
    return;
  }
  if (document.body.dataset.authenticated !== 'true') {
    window.location.href = '/login/?next=/';
    return;
  }
  const button = document.getElementById('checkout-btn');
  button.disabled = true;
  try {
    const response = await fetch('/api/orders/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
      },
      body: JSON.stringify({ items: cart.map(item => ({ id: item.id, quantity: item.quantity })) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save your order.');
    renderReceipt(result.order_id, result.total, result.items);
  } catch (error) {
    showToast(error.message || 'Could not place the order. Try again.');
  } finally {
    button.disabled = false;
  }
}

function closeBill() {
  document.getElementById('bill-overlay').style.display = 'none';
  cart = [];
  saveCart();
  renderCart();
}

const shelfPositions = {
  'Beverages': [-6.5, -5.3, -6.5, -7.4], 'Noodles': [0, -5.3, 0, -7.4],
  'Chocolates': [6.5, -5.3, 6.5, -7.4],
  'Snacks': [-8.1, -3, -10, -3], 'Ice Creams': [-8.1, 3.5, -10, 3.5],
  'Chips and Crisps': [8.1, -3, 10, -3], 'Cakes and Pastries': [8.1, 3.5, 10, 3.5],
  'Street Food': [-5, 2, -5, -1], 'Home Appliances': [0, 2, 0, -1],
  'Body Products': [5, 2, 5, -1],
};

function jumpToCategory(category) {
  const position = shelfPositions[category];
  if (!position) return;
  const [x, z, targetX, targetZ] = position;
  camera.position.set(x, 1.7, z);
  yaw = Math.atan2(-(targetX - x), -(targetZ - z));
  pitch = 0;
  showToast('Showing ' + category);
}

function buildCategoryButtons() {
  const container = document.getElementById('category-jumps');
  [...new Set(productData.map(item => item.category))].forEach(category => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = category;
    button.addEventListener('click', () => jumpToCategory(category));
    container.appendChild(button);
  });
}

function searchProducts(query) {
  const results = document.getElementById('search-results');
  results.replaceChildren();
  const text = query.trim().toLowerCase();
  if (!text) return;
  const matches = productData.filter(item => item.name.toLowerCase().includes(text) || item.category.toLowerCase().includes(text)).slice(0, 8);
  matches.forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.name + ' · ' + item.category + ' · Rs. ' + item.price;
    button.addEventListener('click', () => {
      jumpToCategory(item.category);
      const mesh = clickableProducts.find(product => product.userData.id === item.id);
      if (mesh) {
        mesh.scale.set(1.25, 1.25, 1.25);
        setTimeout(() => mesh.scale.set(1, 1, 1), 3500);
      }
      results.replaceChildren();
    });
    results.appendChild(button);
  });
  if (!matches.length) {
    const empty = document.createElement('span');
    empty.textContent = 'No matching products';
    results.appendChild(empty);
  }
}

document.getElementById('product-search')?.addEventListener('input', event => searchProducts(event.target.value));
document.querySelectorAll('[data-walk]').forEach(button => {
  const keysByDirection = { forward: 'w', back: 's', left: 'a', right: 'd' };
  const key = keysByDirection[button.dataset.walk];
  button.addEventListener('pointerdown', event => { event.preventDefault(); keys[key] = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => button.addEventListener(type, () => { keys[key] = false; }));
});

renderCart();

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
