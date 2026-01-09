const GOAL_STATE = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 0]
];

let currentState = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 0]
];

let movesCount = 0;
let isSolving = false;
let startTime = null;
let timerInterval = null;
let gameActive = false;
let tileElements = {};

const puzzleGrid = document.getElementById('puzzle-grid');
const moveDisplay = document.getElementById('move-count');
const timerDisplay = document.getElementById('timer');
const bestMovesDisplay = document.getElementById('best-moves');
const statusDisplay = document.getElementById('game-status');
const solutionInfo = document.getElementById('solution-info');
const stepsDisplay = document.getElementById('solution-steps');
const progressBar = document.getElementById('progress-bar');
const canvas = document.getElementById('celebration-canvas');
const ctx = canvas.getContext('2d');

// Load Best Score
let bestMoves = localStorage.getItem('puzzle-best-moves') || '--';
bestMovesDisplay.innerText = bestMoves;

// Initialize tiles once
function initPuzzle() {
    puzzleGrid.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        tile.innerText = i;
        tile.setAttribute('data-val', i);
        tile.style.transition = 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        puzzleGrid.appendChild(tile);
        tileElements[i] = tile;
        tile.addEventListener('click', () => {
            const pos = findVal(currentState, i);
            handleTileClick(pos.r, pos.c);
        });
    }
    renderPuzzle();
    setupCanvas();
}

function setupCanvas() {
    canvas.width = 600;
    canvas.height = 600;
}

function findVal(state, val) {
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (state[i][j] === val) return { r: i, c: j };
        }
    }
}

function renderPuzzle() {
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            const val = currentState[i][j];
            if (val !== 0) {
                const tile = tileElements[val];
                tile.style.top = `${i * 110 + 10}px`; // Adjusted for new tile size
                tile.style.left = `${j * 110 + 10}px`;
            }
        }
    }
    checkWin();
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

function handleTileClick(r, c) {
    if (isSolving) return;

    const zeroPos = findZero(currentState);
    if (isAdjacent(r, c, zeroPos.r, zeroPos.c)) {
        if (!gameActive) {
            gameActive = true;
            startTimer();
        }
        swap(currentState, r, c, zeroPos.r, zeroPos.c);
        movesCount++;
        moveDisplay.innerText = movesCount;
        renderPuzzle();
    }
}

function findZero(state) {
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (state[i][j] === 0) return { r: i, c: j };
        }
    }
}

function isAdjacent(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

function swap(state, r1, c1, r2, c2) {
    const temp = state[r1][c1];
    state[r1][c1] = state[r2][c2];
    state[r2][c2] = temp;
}

function checkWin() {
    const isWin = JSON.stringify(currentState) === JSON.stringify(GOAL_STATE);
    if (isWin && movesCount > 0) {
        statusDisplay.innerText = 'Puzzle Master!';
        statusDisplay.style.color = '#00d2ff';
        document.querySelector('.puzzle-container').classList.add('won');
        if (gameActive) {
            stopTimer();
            gameActive = false;
            celebrate();
            updateBestScore();
        }
    }
}

function updateBestScore() {
    if (bestMoves === '--' || movesCount < parseInt(bestMoves)) {
        bestMoves = movesCount;
        bestMovesDisplay.innerText = bestMoves;
        bestMovesDisplay.classList.add('highlight');
        localStorage.setItem('puzzle-best-moves', bestMoves);
    }
}

// SOLVER LOGIC
function getNeighbors(state) {
    const neighbors = [];
    const { r, c } = findZero(state);
    const moves = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    for (const [dr, dc] of moves) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {
            const newState = state.map(row => [...row]);
            const temp = newState[r][c];
            newState[r][c] = newState[nr][nc];
            newState[nr][nc] = temp;
            neighbors.push(newState);
        }
    }
    return neighbors;
}

function stateToString(state) {
    return state.flat().join(',');
}

function bfs_solver(start) {
    const queue = [{ state: start, path: [] }];
    const visited = new Set();
    visited.add(stateToString(start));

    while (queue.length > 0) {
        const { state, path } = queue.shift();
        if (stateToString(state) === stateToString(GOAL_STATE)) {
            return [...path, state];
        }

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

function dfs_solver(start) {
    const stack = [{ state: start, path: [] }];
    const visited = new Set();

    while (stack.length > 0) {
        const { state, path } = stack.pop();
        if (stateToString(state) === stateToString(GOAL_STATE)) {
            return [...path, state];
        }

        const s = stateToString(state);
        if (!visited.has(s)) {
            visited.add(s);
            if (path.length > 30) continue;

            for (const neighbor of getNeighbors(state)) {
                stack.push({ state: neighbor, path: [...path, state] });
            }
        }
    }
    return null;
}

function heuristic(state) {
    let dist = 0;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            const val = state[i][j];
            if (val !== 0) {
                const targetRow = Math.floor((val - 1) / 3);
                const targetCol = (val - 1) % 3;
                dist += Math.abs(i - targetRow) + Math.abs(j - targetCol);
            }
        }
    }
    return dist;
}

