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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// ===== 4. Lights =====
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.6);
sunLight.position.set(5, 10, 5);
scene.add(sunLight);

// ===== 5. Floor =====
function makeFloorTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  const tileSize = 64;

  context.fillStyle = '#aebbd0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      context.fillStyle = (row + column) % 2 === 0 ? '#e5ebf4' : '#dce5f0';
      context.fillRect(
        column * tileSize + 2,
        row * tileSize + 2,
        tileSize - 4,
        tileSize - 4
      );
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ map: makeFloorTileTexture(), roughness: 0.82 })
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

// ===== 6.1 Ceiling and recessed light panels =====
function makeCeiling() {
  const ceiling = new THREE.Group();
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.9 });
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff1c2,
    emissiveIntensity: 0.8,
  });

  const ceilingShell = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 30), ceilingMat);
  ceilingShell.position.set(0, 6.1, 0);
  ceiling.add(ceilingShell);

  const panelGeometry = new THREE.BoxGeometry(2.4, 0.05, 0.65);
  [-9, 0, 9].forEach(x => [-5, 2, 9].forEach(z => {
    const panel = new THREE.Mesh(panelGeometry, panelMat);
    panel.position.set(x, 5.93, z);
    ceiling.add(panel);
  }));

  scene.add(ceiling);
}

makeCeiling();

// ===== 6.2 Side walls and interior trim =====
function makeSideWalls() {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7edf6, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f1e3d, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x1769f5, roughness: 0.7 });
  const wallGeometry = new THREE.BoxGeometry(0.35, 6, 23);
  const trimGeometry = new THREE.BoxGeometry(0.08, 0.28, 23);
  const accentGeometry = new THREE.BoxGeometry(0.04, 0.12, 23);

  [-1, 1].forEach(side => {
    const wallPanel = new THREE.Mesh(wallGeometry, wallMat);
    wallPanel.position.set(side * 15, 3, 3.5);
    scene.add(wallPanel);

    const trim = new THREE.Mesh(trimGeometry, trimMat);
    trim.position.set(side * 14.805, 0.16, 3.5);
    scene.add(trim);

    const accent = new THREE.Mesh(accentGeometry, accentMat);
    accent.position.set(side * 14.805, 3.25, 3.5);
    scene.add(accent);
  });
}

makeSideWalls();

// ===== 6.5 Professional supermarket shelves =====
let productData = [];
const textureLoader = new THREE.TextureLoader();
const clickableProducts = [];
const materialCache = {};
const frontMaterialsByCategory = {};
const productGeometryCache = {};
const productPackageStyles = [
  { shape: 'tall-rectangle', width: 0.3, height: 0.42, depth: 0.25 },
  { shape: 'square-front', width: 0.35, height: 0.35, depth: 0.27 },
  { shape: 'wide-quadrilateral', width: 0.39, height: 0.32, depth: 0.28 },
  { shape: 'slim-rectangle', width: 0.25, height: 0.42, depth: 0.28 },
];

const atlasTextures = {};
const atlasTexturePromises = {};
let loadingCompleted = 0;
let loadingTotal = 2;

function updateMallLoader(message) {
  const percentage = loadingTotal ? Math.round((loadingCompleted / loadingTotal) * 100) : 100;
  const progress = document.getElementById('mall-loading-progress');
  const track = document.querySelector('.loading-track');
  const percent = document.getElementById('mall-loading-percent');
  const status = document.getElementById('mall-loading-message');
  if (!progress || !track || !percent || !status) return;
  progress.style.width = percentage + '%';
  track.setAttribute('aria-valuenow', String(percentage));
  percent.textContent = percentage + '%';
  status.textContent = message;
}

function hideMallLoader() {
  const loader = document.getElementById('mall-loader');
  if (!loader) return;
  loader.classList.add('is-hidden');
  setTimeout(() => loader.remove(), 350);
}

