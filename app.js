/* ═══════════════════════════════════════════════════════════════════════
   SMART ROUTE FINDER SYSTEM
   ──────────────────────────────────────────────────────────────────────
   A 3D graph visualization with Dijkstra's shortest-path algorithm.
   Built with Three.js for rendering and GSAP for cinematic animations.
   
   FEATURES:
   - 3D billboard text labels on every node (always face camera)
   - Edge weight labels on every connection
   - Step-by-step Dijkstra exploration visualization
   - Algorithm trace log panel
   ═══════════════════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────
// 1.  GRAPH DATA STRUCTURE
//     City layout with named vertices, 3D coords, and weighted edges
// ─────────────────────────────────────────────

const GRAPH = {
  vertices: [
    { id: 0, name: "Central Hub",      x:  0,   y: 0,   z:  0    },
    { id: 1, name: "Tech District",    x:  5,   y: 0.5, z: -3    },
    { id: 2, name: "Harbor Bay",       x:  7,   y: 0,   z:  4    },
    { id: 3, name: "Uptown Plaza",     x: -4,   y: 1,   z: -5    },
    { id: 4, name: "Green Park",       x: -6,   y: 0,   z:  2    },
    { id: 5, name: "Sky Tower",        x:  2,   y: 2,   z: -7    },
    { id: 6, name: "Market Square",    x: -3,   y: 0,   z:  6    },
    { id: 7, name: "Data Center",      x:  8,   y: 1,   z: -1    },
    { id: 8, name: "Quantum Lab",      x: -7,   y: 1.5, z: -4    },
    { id: 9, name: "Neon Strip",       x:  4,   y: 0,   z:  7    },
  ],

  // Edges: [sourceId, targetId, weight]
  edges: [
    [0, 1, 4],  [0, 3, 3],  [0, 4, 5],  [0, 6, 6],
    [1, 2, 3],  [1, 5, 5],  [1, 7, 4],
    [2, 7, 2],  [2, 9, 4],
    [3, 5, 3],  [3, 8, 4],  [3, 0, 3],
    [4, 6, 3],  [4, 8, 5],
    [5, 7, 6],
    [6, 9, 5],
    [7, 9, 6],
    [8, 4, 5],  [8, 3, 4],
    [9, 6, 5],
  ]
};

// Build adjacency list from edge definitions
function buildAdjacencyList(graph) {
  const adj = {};
  graph.vertices.forEach(v => { adj[v.id] = []; });
  graph.edges.forEach(([src, dst, w]) => {
    adj[src].push({ node: dst, weight: w });
    adj[dst].push({ node: src, weight: w }); // undirected
  });
  return adj;
}

const adjacencyList = buildAdjacencyList(GRAPH);


// ─────────────────────────────────────────────
// 2.  DIJKSTRA'S ALGORITHM
//     Primary:  Python API on Vercel (/api/dijkstra)
//     Fallback: Local JS implementation (for offline/local file use)
// ─────────────────────────────────────────────

/**
 * Calls the Python backend API to run Dijkstra.
 * Falls back to the local JS implementation if the API is unreachable.
 */
async function runDijkstra(startId, endId) {
  try {
    const response = await fetch('/api/dijkstra', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start: startId, end: endId }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Dijkstra computed by Python backend');
      showStatus('Path computed by Python backend', 2000);
      updateBackendBadge('python');
      return data;
    } else {
      throw new Error(`API returned ${response.status}`);
    }
  } catch (err) {
    console.warn('⚠️ Python API unavailable, using JS fallback:', err.message);
    updateBackendBadge('javascript');
    return dijkstraLocal(startId, endId);
  }
}

/**
 * Updates the title badge to show which backend is running.
 */
function updateBackendBadge(backend) {
  const badge = document.getElementById('title-badge');
  const existing = document.getElementById('backend-badge');
  if (existing) existing.remove();

  const el = document.createElement('p');
  el.id = 'backend-badge';
  el.style.cssText = `
    margin-top: 6px;
    font-family: 'Orbitron', sans-serif;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
    padding: 3px 10px;
    border-radius: 6px;
    display: inline-block;
  `;

  if (backend === 'python') {
    el.textContent = '🐍 Python Backend';
    el.style.color = '#39ff14';
    el.style.border = '1px solid rgba(57, 255, 20, 0.3)';
    el.style.background = 'rgba(57, 255, 20, 0.06)';
  } else {
    el.textContent = '⚡ JS Fallback';
    el.style.color = '#fbbf24';
    el.style.border = '1px solid rgba(251, 191, 36, 0.3)';
    el.style.background = 'rgba(251, 191, 36, 0.06)';
  }

  badge.appendChild(el);
}

/**
 * Finds the shortest path and records each algorithm step.
 * @param {number} startId - The starting vertex ID.
 * @param {number} endId   - The destination vertex ID.
 * @returns {{ path: number[], cost: number, steps: object[] } | null}
 */
