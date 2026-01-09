let gridSize = 3;
let goalState = [];
let currentState = [];
let movesCount = 0;
let isSolving = false;
let startTime = null;
let timerInterval = null;
let gameActive = false;
let tileElements = {};
let currentAlgo = 'astar';
let currentLevel = 'medium';

const puzzleGrid = document.getElementById('puzzle-grid');
const puzzleContainer = document.getElementById('puzzle-container');
const moveDisplay = document.getElementById('move-count');
const timerDisplay = document.getElementById('timer');
const bestMovesDisplay = document.getElementById('best-moves');
const statusDisplay = document.getElementById('game-status');
const solutionInfo = document.getElementById('solution-info');
const stepsDisplay = document.getElementById('solution-steps');
const progressBar = document.getElementById('progress-bar');
const celebrationCanvas = document.getElementById('celebration-canvas');
const bgCanvas = document.getElementById('bg-canvas');
const celebrationOverlay = document.getElementById('celebration-overlay');

// Configuration
const TILE_GAP = 12;
const PADDING = 25;

const LEVELS = {
    easy: 15,
    medium: 40,
    hard: 100
};

// Initialize
function initGame() {
    updateGoalState();
    currentState = JSON.parse(JSON.stringify(goalState));
    movesCount = 0;
    gameActive = false;
    stopTimer();
    renderStats();
    createTiles();
    setupCanvases();
    startBgAnimation();
    updateBestScoreDisplay();
}

function updateGoalState() {
    goalState = [];
    let val = 1;
    for (let i = 0; i < gridSize; i++) {
        let row = [];
        for (let j = 0; j < gridSize; j++) {
            if (val === gridSize * gridSize) row.push(0);
            else row.push(val++);
        }
        goalState.push(row);
    }
}

function createTiles() {
    puzzleGrid.innerHTML = '';
    tileElements = {};

    // Update container class for sizing
    puzzleContainer.className = `puzzle-container grid-${gridSize}x${gridSize}`;

    const totalSize = puzzleContainer.clientWidth - (PADDING * 2);
    const tileSize = (totalSize - (TILE_GAP * (gridSize - 1))) / gridSize;

    for (let v = 1; v < gridSize * gridSize; v++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        tile.innerText = v;
        tile.style.width = `${tileSize}px`;
        tile.style.height = `${tileSize}px`;
        tile.addEventListener('click', () => handleTileClick(v));
        puzzleGrid.appendChild(tile);
        tileElements[v] = tile;
    }
    positionTiles();
    updateMoveableTiles();
}

function positionTiles() {
    if (!puzzleContainer.clientWidth) return;
    const totalSize = puzzleContainer.clientWidth - (PADDING * 2);
    const tileSize = (totalSize - (TILE_GAP * (gridSize - 1))) / gridSize;

    for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
            const val = currentState[r][c];
            if (val !== 0) {
                const tile = tileElements[val];
                if (tile) {
                    tile.style.top = `${r * (tileSize + TILE_GAP) + PADDING}px`;
                    tile.style.left = `${c * (tileSize + TILE_GAP) + PADDING}px`;
                }
            }
        }
    }
}

function handleTileClick(val) {
    if (isSolving) return;
    const pos = findVal(currentState, val);
    const zero = findZero(currentState);

    if (isAdjacent(pos.r, pos.c, zero.r, zero.c)) {
        if (!gameActive && movesCount === 0) {
            gameActive = true;
            startTimer();
        }

        swap(currentState, pos.r, pos.c, zero.r, zero.c);
        movesCount++;
        renderStats();
        positionTiles();
        updateMoveableTiles();
        checkWin();
    }
}

function updateMoveableTiles() {
    const zero = findZero(currentState);
    Object.values(tileElements).forEach(el => el.classList.remove('moveable'));

    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    directions.forEach(([dr, dc]) => {
        const nr = zero.r + dr;
        const nc = zero.c + dc;
        if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
            const val = currentState[nr][nc];
            if (val !== 0 && tileElements[val]) {
                tileElements[val].classList.add('moveable');
            }
        }
    });
}

function checkWin() {
    if (JSON.stringify(currentState) === JSON.stringify(goalState)) {
        if (movesCount > 0) {
            winGame();
        }
    }
}

function winGame() {
    stopTimer();
    gameActive = false;
    document.getElementById('final-moves').innerText = movesCount;
    document.getElementById('final-time').innerText = timerDisplay.innerText;
    celebrationOverlay.classList.add('active');
    updateBestScore();
    celebrate();
}

// Utility
function findVal(state, val) {
    for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
            if (state[i][j] === val) return { r: i, c: j };
        }
    }
}

function findZero(state) {
    return findVal(state, 0);
}