function loadAtlasTexture(category) {
  if (!atlasTexturePromises[category]) {
    const file = category.toLowerCase().replaceAll(' ', '-');
    atlasTexturePromises[category] = textureLoader
      .loadAsync('/static/atlas/' + file + '.webp')
      .then(texture => {
        atlasTextures[category] = texture;
        const frontMaterial = frontMaterialsByCategory[category];
        if (frontMaterial) {
          frontMaterial.map = texture;
          frontMaterial.color.set(0xffffff);
          frontMaterial.needsUpdate = true;
        }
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

function getProductMaterials(item, packageStyle) {
  const cacheKey = item.category + '|' + item.color + '|' + packageStyle.shape;
  if (materialCache[cacheKey]) return materialCache[cacheKey];
  const sideMat = new THREE.MeshStandardMaterial({ color: item.color });
  const atlas = atlasTextures[item.category];
  const frontMat = frontMaterialsByCategory[item.category] || new THREE.MeshStandardMaterial({
    color: atlas && atlas.image ? 0xffffff : item.color,
    map: atlas && atlas.image ? atlas : null,
  });
  frontMaterialsByCategory[item.category] = frontMat;
  const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat];
  materialCache[cacheKey] = materials;
  return materials;
}

function applyProductAtlasUV(geometry, item) {
  const uv = geometry.attributes.uv;
  const atlasIndex = Number.isInteger(item.atlasIndex) ? item.atlasIndex : 0;
  const column = atlasIndex % 6;
  const row = Math.floor(atlasIndex / 6);
  const uStart = column / 6;
  const vStart = 1 - (row + 1) / 6;

  // BoxGeometry stores its +Z and -Z faces in UV entries 16 through 23.
  for (const faceStart of [16, 20]) {
    for (let index = faceStart; index < faceStart + 4; index++) {
      const u = uv.getX(index);
      const v = uv.getY(index);
      uv.setXY(index, uStart + u / 6, vStart + v / 6);
    }
  }
  uv.needsUpdate = true;
}

function makeProductGeometry(item, packageStyle) {
  const geometry = new THREE.BoxGeometry(
    packageStyle.width,
    packageStyle.height,
    packageStyle.depth
  );
  applyProductAtlasUV(geometry, item);
  return geometry;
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

function makePriceStripTexture(items, firstSlot, productCount) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const cellWidth = canvas.width / productCount;

  context.fillStyle = '#f4f8ff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = 'bold 16px Arial';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  for (let index = 0; index < productCount; index++) {
    const item = items[(firstSlot + index) % items.length];
    const left = index * cellWidth;
    context.fillStyle = index % 2 === 0 ? '#f4f8ff' : '#e7effb';
    context.fillRect(left, 0, cellWidth, canvas.height);
    context.fillStyle = '#0f1e3d';
    context.fillText('Rs. ' + item.price, left + cellWidth / 2, canvas.height / 2, cellWidth - 4);
    context.fillStyle = '#b6c7df';
    context.fillRect(left, 0, 2, canvas.height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 2;
  return texture;
}

function makeEntrance() {
  const entrance = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7edf6, roughness: 0.9 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f1e3d, roughness: 0.55 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x1769f5, metalness: 0.35, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x8ecdf2,
    metalness: 0.15,
    roughness: 0.12,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xdce5f0, metalness: 0.75, roughness: 0.25 });

  const sideWallGeometry = new THREE.BoxGeometry(12.9, 6, 0.35);
  [-8.55, 8.55].forEach(x => {
    const sideWall = new THREE.Mesh(sideWallGeometry, wallMat);
    sideWall.position.set(x, 3, 15);
    entrance.add(sideWall);
  });

  const headerWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.05, 0.35), wallMat);
  headerWall.position.set(0, 4.975, 15);
  entrance.add(headerWall);

  const postGeometry = new THREE.BoxGeometry(0.18, 3.15, 0.38);
  [-2.1, 2.1].forEach(x => {
    const post = new THREE.Mesh(postGeometry, frameMat);
    post.position.set(x, 1.575, 14.78);
    entrance.add(post);
  });

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(4.38, 0.28, 0.38), frameMat);
  topFrame.position.set(0, 3.18, 14.78);
  entrance.add(topFrame);

  const signTexture = makeSignTexture('MAIN ENTRANCE');
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 0.44, 0.08),
    [frameMat, frameMat, frameMat, frameMat, frameMat, signMat]
  );
  sign.position.set(0, 3.65, 14.72);
  entrance.add(sign);

  const doorGeometry = new THREE.BoxGeometry(1.98, 2.75, 0.045);
  [-1.02, 1.02].forEach(x => {
    const door = new THREE.Mesh(doorGeometry, glassMat);
    door.position.set(x, 1.4, 14.78);
    entrance.add(door);
  });

  const bottomTrack = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.06, 0.2), trackMat);
  bottomTrack.position.set(0, 0.04, 14.78);
  entrance.add(bottomTrack);

  [-0.1, 0.1].forEach(x => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.5, 0.045), handleMat);
    handle.position.set(x, 1.4, 14.71);
    entrance.add(handle);
  });

  scene.add(entrance);
}