function dijkstraLocal(startId, endId) {
  const dist = {};
  const prev = {};
  const visited = new Set();
  const steps = [];  // Record every exploration step

  // Initialize distances
  GRAPH.vertices.forEach(v => {
    dist[v.id] = Infinity;
    prev[v.id] = null;
  });
  dist[startId] = 0;

  steps.push({
    type: 'start',
    node: startId,
    message: `Initialize: Set dist[${GRAPH.vertices[startId].name}] = 0, all others = ∞`
  });

  const pq = [{ node: startId, cost: 0 }];

  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost);
    const { node: current, cost: currentCost } = pq.shift();

    if (visited.has(current)) continue;
    visited.add(current);

    steps.push({
      type: 'visit',
      node: current,
      dist: currentCost,
      message: `Visit: ${GRAPH.vertices[current].name} (dist = ${currentCost})`
    });

    // Reached destination
    if (current === endId) {
      const path = [];
      let step = endId;
      while (step !== null) {
        path.unshift(step);
        step = prev[step];
      }
      steps.push({
        type: 'found',
        node: endId,
        message: `Found shortest path! Cost = ${dist[endId]}`
      });
      return { path, cost: dist[endId], steps };
    }

    // Relax neighbors
    for (const neighbor of adjacencyList[current]) {
      if (visited.has(neighbor.node)) continue;
      const newDist = currentCost + neighbor.weight;

      steps.push({
        type: 'relax',
        from: current,
        to: neighbor.node,
        weight: neighbor.weight,
        newDist: newDist,
        oldDist: dist[neighbor.node],
        message: `Check edge: ${GRAPH.vertices[current].name} → ${GRAPH.vertices[neighbor.node].name} (w=${neighbor.weight}), new=${newDist} vs old=${dist[neighbor.node] === Infinity ? '∞' : dist[neighbor.node]}`
      });

      if (newDist < dist[neighbor.node]) {
        dist[neighbor.node] = newDist;
        prev[neighbor.node] = current;
        pq.push({ node: neighbor.node, cost: newDist });

        steps.push({
          type: 'update',
          node: neighbor.node,
          dist: newDist,
          message: `Update: dist[${GRAPH.vertices[neighbor.node].name}] = ${newDist} (via ${GRAPH.vertices[current].name})`
        });
      }
    }
  }

  return null;
}


// ─────────────────────────────────────────────
// 3.  THREE.JS SCENE SETUP
// ─────────────────────────────────────────────

const container = document.getElementById('scene-container');
const scene     = new THREE.Scene();
const camera    = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
const renderer  = new THREE.WebGLRenderer({ antialias: true, alpha: true });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
container.appendChild(renderer.domElement);

camera.position.set(12, 10, 16);
camera.lookAt(0, 0, 0);

scene.fog = new THREE.FogExp2(0x0a0a0f, 0.025);

// ─── Lights ───
const ambientLight = new THREE.AmbientLight(0x223344, 0.4);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0x00f0ff, 0.3);
mainLight.position.set(10, 20, 10);
scene.add(mainLight);

const pointLight1 = new THREE.PointLight(0x00f0ff, 0.6, 40);
pointLight1.position.set(5, 8, 5);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0xff00e5, 0.3, 40);
pointLight2.position.set(-5, 6, -5);
scene.add(pointLight2);

// ─── Ground Grid ───
function createGrid() {
  const gridGroup = new THREE.Group();
  const gridSize = 30;
  const divisions = 30;
  const step = gridSize / divisions;

  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.04,
  });

  for (let i = -gridSize / 2; i <= gridSize / 2; i += step) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(i, -0.5, -gridSize / 2),
      new THREE.Vector3(i, -0.5, gridSize / 2),
    ]);
    gridGroup.add(new THREE.Line(geometry, lineMaterial));
  }

  for (let i = -gridSize / 2; i <= gridSize / 2; i += step) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-gridSize / 2, -0.5, i),
      new THREE.Vector3(gridSize / 2, -0.5, i),
    ]);
    gridGroup.add(new THREE.Line(geometry, lineMaterial));
  }

  return gridGroup;
}
scene.add(createGrid());

// ─── Ground Plane ───
const groundGeo = new THREE.PlaneGeometry(60, 60);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x060610,
  metalness: 0.8,
  roughness: 0.4,
  transparent: true,
  opacity: 0.7,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.51;
scene.add(ground);


// ─────────────────────────────────────────────
// 4.  BILLBOARD TEXT SPRITE HELPER
//     Creates a text texture that always faces the camera
// ─────────────────────────────────────────────

/**
 * Creates a billboard sprite with text that always faces the camera.
 * @param {string} text       - The label text.
 * @param {object} options    - { fontSize, fontColor, bgColor, fontFamily, padding, borderColor }
 * @returns {THREE.Sprite}
 */
function createTextSprite(text, options = {}) {
  const {
    fontSize   = 42,
    fontColor  = '#00f0ff',
    bgColor    = 'rgba(10, 10, 15, 0.75)',
    fontFamily = 'Inter, Arial, sans-serif',
    padding    = 16,
    borderColor = 'rgba(0, 240, 255, 0.25)',
    fontWeight = '600',
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  // Measure text to size canvas
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const metrics = ctx.measureText(text);
  const textWidth = metrics.width;
  const textHeight = fontSize;

  canvas.width  = textWidth + padding * 2;
  canvas.height = textHeight + padding * 2;

  // Background pill shape
  ctx.fillStyle = bgColor;
  const radius = (textHeight + padding * 2) / 2;
  roundRect(ctx, 0, 0, canvas.width, canvas.height, radius);
  ctx.fill();

  // Border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, canvas.width - 2, canvas.height - 2, radius - 1);
  ctx.stroke();

  // Text
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = fontColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  // Create sprite
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);

  // Scale sprite to world units (keep readable)
  const aspect = canvas.width / canvas.height;
  const spriteHeight = 0.6;
  sprite.scale.set(spriteHeight * aspect, spriteHeight, 1);

  return sprite;
}

