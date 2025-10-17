// --- Constants ---
const GRID_SIZE = 25;
const SIZE = 5; // 5x5 grid
const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];

// --- Audio ---
const clickSound = new Audio('audio/pop.mp3');
const winMusic = new Audio('audio/win.mp3');
clickSound.volume = 0.5;
winMusic.volume = 0.6;

// --- Game State ---
let gameState = 'HOME'; // HOME, RANDOM_SETUP, RANDOM_PLAYING, ASSEMBLE_SETUP, ASSEMBLE_PLAYING
let gridNumbers = [];
let markedCells = Array(GRID_SIZE).fill(false);
let bingoStatus = { B: false, I: false, N: false, G: false, O: false };
let assembleNextNumber = 1;
let isGamePlaying = false;

// --- DOM Elements ---
const homeScreen = document.getElementById('home-screen');
const gameScreen = document.getElementById('game-screen');
const gridContainer = document.getElementById('grid-container');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const assembleMessage = document.getElementById('assemble-message');
const nextNumberDisplay = document.getElementById('next-number-display');
const gameMessage = document.getElementById('game-message');
const winModal = document.getElementById('win-modal');

// --- Utilities ---
function generateRandomGrid() {
    const numbers = Array.from({ length: GRID_SIZE }, (_, i) => i + 1);
    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }
    return numbers;
}

function resetGameState() {
    markedCells = Array(GRID_SIZE).fill(false);
    bingoStatus = { B: false, I: false, N: false, G: false, O: false };
    isGamePlaying = false;
    assembleNextNumber = 1;

    BINGO_LETTERS.forEach(letter => {
        const el = document.getElementById('letter-' + letter);
        el.classList.remove('active');
        el.style.color = '';
    });

    startBtn.style.display = 'block';
    startBtn.disabled = false;
    gameMessage.style.display = 'none';
    assembleMessage.style.display = 'none';
    gridContainer.classList.remove('assemble-mode');
}

// --- Navigation ---
function goToHome() {
    gameState = 'HOME';
    homeScreen.style.display = 'block';
    gameScreen.style.display = 'none';
    resetGameState();
    document.querySelectorAll('.grid-cell').forEach(cell => (cell.onclick = null));
}

function startGame(mode) {
    resetGameState();
    homeScreen.style.display = 'none';
    gameScreen.style.display = 'flex';

    if (mode === 'RANDOM') {
        gameState = 'RANDOM_SETUP';
        gridNumbers = generateRandomGrid();
        startBtn.textContent = 'Start Game';
        renderGrid(true);
    } else if (mode === 'ASSEMBLE') {
        gameState = 'ASSEMBLE_SETUP';
        gridNumbers = Array(GRID_SIZE).fill(null);
        gridContainer.classList.add('assemble-mode');
        startBtn.textContent = 'Fill Grid to Start';
        startBtn.disabled = true;
        assembleMessage.style.display = 'block';
        updateAssembleMessage();
        renderGrid(false);
    }
}

// --- Grid Rendering ---
function renderGrid(isPlayMode) {
    gridContainer.innerHTML = '';
    gridNumbers.forEach((num, index) => {
        const cell = document.createElement('div');
        cell.classList.add('grid-cell');
        cell.dataset.index = index;
        cell.textContent = num || '';
        cell.classList.toggle('empty', num === null);
        cell.classList.toggle('marked', markedCells[index]);

        if (gameState === 'ASSEMBLE_SETUP') {
            cell.onclick = () => handleAssembleClick(index);
            cell.classList.toggle('assemble-next', num === assembleNextNumber - 1 && num !== null);
        } else if (isPlayMode) {
            cell.onclick = () => handleGameClick(index);
        } else {
            cell.onclick = null;
            cell.style.cursor = 'default';
        }

        gridContainer.appendChild(cell);
    });
}

// --- Assemble Mode ---
function updateAssembleMessage() {
    nextNumberDisplay.textContent = assembleNextNumber <= 25
        ? `Next number: ${assembleNextNumber}.`
        : 'All numbers placed!';
}

function handleAssembleClick(index) {
    if (gameState !== 'ASSEMBLE_SETUP') return;

    const val = gridNumbers[index];
    if (val === null && assembleNextNumber <= 25) {
        gridNumbers[index] = assembleNextNumber++;
    } else if (val !== null) {
        gridNumbers[index] = null;
        assembleNextNumber = Math.min(assembleNextNumber, val);
    }

    const isFull = gridNumbers.every(n => n !== null);
    startBtn.disabled = !isFull;
    startBtn.textContent = isFull ? 'Start Marking' : 'Fill Grid to Start';
    renderGrid(false);
    updateAssembleMessage();
}