function isAdjacent(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

function swap(state, r1, c1, r2, c2) {
    const temp = state[r1][c1];
    state[r1][c1] = state[r2][c2];
    state[r2][c2] = temp;
}

// Stats & Timer
function renderStats() {
    moveDisplay.innerText = movesCount;
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    startTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const secs = (elapsed % 60).toString().padStart(2, '0');
        timerDisplay.innerText = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function updateBestScore() {
    const key = `puzzle-best-${gridSize}`;
    let best = localStorage.getItem(key);
    if (!best || movesCount < parseInt(best)) {
        localStorage.setItem(key, movesCount);
        updateBestScoreDisplay();
    }
}

function updateBestScoreDisplay() {
    const key = `puzzle-best-${gridSize}`;
    bestMovesDisplay.innerText = localStorage.getItem(key) || '--';
}

// Solver Logic
function getNeighbors(state) {
    const neighbors = [];
    const zero = findZero(state);
    const moves = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    for (const [dr, dc] of moves) {
        const nr = zero.r + dr;
        const nc = zero.c + dc;
        if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
            const newState = state.map(row => [...row]);
            swap(newState, zero.r, zero.c, nr, nc);
            neighbors.push(newState);
        }
    }
    return neighbors;
}

function stateToString(state) {
    return state.flat().join(',');
}

function heuristic(state) {
    let dist = 0;
    for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
            const val = state[i][j];
            if (val !== 0) {
                const targetRow = Math.floor((val - 1) / gridSize);
                const targetCol = (val - 1) % gridSize;
                dist += Math.abs(i - targetRow) + Math.abs(j - targetCol);
            }
        }
    }
    return dist;
}

// Optimized Search for larger grids
async function runSolver() {
    if (isSolving) return;
    if (gridSize > 3 && currentAlgo !== 'astar') {
        alert("For grids larger than 3x3, only A* is supported.");
        return;
    }

    isSolving = true;
    statusDisplay.innerText = 'AI Analysis...';
    stopTimer();

    const start = currentState.map(row => [...row]);
    let path = null;

    // Run in a small timeout to allow UI update
    await new Promise(r => setTimeout(r, 100));

    if (currentAlgo === 'astar') path = astarSolver(start);
    else if (currentAlgo === 'bfs') path = bfsSolver(start);
    else if (currentAlgo === 'dfs') path = dfsSolver(start);

    if (path) {
        animateSolution(path);
    } else {
        statusDisplay.innerText = 'Analysis failed.';
        isSolving = false;
    }
}

function astarSolver(start) {
    const goalStr = stateToString(goalState);
    const pq = [{ f: heuristic(start), g: 0, state: start, path: [] }];
    const visited = new Map();
    let iter = 0;

    while (pq.length > 0 && iter < 15000) {
        iter++;
        pq.sort((a, b) => a.f - b.f);
        const { g, state, path } = pq.shift();

        const sStr = stateToString(state);
        if (sStr === goalStr) return [...path, state];

        if (!visited.has(sStr) || visited.get(sStr) > g) {
            visited.set(sStr, g);
            for (const neighbor of getNeighbors(state)) {
                const newG = g + 1;
                pq.push({
                    f: newG + heuristic(neighbor) * 1.6, // Slight greedy weight for speed
                    g: newG,
                    state: neighbor,
                    path: [...path, state]
                });
            }
        }
    }
    return null;
}

function bfsSolver(start) {
    const goalStr = stateToString(goalState);
    const queue = [{ state: start, path: [] }];
    const visited = new Set([stateToString(start)]);
    let iter = 0;

    while (queue.length > 0 && iter < 10000) {
        iter++;
        const { state, path } = queue.shift();
        if (stateToString(state) === goalStr) return [...path, state];

        for (const neighbor of getNeighbors(state)) {
            const s = stateToString(neighbor);
            if (!visited.has(s)) {
                visited.add(s);
                queue.push({ state: neighbor, path: [...path, state] });
            }
        }
    }
    return null;
}

function dfsSolver(start) {
    const goalStr = stateToString(goalState);
    const stack = [{ state: start, path: [] }];
    const visited = new Set();

    while (stack.length > 0) {
        const { state, path } = stack.pop();
        if (stateToString(state) === goalStr) return [...path, state];

        const s = stateToString(state);
        if (!visited.has(s)) {
            visited.add(s);
            if (path.length > 20) continue; // Depth limit
            for (const neighbor of getNeighbors(state)) {
                stack.push({ state: neighbor, path: [...path, state] });
            }
        }
    }
    return null;
}

async function animateSolution(path) {
    solutionInfo.classList.remove('hidden');
    stepsDisplay.innerText = path.length - 1;

    for (let i = 0; i < path.length; i++) {
        currentState = path[i];
        const progress = (i / (path.length - 1)) * 100;
        progressBar.style.width = `${progress}%`;
        positionTiles();
        await new Promise(r => setTimeout(r, gridSize > 3 ? 100 : 250));
    }

    isSolving = false;
    statusDisplay.innerText = 'Neural Optimal reached';
    winGame();
}