/**
 * Draws a rounded rectangle path.
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Creates a small weight label sprite for edges.
 */
function createWeightSprite(weight) {
  return createTextSprite(String(weight), {
    fontSize: 32,
    fontColor: '#fbbf24',
    bgColor: 'rgba(10, 10, 15, 0.7)',
    borderColor: 'rgba(251, 191, 36, 0.2)',
    padding: 10,
    fontWeight: '700',
  });
}

/**
 * Creates a distance badge sprite (shown during algorithm exploration).
 */
function createDistSprite(dist) {
  const text = dist === Infinity ? '∞' : String(dist);
  return createTextSprite(text, {
    fontSize: 30,
    fontColor: '#8b5cf6',
    bgColor: 'rgba(10, 10, 15, 0.8)',
    borderColor: 'rgba(139, 92, 246, 0.3)',
    padding: 8,
    fontWeight: '700',
  });
}


// ─────────────────────────────────────────────
// 5.  BUILD GRAPH MESHES
//     Glowing spheres, luminous lines, text labels
// ─────────────────────────────────────────────

const SCALE = 1.6;
const nodeMeshes   = [];
const edgeLines    = [];
const glowMeshes   = [];
const labelSprites = [];  // Node name labels
const weightSprites = []; // Edge weight labels
const distSprites  = [];  // Distance badges (shown during algo)

// ─── Create vertex spheres + labels ───
GRAPH.vertices.forEach(vertex => {
  // Inner solid sphere
  const geo = new THREE.SphereGeometry(0.22, 32, 32);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 0.5,
    metalness: 0.5,
    roughness: 0.2,
  });
  const sphere = new THREE.Mesh(geo, mat);
  sphere.position.set(vertex.x * SCALE, vertex.y * SCALE + 0.5, vertex.z * SCALE);
  sphere.userData = { vertexId: vertex.id, name: vertex.name };
  scene.add(sphere);
  nodeMeshes.push(sphere);

  // Outer glow shell
  const glowGeo = new THREE.SphereGeometry(0.45, 32, 32);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.06,
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.position.copy(sphere.position);
  scene.add(glow);
  glowMeshes.push(glow);

  // Vertical pillar line
  const pillarGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(sphere.position.x, -0.5, sphere.position.z),
    new THREE.Vector3(sphere.position.x, sphere.position.y, sphere.position.z),
  ]);
  const pillarMat = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.08,
  });
  scene.add(new THREE.Line(pillarGeo, pillarMat));

  // ─── NODE NAME LABEL (billboard sprite) ───
  const label = createTextSprite(vertex.name);
  label.position.set(
    sphere.position.x,
    sphere.position.y + 0.9,  // Float above the sphere
    sphere.position.z
  );
  scene.add(label);
  labelSprites.push(label);

  // ─── DISTANCE BADGE (hidden initially, shown during algo) ───
  const distBadge = createDistSprite(Infinity);
  distBadge.position.set(
    sphere.position.x,
    sphere.position.y - 0.7,  // Below the sphere
    sphere.position.z
  );
  distBadge.visible = false;
  scene.add(distBadge);
  distSprites.push(distBadge);
});


// ─── Create edge lines + weight labels ───
// Track unique edges to avoid duplicate weight labels
const addedEdges = new Set();

GRAPH.edges.forEach(([srcId, dstId, weight]) => {
  const src = GRAPH.vertices[srcId];
  const dst = GRAPH.vertices[dstId];

  const srcPos = new THREE.Vector3(src.x * SCALE, src.y * SCALE + 0.5, src.z * SCALE);
  const dstPos = new THREE.Vector3(dst.x * SCALE, dst.y * SCALE + 0.5, dst.z * SCALE);

  const geometry = new THREE.BufferGeometry().setFromPoints([srcPos, dstPos]);
  const material = new THREE.LineBasicMaterial({
    color: 0x1a3a4a,
    transparent: true,
    opacity: 0.25,
  });

  const line = new THREE.Line(geometry, material);
  line.userData = { srcId, dstId, weight };
  scene.add(line);
  edgeLines.push(line);

  // ─── EDGE WEIGHT LABEL (at midpoint) ───
  const edgeKey = [Math.min(srcId, dstId), Math.max(srcId, dstId)].join('-');
  if (!addedEdges.has(edgeKey)) {
    addedEdges.add(edgeKey);
    const midpoint = new THREE.Vector3().addVectors(srcPos, dstPos).multiplyScalar(0.5);
    midpoint.y += 0.35;  // Slightly above the edge line

    const weightLabel = createWeightSprite(weight);
    weightLabel.position.copy(midpoint);
    scene.add(weightLabel);
    weightSprites.push(weightLabel);
  }
});


// ─────────────────────────────────────────────
// 6.  FLOATING PARTICLES
// ─────────────────────────────────────────────

const PARTICLE_COUNT = 300;
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
const particleVelocities = [];

for (let i = 0; i < PARTICLE_COUNT; i++) {
  particlePositions[i * 3]     = (Math.random() - 0.5) * 40;
  particlePositions[i * 3 + 1] = Math.random() * 15;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 40;
  particleVelocities.push({
    x: (Math.random() - 0.5) * 0.003,
    y: (Math.random() - 0.5) * 0.005,
    z: (Math.random() - 0.5) * 0.003,
  });
}

particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

const particleMat = new THREE.PointsMaterial({
  color: 0x00f0ff,
  size: 0.04,
  transparent: true,
  opacity: 0.35,
  sizeAttenuation: true,
});

const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

function updateParticles() {
  const pos = particleGeo.attributes.position.array;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pos[i * 3]     += particleVelocities[i].x;
    pos[i * 3 + 1] += particleVelocities[i].y;
    pos[i * 3 + 2] += particleVelocities[i].z;

    if (Math.abs(pos[i * 3])     > 20) particleVelocities[i].x *= -1;
    if (pos[i * 3 + 1] > 15 || pos[i * 3 + 1] < 0) particleVelocities[i].y *= -1;
    if (Math.abs(pos[i * 3 + 2]) > 20) particleVelocities[i].z *= -1;
  }
  particleGeo.attributes.position.needsUpdate = true;
}


// ─────────────────────────────────────────────
// 7.  CAMERA ORBIT CONTROLS
// ─────────────────────────────────────────────

const isMobileDevice = window.innerWidth < 768;
let camAngle  = 0.6;
let camRadius = isMobileDevice ? 34 : 22;
let camHeight = isMobileDevice ? 18 : 12;
let targetAngle  = camAngle;
let targetRadius = camRadius;
let targetHeight = camHeight;
let isDragging   = false;
let lastMouseX   = 0;
let lastMouseY   = 0;
let autoRotate   = true;

renderer.domElement.addEventListener('mousedown', (e) => {
  isDragging = true;
  autoRotate = false;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  targetAngle  -= dx * 0.005;
  targetHeight += dy * 0.05;
  targetHeight  = Math.max(3, Math.min(25, targetHeight));
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mouseup', () => { isDragging = false; });

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  targetRadius += e.deltaY * 0.01;
  const maxRad = window.innerWidth < 768 ? 60 : 40;
  targetRadius = Math.max(10, Math.min(maxRad, targetRadius));
}, { passive: false });

// Touch support
renderer.domElement.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    isDragging = true;
    autoRotate = false;
    lastMouseX = e.touches[0].clientX;
    lastMouseY = e.touches[0].clientY;
  }
});

renderer.domElement.addEventListener('touchmove', (e) => {
  if (!isDragging || e.touches.length !== 1) return;
  e.preventDefault();
  const dx = e.touches[0].clientX - lastMouseX;
  const dy = e.touches[0].clientY - lastMouseY;
  targetAngle  -= dx * 0.005;
  targetHeight += dy * 0.05;
  const maxHeight = window.innerWidth < 768 ? 35 : 25;
  targetHeight  = Math.max(3, Math.min(maxHeight, targetHeight));
  lastMouseX = e.touches[0].clientX;
  lastMouseY = e.touches[0].clientY;
}, { passive: false });

renderer.domElement.addEventListener('touchend', () => { isDragging = false; });


// ─────────────────────────────────────────────
// 8.  RAYCASTER (node hover tooltips)
// ─────────────────────────────────────────────

const raycaster = new THREE.Raycaster();
const mouse     = new THREE.Vector2();
const tooltip   = document.getElementById('node-tooltip');
let hoveredNode = null;

window.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(nodeMeshes);

  if (intersects.length > 0) {
    const mesh = intersects[0].object;
    if (hoveredNode !== mesh) {
      hoveredNode = mesh;
      tooltip.textContent = mesh.userData.name;
      tooltip.classList.add('visible');
    }
    tooltip.style.left = (e.clientX + 16) + 'px';
    tooltip.style.top  = (e.clientY - 10) + 'px';
  } else {
    hoveredNode = null;
    tooltip.classList.remove('visible');
  }
});


// ─────────────────────────────────────────────
// 9.  UI INITIALIZATION
// ─────────────────────────────────────────────

const startSelect  = document.getElementById('start-node');
const endSelect    = document.getElementById('end-node');
const findBtn      = document.getElementById('find-route-btn');
const resetBtn     = document.getElementById('reset-btn');
const statusBar    = document.getElementById('status-bar');
const pathInfo     = document.getElementById('path-info');
const statNodes    = document.getElementById('stat-nodes');
const statEdges    = document.getElementById('stat-edges');
const algoLog      = document.getElementById('algo-log');
const algoLogEntries = document.getElementById('algo-log-entries');

// Populate dropdowns
GRAPH.vertices.forEach(v => {
  const opt1 = new Option(`${v.name}`, v.id);
  const opt2 = new Option(`${v.name}`, v.id);
  startSelect.add(opt1);
  endSelect.add(opt2);
});

statNodes.textContent = GRAPH.vertices.length;
statEdges.textContent = GRAPH.edges.length;

function checkSelects() {
  findBtn.disabled = !(startSelect.value && endSelect.value && startSelect.value !== endSelect.value);
}
startSelect.addEventListener('change', checkSelects);
endSelect.addEventListener('change', checkSelects);


// ─────────────────────────────────────────────
// 10. STATUS BAR & LOG HELPERS
// ─────────────────────────────────────────────

function showStatus(text, duration = 3000) {
  statusBar.textContent = text;
  statusBar.classList.add('visible');
  clearTimeout(statusBar._timer);
  statusBar._timer = setTimeout(() => {
    statusBar.classList.remove('visible');
  }, duration);
}

/**
 * Adds a log entry to the algorithm trace panel.
 */