// --- Game Play ---
function startPlay() {
    if (!gameState.includes('SETUP')) return;
    gameState = gameState.replace('_SETUP', '_PLAYING');
    isGamePlaying = true;
    startBtn.style.display = 'none';
    assembleMessage.style.display = 'none';
    gameMessage.style.display = 'block';
    gameMessage.textContent = 'Click numbers to mark them!';
    gridContainer.classList.remove('assemble-mode');
    renderGrid(true);
}

function resetGame() {
    const mode = gameState.includes('RANDOM') ? 'RANDOM' : 'ASSEMBLE';
    if (isGamePlaying) gameMessage.textContent = 'Resetting...';
    setTimeout(() => startGame(mode), 300);
}

function handleGameClick(index) {
    if (!isGamePlaying) return;
    clickSound.currentTime = 0;
    clickSound.play();

    markedCells[index] = !markedCells[index];
    gridContainer.children[index].classList.toggle('marked', markedCells[index]);
    checkBingo();
}

// --- Bingo Logic ---
function checkBingo() {
    const lines = Array(12).fill(false);

    // Rows & Columns
    for (let i = 0; i < SIZE; i++) {
        lines[i] = Array.from({ length: SIZE }, (_, j) => i * SIZE + j).every(idx => markedCells[idx]);
        lines[i + SIZE] = Array.from({ length: SIZE }, (_, j) => j * SIZE + i).every(idx => markedCells[idx]);
    }

    // Diagonals
    lines[10] = Array.from({ length: SIZE }, (_, i) => i * SIZE + i).every(idx => markedCells[idx]);
    lines[11] = Array.from({ length: SIZE }, (_, i) => i * SIZE + (SIZE - 1 - i)).every(idx => markedCells[idx]);

    // Reset borders
    gridContainer.querySelectorAll('.grid-cell').forEach(c => c.style.border = '2px solid var(--sky-blue-light)');

    // Highlight completed lines
    for (let i = 0; i < SIZE; i++) {
        if (lines[i]) for (let j = 0; j < SIZE; j++) gridContainer.children[i * SIZE + j].style.border = '3px solid limegreen';
        if (lines[i + SIZE]) for (let j = 0; j < SIZE; j++) gridContainer.children[j * SIZE + i].style.border = '3px solid #00c853';
    }
    if (lines[10]) for (let i = 0; i < SIZE; i++) gridContainer.children[i * SIZE + i].style.border = '3px solid #f9a825';
    if (lines[11]) for (let i = 0; i < SIZE; i++) gridContainer.children[i * SIZE + (SIZE - 1 - i)].style.border = '3px solid #f9a825';

    // Update BINGO letters
    const completed = lines.filter(x => x).length;
    BINGO_LETTERS.forEach(l => {
        const el = document.getElementById('letter-' + l);
        el.classList.remove('active');
        el.style.color = '';
    });
    for (let i = 0; i < completed && i < BINGO_LETTERS.length; i++) {
        const el = document.getElementById('letter-' + BINGO_LETTERS[i]);
        el.classList.add('active');
        el.style.color = 'red';
    }

    if (completed >= 5) showWinScreen();
}

// --- Win Screen ---
function showWinScreen() {
    isGamePlaying = false;
    winMusic.currentTime = 0;
    winMusic.play();

    winModal.querySelectorAll('.confetti-piece').forEach(p => p.remove());

    for (let i = 0; i < 70; i++) {
        const piece = document.createElement('div');
        piece.classList.add('confetti-piece');
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.width = Math.random() * 5 + 5 + 'px';
        piece.style.height = Math.random() * 10 + 15 + 'px';
        piece.style.animationDelay = Math.random() * 2 + 's';
        winModal.appendChild(piece);
    }

    winModal.classList.add('open');
}

function closeModal() {
    winModal.classList.remove('open');
    winMusic.pause();
    winMusic.currentTime = 0;

    setTimeout(() => {
        winModal.querySelectorAll('.confetti-piece').forEach(p => p.remove());
        goToHome();
    }, 500);
}

// --- Initialize ---
window.onload = () => goToHome();