// Canvases & Animations
function setupCanvases() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    celebrationCanvas.width = puzzleContainer.clientWidth;
    celebrationCanvas.height = puzzleContainer.clientHeight;
}

let bgParticles = [];
function startBgAnimation() {
    bgParticles = [];
    for (let i = 0; i < 25; i++) {
        bgParticles.push({
            x: Math.random() * bgCanvas.width,
            y: Math.random() * bgCanvas.height,
            size: Math.random() * 250 + 100,
            color: `hsla(${Math.random() * 360}, 60%, 50%, 0.08)`,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8
        });
    }
    animateBg();
}

function animateBg() {
    const ctx = bgCanvas.getContext('2d');
    ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -p.size) p.x = bgCanvas.width + p.size;
        if (p.x > bgCanvas.width + p.size) p.x = -p.size;
        if (p.y < -p.size) p.y = bgCanvas.height + p.size;
        if (p.y > bgCanvas.height + p.size) p.y = -p.size;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    requestAnimationFrame(animateBg);
}

let winParticles = [];
function celebrate() {
    const ctx = celebrationCanvas.getContext('2d');
    winParticles = [];
    for (let i = 0; i < 80; i++) {
        winParticles.push({
            x: celebrationCanvas.width / 2,
            y: celebrationCanvas.height / 2,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12,
            life: 1,
            color: getComputedStyle(document.body).getPropertyValue('--accent-primary')
        });
    }
    animateCelebration();
}

function animateCelebration() {
    const ctx = celebrationCanvas.getContext('2d');
    ctx.clearRect(0, 0, celebrationCanvas.width, celebrationCanvas.height);
    winParticles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.life -= 0.025;
        if (p.life <= 0) {
            winParticles.splice(i, 1);
            return;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
    if (winParticles.length > 0) requestAnimationFrame(animateCelebration);
}

// Event Listeners
document.getElementById('grid-size-selector').addEventListener('click', (e) => {
    if (e.target.dataset.size) {
        document.querySelectorAll('#grid-size-selector .option-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        gridSize = parseInt(e.target.dataset.size);
        initGame();
    }
});

document.getElementById('level-selector').addEventListener('click', (e) => {
    if (e.target.dataset.level) {
        document.querySelectorAll('#level-selector .option-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentLevel = e.target.dataset.level;
    }
});

document.getElementById('algo-selector').addEventListener('click', (e) => {
    if (e.target.dataset.algo) {
        document.querySelectorAll('#algo-selector .option-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentAlgo = e.target.dataset.algo;
    }
});

document.querySelector('.theme-dots').addEventListener('click', (e) => {
    if (e.target.dataset.theme) {
        document.querySelectorAll('.theme-dot').forEach(d => d.classList.remove('active'));
        e.target.classList.add('active');
        document.body.className = `theme-${e.target.dataset.theme}`;
    }
});

document.getElementById('shuffle-btn').addEventListener('click', async () => {
    if (isSolving) return;
    statusDisplay.innerText = 'Initializing Neural Shuffle...';
    let state = goalState.map(row => [...row]);
    let count = LEVELS[currentLevel];

    for (let i = 0; i < count; i++) {
        const neighbors = getNeighbors(state);
        state = neighbors[Math.floor(Math.random() * neighbors.length)];
        if (i % 5 === 0) {
            currentState = state;
            positionTiles();
            await new Promise(r => setTimeout(r, 40));
        }
    }
    currentState = state;
    movesCount = 0;
    timerDisplay.innerText = '00:00';
    stopTimer();
    gameActive = false;
    solutionInfo.classList.add('hidden');
    renderStats();
    positionTiles();
    updateMoveableTiles();
    statusDisplay.innerText = 'Neural Network Reset';
});

document.getElementById('solve-btn').addEventListener('click', runSolver);

document.getElementById('reset-btn').addEventListener('click', () => {
    if (!isSolving) initGame();
});

window.addEventListener('resize', setupCanvases);

// Keyboard Controls
window.addEventListener('keydown', (e) => {
    if (isSolving) return;
    const zero = findZero(currentState);
    let tr = zero.r, tc = zero.c;
    if (e.key === 'ArrowUp') tr++;
    else if (e.key === 'ArrowDown') tr--;
    else if (e.key === 'ArrowLeft') tc++;
    else if (e.key === 'ArrowRight') tc--;
    else return;

    if (tr >= 0 && tr < gridSize && tc >= 0 && tc < gridSize) {
        const val = currentState[tr][tc];
        if (val !== 0) handleTileClick(val);
    }
});

initGame();