function addLogEntry(type, message) {
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;

  const stepLabel = type === 'visit' ? 'VISIT' :
                    type === 'relax' ? 'CHECK' :
                    type === 'update' ? 'UPDATE' :
                    type === 'found' ? 'DONE' :
                    type === 'start' ? 'INIT' : 'INFO';

  entry.innerHTML = `<span class="log-step">${stepLabel}</span>${message}`;
  algoLogEntries.appendChild(entry);

  // Trigger animation
  requestAnimationFrame(() => {
    entry.classList.add('show');
  });

  // Auto-scroll to bottom
  algoLogEntries.scrollTop = algoLogEntries.scrollHeight;
}

function clearLog() {
  algoLogEntries.innerHTML = '';
}


// ─────────────────────────────────────────────
// 11. DISTANCE BADGE HELPERS
// ─────────────────────────────────────────────

/**
 * Updates the distance badge sprite for a node.
 */
function updateDistBadge(nodeId, dist) {
  const oldSprite = distSprites[nodeId];
  const pos = oldSprite.position.clone();
  scene.remove(oldSprite);

  const newSprite = createDistSprite(dist);
  newSprite.position.copy(pos);
  newSprite.visible = true;
  scene.add(newSprite);
  distSprites[nodeId] = newSprite;

  // Pop-in animation
  newSprite.scale.set(0, 0, 0);
  gsap.to(newSprite.scale, {
    x: newSprite.scale.x || 0.4,
    y: newSprite.scale.y || 0.4,
    z: 1,
    duration: 0.4,
    ease: "elastic.out(1, 0.6)",
  });
  // Set proper scale after getting original
  const tempSprite = createDistSprite(dist);
  gsap.to(newSprite.scale, {
    x: tempSprite.scale.x,
    y: tempSprite.scale.y,
    z: 1,
    duration: 0.4,
    ease: "elastic.out(1, 0.6)",
  });
}

function hideAllDistBadges() {
  distSprites.forEach(sprite => { sprite.visible = false; });
}

function showAllDistBadges() {
  distSprites.forEach(sprite => { sprite.visible = true; });
}


// ─────────────────────────────────────────────
// 12. PATH VISUALIZATION & STEP-BY-STEP ANIMATION
// ─────────────────────────────────────────────

let activePathMeshes = [];
let pulseBeam = null;
let explorationBeam = null;  // Beam that moves during exploration

/**
 * Resets all visual state to defaults.
 */
function resetVisualization() {
  activePathMeshes.forEach(obj => {
    scene.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });
  activePathMeshes = [];

  if (pulseBeam) {
    scene.remove(pulseBeam);
    if (pulseBeam.geometry) pulseBeam.geometry.dispose();
    if (pulseBeam.material) pulseBeam.material.dispose();
    pulseBeam = null;
  }

  if (explorationBeam) {
    scene.remove(explorationBeam);
    if (explorationBeam.geometry) explorationBeam.geometry.dispose();
    if (explorationBeam.material) explorationBeam.material.dispose();
    explorationBeam = null;
  }

  // Reset node colors
  nodeMeshes.forEach((mesh, i) => {
    gsap.to(mesh.material, { emissiveIntensity: 0.5, duration: 0.5 });
    gsap.to(mesh.material.color, { r: 0, g: 0.94, b: 1, duration: 0.5 });
    gsap.to(mesh.material.emissive, { r: 0, g: 0.94, b: 1, duration: 0.5 });
    gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" });
    gsap.to(glowMeshes[i].material, { opacity: 0.06, duration: 0.5 });
    gsap.to(glowMeshes[i].scale, { x: 1, y: 1, z: 1, duration: 0.5 });
  });

  // Reset edge colors
  edgeLines.forEach(line => {
    gsap.to(line.material, { opacity: 0.25, duration: 0.5 });
    gsap.to(line.material.color, { r: 0.1, g: 0.23, b: 0.29, duration: 0.5 });
  });

  // Hide extras
  pathInfo.classList.remove('visible');
  algoLog.classList.remove('visible');
  resetBtn.style.display = 'none';
  hideAllDistBadges();
  clearLog();
}


/**
 * Creates the exploration beam (amber sphere that travels during algorithm steps).
 */