function makeCheckoutCounter() {
  const checkout = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x0f1e3d });
  const blue = new THREE.MeshStandardMaterial({ color: 0x1769f5 });
  const counterTop = new THREE.MeshStandardMaterial({ color: 0xe8edf5 });
  const belt = new THREE.MeshStandardMaterial({ color: 0x303b4d });
  const green = new THREE.MeshStandardMaterial({ color: 0x27ae60 });
  const screen = new THREE.MeshStandardMaterial({ color: 0x152b4d, emissive: 0x1769f5, emissiveIntensity: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.15), navy);
  body.position.set(0, 0.5, 0);
  checkout.add(body);

  const top = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.12, 1.28), counterTop);
  top.position.set(0, 1.03, 0);
  checkout.add(top);

  const beltTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.035, 0.82), belt);
  beltTop.position.set(-0.75, 1.11, 0);
  checkout.add(beltTop);

  const scanner = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.32), green);
  scanner.position.set(0.15, 1.16, -0.22);
  checkout.add(scanner);

  const registerBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.42), blue);
  registerBase.position.set(1.05, 1.15, 0.05);
  checkout.add(registerBase);

  const register = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.12), navy);
  register.position.set(1.05, 1.4, 0.18);
  register.rotation.x = -0.12;
  checkout.add(register);

  const display = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.27, 0.025), screen);
  display.position.set(1.05, 1.41, 0.095);
  display.rotation.x = -0.12;
  checkout.add(display);

  const signTexture = makeSignTexture('CHECKOUT');
  const signMaterial = new THREE.MeshStandardMaterial({ map: signTexture });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.34, 0.035),
    [blue, blue, blue, blue, blue, signMaterial]
  );
  sign.position.set(0, 0.55, -0.59);
  checkout.add(sign);

  checkout.position.set(7.1, 0, 10.6);
  scene.add(checkout);

  const postMaterial = new THREE.MeshStandardMaterial({ color: 0xd6dfed, metalness: 0.55, roughness: 0.35 });
  const queueRailMaterial = new THREE.MeshStandardMaterial({ color: 0x1769f5 });
  const queue = new THREE.Group();
  const queueX = [4.45, 5.55];
  const queueZ = [11.8, 13.1, 14.4];

  queueX.forEach(x => queueZ.forEach(z => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.9, 10), postMaterial);
    post.position.set(x, 0.45, z);
    queue.add(post);
  }));

  queueZ.slice(0, -1).forEach(z => queueX.forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 1.3), queueRailMaterial);
    rail.position.set(x, 0.68, z + 0.65);
    queue.add(rail);
  }));

  scene.add(queue);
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
    const priceStripMaterial = new THREE.MeshStandardMaterial({
      map: makePriceStripTexture(items, (level * sides.length + sides.length - 1) * productCount, productCount),
      roughness: 0.85,
    });
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.12, 0.03),
      [stripMat, stripMat, stripMat, stripMat, priceStripMaterial, priceStripMaterial]
    );
    strip.position.set(0, boardY + 0.03, 0.46);
    shelf.add(strip);

    for (let sideIndex = 0; sideIndex < sides.length; sideIndex++) {
      const sideZ = sides[sideIndex];
      for (let i = 0; i < productCount; i++) {
        const itemSlot = (level * sides.length + sideIndex) * productCount + i;
        const item = items[itemSlot % items.length];
        const atlasIndex = Number.isInteger(item.atlasIndex) ? item.atlasIndex : 0;
        const packageStyle = productPackageStyles[atlasIndex % productPackageStyles.length];
        const geometryKey = packageStyle.shape + '|' + atlasIndex;
        let geometry = productGeometryCache[geometryKey];
        if (!geometry) {
          geometry = makeProductGeometry(item, packageStyle);
          productGeometryCache[geometryKey] = geometry;
        }
        const product = new THREE.Mesh(
          geometry,
          getProductMaterials(item, packageStyle)
        );
        product.position.set(
          -width / 2 + 0.3 + i * 0.5,
          boardY + packageStyle.height / 2 + 0.03,
          sideZ
        );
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

makeCheckoutCounter();
makeEntrance();

// ===== LAYOUT: load products from Django, then build category shelves =====
fetch('/api/products/')
  .then(response => {
    if (!response.ok) throw new Error('Product request failed: ' + response.status);
    return response.json();
  })
  .then(data => {
    productData = data;
const counters = {};
productData.forEach(p => {
  counters[p.category] = counters[p.category] || 0;
  p.atlasIndex = counters[p.category]++;
});

    // Start atlas downloads in parallel, but build shelves immediately.
    const atlasCategories = [...new Set(productData.map(item => item.category))];
    loadingTotal = 2;
    loadingCompleted = 1;
    updateMallLoader('Building the 3D shelves…');
    // Product faces use fallback colours until each atlas arrives.
    atlasCategories.forEach(loadAtlasTexture);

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

    loadingCompleted = loadingTotal;
    updateMallLoader('Shelves are ready! Product images will finish loading in the background.');
    requestAnimationFrame(() => setTimeout(hideMallLoader, 250));
  })
  .catch(error => {
    console.error('The supermarket could not be built:', error);
    updateMallLoader('The mall could not load. Please refresh the page to try again.');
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
const mallBounds = { minX: -11.5, maxX: 11.5, minZ: -6.5, maxZ: 12.5 };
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

  camera.position.x = Math.max(mallBounds.minX, Math.min(mallBounds.maxX, camera.position.x));
  camera.position.z = Math.max(mallBounds.minZ, Math.min(mallBounds.maxZ, camera.position.z));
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
let mallAudioContext = null;
let mallAmbienceEnabled = false;

async function toggleMallAmbience() {
  const button = document.getElementById('ambience-toggle');
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast('Sound is not supported by this browser.');
    return;
  }

  try {
    if (!mallAudioContext) {
      mallAudioContext = new AudioContextClass();
      const duration = 2;
      const buffer = mallAudioContext.createBuffer(1, mallAudioContext.sampleRate * duration, mallAudioContext.sampleRate);
      const samples = buffer.getChannelData(0);
      let previousSample = 0;
      for (let index = 0; index < samples.length; index++) {
        previousSample = (previousSample + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        samples[index] = previousSample * 3.5;
      }

      const source = mallAudioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = mallAudioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      const volume = mallAudioContext.createGain();
      volume.gain.value = 0.035;
      source.connect(filter).connect(volume).connect(mallAudioContext.destination);
      source.start();
    }

    mallAmbienceEnabled = !mallAmbienceEnabled;
    if (mallAmbienceEnabled) await mallAudioContext.resume();
    else await mallAudioContext.suspend();

    button.setAttribute('aria-pressed', String(mallAmbienceEnabled));
    button.setAttribute('aria-label', mallAmbienceEnabled ? 'Turn mall sounds off' : 'Turn mall sounds on');
    button.textContent = mallAmbienceEnabled ? '🔊 Sound on' : '🔇 Sound off';
  } catch (error) {
    mallAmbienceEnabled = false;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Turn mall sounds on');
    button.textContent = '🔇 Sound off';
    showToast('Mall sound could not start in this browser.');
  }
}

function playProductChime() {
  if (!mallAudioContext || !mallAmbienceEnabled || mallAudioContext.state !== 'running') return;
  const oscillator = mallAudioContext.createOscillator();
  const envelope = mallAudioContext.createGain();
  const now = mallAudioContext.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(660, now);
  oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.09);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.025, now + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  oscillator.connect(envelope).connect(mallAudioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.19);
}

document.getElementById('ambience-toggle')?.addEventListener('click', toggleMallAmbience);
document.addEventListener('visibilitychange', () => {
  if (!mallAudioContext) return;
  if (document.hidden) mallAudioContext.suspend();
  else if (mallAmbienceEnabled) mallAudioContext.resume();
});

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
  playProductChime();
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