function astar_solver(start) {
    const pq = [{ f: heuristic(start), g: 0, state: start, path: [] }];
    const visited = new Map();

    while (pq.length > 0) {
        pq.sort((a, b) => a.f - b.f);
        const { g, state, path } = pq.shift();

        if (stateToString(state) === stateToString(GOAL_STATE)) {
            return [...path, state];
        }

        const s = stateToString(state);
        if (!visited.has(s) || visited.get(s) > g) {
            visited.set(s, g);
            for (const neighbor of getNeighbors(state)) {
                const newG = g + 1;
                pq.push({
                    f: newG + heuristic(neighbor),
                    g: newG,
                    state: neighbor,
                    path: [...path, state]
                });
            }
        }
    }
    return null;
}

// CELEBRATION
let particles = [];
function celebrate() {
    particles = [];
    for (let i = 0; i < 100; i++) {
        particles.push({
            x: canvas.width / 2,
            y: canvas.height / 2,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            size: Math.random() * 5 + 2,
            color: `hsl(${Math.random() * 360}, 70%, 60%)`,
            life: 1
        });
    }
    animateParticles();
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2; // Gravity
        p.life -= 0.01;

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (p.life <= 0) particles.splice(i, 1);
    });

    if (particles.length > 0) {
        requestAnimationFrame(animateParticles);
    }
}

// KEYBOARD CONTROLS
window.addEventListener('keydown', (e) => {
    if (isSolving) return;
    const { r, c } = findZero(currentState);
    let targetR = r, targetC = c;

    if (e.key === 'ArrowUp') targetR = r + 1;
    else if (e.key === 'ArrowDown') targetR = r - 1;
    else if (e.key === 'ArrowLeft') targetC = c + 1;
    else if (e.key === 'ArrowRight') targetC = c - 1;
    else return;

    if (targetR >= 0 && targetR < 3 && targetC >= 0 && targetC < 3) {
        handleTileClick(targetR, targetC);
    }
});

// Actions
document.getElementById('shuffle-btn').addEventListener('click', () => {
    if (isSolving) return;

    let state = GOAL_STATE.map(row => [...row]);
    for (let i = 0; i < 100; i++) {
        const neighbors = getNeighbors(state);
        state = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
    currentState = state;
    movesCount = 0;
    moveDisplay.innerText = '0';
    timerDisplay.innerText = '00:00';
    stopTimer();
    gameActive = false;
    solutionInfo.classList.add('hidden');
    document.querySelector('.puzzle-container').classList.remove('won');
    statusDisplay.innerText = 'Master the algorithms: BFS, DFS, and A*';
    statusDisplay.style.color = '';
    renderPuzzle();
});

document.getElementById('reset-btn').addEventListener('click', () => {
    if (isSolving) return;
    currentState = GOAL_STATE.map(row => [...row]);
    movesCount = 0;
    moveDisplay.innerText = '0';
    timerDisplay.innerText = '00:00';
    stopTimer();
    gameActive = false;
    solutionInfo.classList.add('hidden');
    document.querySelector('.puzzle-container').classList.remove('won');
    statusDisplay.innerText = 'Ready';
    renderPuzzle();
});

document.getElementById('solve-btn').addEventListener('click', async () => {
    if (isSolving) return;

    const algo = document.getElementById('algo-select').value;
    statusDisplay.innerText = 'AI is solving...';
    stopTimer();
    gameActive = false;
    isSolving = true;

    await new Promise(r => setTimeout(r, 100));

    let path = null;
    const start = currentState.map(row => [...row]);

    if (algo === 'astar') path = astar_solver(start);
    else if (algo === 'bfs') path = bfs_solver(start);
    else if (algo === 'dfs') path = dfs_solver(start);

    if (path) {
        animateSolution(path);
    } else {
        statusDisplay.innerText = 'No solution found!';
        isSolving = false;
    }
});

async function animateSolution(path) {
    solutionInfo.classList.remove('hidden');
    stepsDisplay.innerText = path.length - 1;

    for (let i = 0; i < path.length; i++) {
        currentState = path[i];
        const progress = (i / (path.length - 1)) * 100;
        progressBar.style.width = `${progress}%`;
        renderPuzzle();
        await new Promise(r => setTimeout(r, 300));
    }

    isSolving = false;
    statusDisplay.innerText = 'AI complete!';
}

initPuzzle();