function createExplorationBeam(startNodeId) {
  if (explorationBeam) {
    scene.remove(explorationBeam);
    explorationBeam.geometry.dispose();
    explorationBeam.material.dispose();
  }

  const geo = new THREE.SphereGeometry(0.18, 16, 16);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
  });
  explorationBeam = new THREE.Mesh(geo, mat);

  const light = new THREE.PointLight(0xfbbf24, 1.5, 5);
  explorationBeam.add(light);

  const vtx = GRAPH.vertices[startNodeId];
  explorationBeam.position.set(vtx.x * SCALE, vtx.y * SCALE + 0.5, vtx.z * SCALE);
  scene.add(explorationBeam);

  // Pulse animation
  gsap.to(explorationBeam.scale, {
    x: 1.5, y: 1.5, z: 1.5,
    duration: 0.5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

/**
 * Moves the exploration beam to a node position.
 */
function moveExplorationBeam(nodeId, duration = 0.4) {
  if (!explorationBeam) return;
  const vtx = GRAPH.vertices[nodeId];
  return gsap.to(explorationBeam.position, {
    x: vtx.x * SCALE,
    y: vtx.y * SCALE + 0.5,
    z: vtx.z * SCALE,
    duration: duration,
    ease: "power2.inOut",
  });
}


/**
 * MAIN: Animates Dijkstra step-by-step, then highlights the final path.
 */
function animateWithSteps(result) {
  resetVisualization();

  const { path, cost, steps } = result;
  const timeline = gsap.timeline();

  // Show algorithm log panel
  timeline.add(() => {
    algoLog.classList.add('visible');
    showStatus('Dijkstra exploration in progress...', 15000);

    // Show distance badges on all nodes as ∞
    GRAPH.vertices.forEach(v => {
      updateDistBadge(v.id, Infinity);
    });
  });

  // Create exploration beam at start
  timeline.add(() => {
    createExplorationBeam(steps[0].node);
  }, "+=0.3");

  // ─── PHASE 1: Animate each algorithm step ───
  steps.forEach((step, i) => {
    timeline.add(() => {
      addLogEntry(step.type, step.message);

      if (step.type === 'start') {
        // Highlight start node
        const mesh = nodeMeshes[step.node];
        const glow = glowMeshes[step.node];
        gsap.to(mesh.material.color, { r: 1, g: 0, b: 0.9, duration: 0.3 });
        gsap.to(mesh.material.emissive, { r: 1, g: 0, b: 0.9, duration: 0.3 });
        gsap.to(mesh.material, { emissiveIntensity: 1.2, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1.4, y: 1.4, z: 1.4, duration: 0.4, ease: "elastic.out(1, 0.5)" });
        gsap.to(glow.material, { opacity: 0.15, duration: 0.3 });
        updateDistBadge(step.node, 0);
      }

      if (step.type === 'visit') {
        // Amber highlight for currently visiting node
        const mesh = nodeMeshes[step.node];
        const glow = glowMeshes[step.node];
        moveExplorationBeam(step.node);
        gsap.to(mesh.material.color, { r: 0.98, g: 0.75, b: 0.14, duration: 0.3 });
        gsap.to(mesh.material.emissive, { r: 0.98, g: 0.75, b: 0.14, duration: 0.3 });
        gsap.to(mesh.material, { emissiveIntensity: 1.2, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.4, ease: "elastic.out(1, 0.5)" });
        gsap.to(glow.material, { opacity: 0.18, duration: 0.3 });
        // Change glow color to amber
        gsap.to(glow.material.color, { r: 0.98, g: 0.75, b: 0.14, duration: 0.3 });
      }

      if (step.type === 'relax') {
        // Briefly flash the edge being checked
        const edgeLine = edgeLines.find(line =>
          (line.userData.srcId === step.from && line.userData.dstId === step.to) ||
          (line.userData.srcId === step.to && line.userData.dstId === step.from)
        );
        if (edgeLine) {
          gsap.to(edgeLine.material, { opacity: 0.6, duration: 0.15 });
          gsap.to(edgeLine.material.color, { r: 0.55, g: 0.36, b: 0.96, duration: 0.15 });
          // Fade back after a moment
          gsap.to(edgeLine.material, { opacity: 0.3, duration: 0.3, delay: 0.3 });
          gsap.to(edgeLine.material.color, { r: 0.1, g: 0.23, b: 0.29, duration: 0.3, delay: 0.3 });
        }

        // Subtle pulse on the neighbor being checked
        const neighborMesh = nodeMeshes[step.to];
        gsap.to(neighborMesh.scale, {
          x: 1.3, y: 1.3, z: 1.3,
          duration: 0.15,
          yoyo: true,
          repeat: 1,
          ease: "power2.out",
        });
      }

      if (step.type === 'update') {
        // Update distance badge
        updateDistBadge(step.node, step.dist);

        // Brief violet flash on updated node
        const mesh = nodeMeshes[step.node];
        const glow = glowMeshes[step.node];
        gsap.to(mesh.material.color, { r: 0.55, g: 0.36, b: 0.96, duration: 0.2 });
        gsap.to(mesh.material.emissive, { r: 0.55, g: 0.36, b: 0.96, duration: 0.2 });
        gsap.to(mesh.material, { emissiveIntensity: 1, duration: 0.2 });
        // Fade to a softer state
        gsap.to(mesh.material.color, { r: 0.3, g: 0.5, b: 0.6, duration: 0.3, delay: 0.3 });
        gsap.to(mesh.material.emissive, { r: 0.2, g: 0.4, b: 0.5, duration: 0.3, delay: 0.3 });
        gsap.to(mesh.material, { emissiveIntensity: 0.6, duration: 0.3, delay: 0.3 });
      }

      if (step.type === 'found') {
        // Remove exploration beam
        if (explorationBeam) {
          gsap.to(explorationBeam.material, { opacity: 0, duration: 0.3 });
          gsap.to(explorationBeam.scale, { x: 0, y: 0, z: 0, duration: 0.3 });
        }
      }
    }, "+=0.35");  // 350ms between each step
  });

  // ─── PHASE 2: Brief pause, then show final path ───
  timeline.add(() => {
    addLogEntry('found', '─── Highlighting final shortest path ───');
    showStatus('Illuminating shortest path...', 4000);
    hideAllDistBadges();
  }, "+=0.8");

  // Dim non-path elements
  timeline.add(() => {
    nodeMeshes.forEach((mesh, i) => {
      if (!path.includes(i)) {
        gsap.to(mesh.material, { emissiveIntensity: 0.1, duration: 0.6 });
        gsap.to(mesh.material.color, { r: 0.15, g: 0.15, b: 0.2, duration: 0.6 });
        gsap.to(mesh.material.emissive, { r: 0.05, g: 0.1, b: 0.15, duration: 0.6 });
        gsap.to(glowMeshes[i].material, { opacity: 0.02, duration: 0.6 });
        gsap.to(mesh.scale, { x: 0.8, y: 0.8, z: 0.8, duration: 0.5 });
      }
    });

    edgeLines.forEach(line => {
      gsap.to(line.material, { opacity: 0.06, duration: 0.6 });
      gsap.to(line.material.color, { r: 0.08, g: 0.08, b: 0.12, duration: 0.6 });
    });

    // Dim weight labels
    weightSprites.forEach(sprite => {
      gsap.to(sprite.material, { opacity: 0.15, duration: 0.5 });
    });
  }, "+=0.3");

  // ─── PHASE 3: Sequentially illuminate path nodes ───
  path.forEach((nodeId, index) => {
    timeline.add(() => {
      const mesh = nodeMeshes[nodeId];
      const glow = glowMeshes[nodeId];

      let color;
      if (index === 0)                color = { r: 0.22, g: 1, b: 0.08 };      // Green
      else if (index === path.length - 1) color = { r: 1, g: 0, b: 0.9 };      // Magenta
      else                            color = { r: 0, g: 0.94, b: 1 };          // Cyan

      gsap.to(mesh.material.color, { ...color, duration: 0.4 });
      gsap.to(mesh.material.emissive, { ...color, duration: 0.4 });
      gsap.to(mesh.material, { emissiveIntensity: 1.5, duration: 0.4 });
      gsap.to(mesh.scale, { x: 1.6, y: 1.6, z: 1.6, duration: 0.5, ease: "elastic.out(1, 0.4)" });
      gsap.to(glow.material, { opacity: 0.2, duration: 0.4 });
      gsap.to(glow.material.color, { ...color, duration: 0.4 });
      gsap.to(glow.scale, { x: 2, y: 2, z: 2, duration: 0.6, ease: "power2.out" });

      // Make label brighter for path nodes
      gsap.to(labelSprites[nodeId].material, { opacity: 1, duration: 0.3 });
    }, index === 0 ? "+=0.6" : "+=0.3");
  });

  // ─── PHASE 4: Light up path edges with glowing tubes ───
  for (let i = 0; i < path.length - 1; i++) {
    const srcId = path[i];
    const dstId = path[i + 1];

    timeline.add(() => {
      const edgeLine = edgeLines.find(line =>
        (line.userData.srcId === srcId && line.userData.dstId === dstId) ||
        (line.userData.srcId === dstId && line.userData.dstId === srcId)
      );

      if (edgeLine) {
        gsap.to(edgeLine.material, { opacity: 0.9, duration: 0.3 });
        gsap.to(edgeLine.material.color, { r: 0, g: 0.94, b: 1, duration: 0.3 });
      }

      const src = GRAPH.vertices[srcId];
      const dst = GRAPH.vertices[dstId];
      const start = new THREE.Vector3(src.x * SCALE, src.y * SCALE + 0.5, src.z * SCALE);
      const end   = new THREE.Vector3(dst.x * SCALE, dst.y * SCALE + 0.5, dst.z * SCALE);

      const direction = new THREE.Vector3().subVectors(end, start);
      const length    = direction.length();
      const midpoint  = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

      const tubeGeo = new THREE.CylinderGeometry(0.04, 0.04, length, 8);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.6,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.copy(midpoint);
      tube.lookAt(end);
      tube.rotateX(Math.PI / 2);
      scene.add(tube);
      activePathMeshes.push(tube);

      const glowTubeGeo = new THREE.CylinderGeometry(0.12, 0.12, length, 8);
      const glowTubeMat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.08,
      });
      const glowTube = new THREE.Mesh(glowTubeGeo, glowTubeMat);
      glowTube.position.copy(midpoint);
      glowTube.lookAt(end);
      glowTube.rotateX(Math.PI / 2);
      scene.add(glowTube);
      activePathMeshes.push(glowTube);
    }, "+=0.15");
  }

  // ─── PHASE 5: Traveling pulse beam ───
  timeline.add(() => {
    createTravelingPulse(path);
  }, "+=0.3");

  // ─── PHASE 6: Show path info card ───
  timeline.add(() => {
    const pathNames = path.map(id => GRAPH.vertices[id].name);
    document.getElementById('path-sequence').textContent = pathNames.join(' → ');
    document.getElementById('path-cost').textContent = cost;
    document.getElementById('path-hops').textContent = path.length - 1;
    pathInfo.classList.add('visible');
    resetBtn.style.display = 'block';
    showStatus('Route calculated successfully', 4000);
  }, "+=0.5");
}


/**
 * Creates a bright sphere that travels along the path in a loop.
 */
function createTravelingPulse(path) {
  if (pulseBeam) {
    scene.remove(pulseBeam);
    pulseBeam.geometry.dispose();
    pulseBeam.material.dispose();
  }

  const pulseGeo = new THREE.SphereGeometry(0.15, 16, 16);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
  });
  pulseBeam = new THREE.Mesh(pulseGeo, pulseMat);

  const pulseLight = new THREE.PointLight(0x00f0ff, 2, 6);
  pulseBeam.add(pulseLight);

  const startVtx = GRAPH.vertices[path[0]];
  pulseBeam.position.set(startVtx.x * SCALE, startVtx.y * SCALE + 0.5, startVtx.z * SCALE);
  scene.add(pulseBeam);

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });

  for (let i = 1; i < path.length; i++) {
    const vtx = GRAPH.vertices[path[i]];
    tl.to(pulseBeam.position, {
      x: vtx.x * SCALE,
      y: vtx.y * SCALE + 0.5,
      z: vtx.z * SCALE,
      duration: 0.6,
      ease: "power2.inOut",
    });
  }

  gsap.to(pulseMat, {
    opacity: 0.4,
    duration: 0.3,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });

  gsap.to(pulseBeam.scale, {
    x: 1.8, y: 1.8, z: 1.8,
    duration: 0.4,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}


// ─────────────────────────────────────────────
// 13. EVENT HANDLERS
// ─────────────────────────────────────────────

findBtn.addEventListener('click', async () => {
  const startId = parseInt(startSelect.value);
  const endId   = parseInt(endSelect.value);

  if (isNaN(startId) || isNaN(endId)) return;
  if (startId === endId) {
    showStatus('Start and destination must differ', 3000);
    return;
  }

  findBtn.disabled = true;
  showStatus('Sending to Python backend...', 3000);

  try {
    const result = await runDijkstra(startId, endId);
    if (result && result.path) {
      animateWithSteps(result);
      // Re-enable after animation completes
      setTimeout(() => { findBtn.disabled = false; checkSelects(); }, result.steps.length * 400 + 5000);
    } else {
      showStatus('No path found between selected nodes', 4000);
      findBtn.disabled = false;
      checkSelects();
    }
  } catch (err) {
    showStatus('Error: ' + err.message, 4000);
    findBtn.disabled = false;
    checkSelects();
  }
});

resetBtn.addEventListener('click', () => {
  resetVisualization();
  autoRotate = true;
  const isMobile = window.innerWidth < 768;
  targetRadius = isMobile ? 34 : 22;
  targetHeight = isMobile ? 18 : 12;
  targetAngle = 0.6;
  showStatus('View reset', 2000);
  checkSelects();
});


// ─────────────────────────────────────────────
// 14. RENDER LOOP
// ─────────────────────────────────────────────

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  // Smooth camera orbit
  if (autoRotate) {
    targetAngle += 0.001;
  }
  camAngle  += (targetAngle - camAngle) * 0.05;
  camRadius += (targetRadius - camRadius) * 0.05;
  camHeight += (targetHeight - camHeight) * 0.05;

  camera.position.x = Math.cos(camAngle) * camRadius;
  camera.position.z = Math.sin(camAngle) * camRadius;
  camera.position.y = camHeight;
  camera.lookAt(0, 1, 0);

  // Animate node glow breathing
  nodeMeshes.forEach((mesh, i) => {
    const breathe = Math.sin(elapsed * 1.5 + i * 0.8) * 0.15 + 1;
    glowMeshes[i].scale.setScalar(breathe * (glowMeshes[i].scale.x > 1.5 ? 2 : 1));
  });

  // Animate floating particles
  updateParticles();

  // Subtle light motion
  pointLight1.position.x = Math.sin(elapsed * 0.3) * 8;
  pointLight1.position.z = Math.cos(elapsed * 0.3) * 8;
  pointLight2.position.x = Math.sin(elapsed * 0.2 + 2) * -6;
  pointLight2.position.z = Math.cos(elapsed * 0.2 + 2) * -6;

  renderer.render(scene, camera);
}

animate();


// ─────────────────────────────────────────────
// 15. WINDOW RESIZE HANDLER
// ─────────────────────────────────────────────

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


// ─────────────────────────────────────────────
// 16. INTRO ANIMATION
// ─────────────────────────────────────────────

window.addEventListener('load', () => {
  const loadingScreen = document.getElementById('loading-screen');

  // Staggered node entrance
  nodeMeshes.forEach((mesh, i) => {
    mesh.scale.set(0, 0, 0);
    gsap.to(mesh.scale, {
      x: 1, y: 1, z: 1,
      duration: 0.8,
      delay: 0.5 + i * 0.1,
      ease: "elastic.out(1, 0.5)",
    });
  });

  glowMeshes.forEach((glow, i) => {
    glow.scale.set(0, 0, 0);
    gsap.to(glow.scale, {
      x: 1, y: 1, z: 1,
      duration: 1,
      delay: 0.5 + i * 0.1,
      ease: "power2.out",
    });
  });

  // Labels fade in
  labelSprites.forEach((label, i) => {
    label.material.opacity = 0;
    gsap.to(label.material, {
      opacity: 0.85,
      duration: 0.8,
      delay: 0.8 + i * 0.1,
    });
  });

  // Weight labels fade in
  weightSprites.forEach((label, i) => {
    label.material.opacity = 0;
    gsap.to(label.material, {
      opacity: 0.65,
      duration: 0.8,
      delay: 1.2 + i * 0.05,
    });
  });

  // Edges fade in
  edgeLines.forEach((line, i) => {
    line.material.opacity = 0;
    gsap.to(line.material, {
      opacity: 0.25,
      duration: 1,
      delay: 1 + i * 0.05,
    });
  });

  // Fade out loading screen
  setTimeout(() => {
    loadingScreen.classList.add('fade-out');
    setTimeout(() => loadingScreen.remove(), 800);
    showStatus('System online — select origin & destination', 4000);
  }, 800);
});
