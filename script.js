const GRID_SIZE = 25;
const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];
const size = 5; // Grid dimension

let gameState = 'HOME'; // HOME, RANDOM_SETUP, RANDOM_PLAYING, ASSEMBLE_SETUP, ASSEMBLE_PLAYING
let gridNumbers = [];      
let markedCells = Array(GRID_SIZE).fill(false);
let bingoStatus = { B: false, I: false, N: false, G: false, O: false };
let assembleNextNumber = 1;
let isGamePlaying = false; 

// DOM Elements
const homeScreen = document.getElementById('home-screen');
const gameScreen = document.getElementById('game-screen');
const gridContainer = document.getElementById('grid-container');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const assembleMessage = document.getElementById('assemble-message');
const nextNumberDisplay = document.getElementById('next-number-display');
const gameMessage = document.getElementById('game-message');
const winModal = document.getElementById('win-modal');


// --- Utility Functions ---

/** Generates a shuffled array of numbers from 1 to 25. */
function generateRandomGrid() {
    const numbers = Array.from({ length: 25 }, (_, i) => i + 1);
    // Fisher-Yates (Knuth) Shuffle
    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }
    return numbers;
}

/** Resets all game-related state variables */
function resetGameState() {
    markedCells = Array(GRID_SIZE).fill(false);
    bingoStatus = { B: false, I: false, N: false, G: false, O: false };
    isGamePlaying = false;
    assembleNextNumber = 1;

    // UI Reset
    BINGO_LETTERS.forEach(letter => {
        document.getElementById('letter-' + letter).classList.remove('active');
    });
    startBtn.style.display = 'block';
    startBtn.disabled = false;
    gameMessage.style.display = 'none';
    assembleMessage.style.display = 'none';
    gridContainer.classList.remove('assemble-mode');
}

// --- View & Navigation Management ---

function goToHome() {
    gameState = 'HOME';
    homeScreen.style.display = 'block';
    gameScreen.style.display = 'none';
    resetGameState();
    // Clear all event listeners on the grid for safety
    document.querySelectorAll('.grid-cell').forEach(cell => cell.onclick = null);
}

function startGame(mode) {
    resetGameState();
    homeScreen.style.display = 'none';
    gameScreen.style.display = 'flex';

    if (mode === 'RANDOM') {
        gameState = 'RANDOM_SETUP';
        gridNumbers = generateRandomGrid();
        startBtn.textContent = 'Start Game';
        renderGrid(true); // Enable game click listener now
    } else if (mode === 'ASSEMBLE') {
        gameState = 'ASSEMBLE_SETUP';
        gridNumbers = Array(GRID_SIZE).fill(null);
        gridContainer.classList.add('assemble-mode');
        startBtn.textContent = 'Fill Grid to Start';
        startBtn.disabled = true; // Disabled until grid is full
        
        assembleMessage.style.display = 'block';
        updateAssembleMessage();
        renderGrid(false); // Enable assemble click listener now
    }
}

/** Renders the grid based on the current mode and state. */
function renderGrid(isPlayMode) {
    gridContainer.innerHTML = '';
    gridNumbers.forEach((number, index) => {
        const cell = document.createElement('div');
        cell.classList.add('grid-cell');
        cell.dataset.index = index;
        cell.textContent = number || '';

        const isEmpty = number === null;
        if (isEmpty) { cell.classList.add('empty'); } else { cell.classList.remove('empty'); }
        
        if (markedCells[index]) { cell.classList.add('marked'); } else { cell.classList.remove('marked'); }

        if (gameState === 'ASSEMBLE_SETUP') {
            cell.onclick = () => handleAssembleClick(index);
            // Highlight the last placed number
            if (number === assembleNextNumber - 1 && number !== null) {
                    cell.classList.add('assemble-next');
            } else {
                    cell.classList.remove('assemble-next');
            }
            cell.textContent = number === null ? '' : number;

        } else if (isPlayMode) {
            cell.onclick = () => handleGameClick(index);
        } else {
            cell.onclick = null;
            cell.style.cursor = 'default';
        }
        
        gridContainer.appendChild(cell);
    });
}

// --- Assemble Mode Logic ---

function updateAssembleMessage() {
    nextNumberDisplay.textContent = assembleNextNumber <= 25 
        ? `Next number: ${assembleNextNumber}.` 
        : 'All numbers placed!';
}

function handleAssembleClick(index) {
    if (gameState !== 'ASSEMBLE_SETUP') return;

    const cellValue = gridNumbers[index];

    if (cellValue === null) {
        // Place the next available number
        if (assembleNextNumber <= 25) {
            gridNumbers[index] = assembleNextNumber;
            assembleNextNumber++;
        }
    } else {
        // Erase the number and adjust the next number pointer
        const removedNum = gridNumbers[index];
        gridNumbers[index] = null;
        // The next number to place is the smallest number that is now missing
        assembleNextNumber = Math.min(assembleNextNumber, removedNum);
    }
    
    // Check if grid is full
    const isFull = gridNumbers.every(n => n !== null);
    if (isFull) {
        startBtn.disabled = false;
        startBtn.textContent = 'Start Marking';
    } else {
        startBtn.disabled = true;
        startBtn.textContent = 'Fill Grid to Start';
    }

    renderGrid(false);
    updateAssembleMessage();
}

// --- Game Play Logic ---

function startPlay() {
    if (gameState.includes('SETUP')) {
        // Transition to playing state
        gameState = gameState.replace('_SETUP', '_PLAYING');
        isGamePlaying = true;
        startBtn.style.display = 'none';
        assembleMessage.style.display = 'none';
        gameMessage.style.display = 'block';
        gameMessage.textContent = 'Click numbers to mark them!'; // Ensure message is set
        gridContainer.classList.remove('assemble-mode');

        // Re-render to ensure only handleGameClick is active and grid is fully set
        renderGrid(true); 
    }
}

function resetGame() {
    const currentMode = (gameState.includes('RANDOM') ? 'RANDOM' : 'ASSEMBLE');
    // Show a temporary message if in the middle of a game
    if(isGamePlaying) {
            gameMessage.textContent = 'Resetting...';
    }
    setTimeout(() => {
        startGame(currentMode);
    }, 300); 
}

function handleGameClick(index) {
    if (!isGamePlaying) return;

    // Toggle marked status
    markedCells[index] = !markedCells[index];
    
    // Update cell visual
    const cell = gridContainer.children[index];
    if (markedCells[index]) {
        cell.classList.add('marked');
    } else {
        cell.classList.remove('marked');
    }

    checkBingo();
}

/**
 * FIX APPLIED HERE:
 * The logic for determining which BINGO letters are active has been corrected.
 * A letter (B, I, N, G, or O) is active if its corresponding row OR column is complete.
 */
function checkBingo() {
    // 0-4: Rows, 5-9: Columns, 10-11: Diagonals. Initialized to false.
    const linesStatus = Array(12).fill(false); 

    // --- 1 & 2. Check Rows (0-4) and Columns (5-9) ---
    for (let i = 0; i < size; i++) {
        // Row Check (R0=index 0, R4=index 4) -> linesStatus[0] to linesStatus[4]
        linesStatus[i] = Array.from({ length: size }, (_, j) => i * size + j)
                                .every(index => markedCells[index]);

        // Column Check (C0=index 5, C4=index 9) -> linesStatus[5] to linesStatus[9]
        linesStatus[i + 5] = Array.from({ length: size }, (_, j) => j * size + i)
                                    .every(index => markedCells[index]);
    }

    // 3. Check Diagonals (10-11)
    let diag1Marked = true; // Top-Left to Bottom-Right (index 10)
    let diag2Marked = true; // Top-Right to Bottom-Left (index 11)
    
    for (let i = 0; i < size; i++) {
        // Diag 1: i*size + i
        if (!markedCells[i * size + i]) { diag1Marked = false; }
        // Diag 2: i*size + (size - 1 - i)
        if (!markedCells[i * size + (size - 1 - i)]) { diag2Marked = false; }
    }
    linesStatus[10] = diag1Marked;
    linesStatus[11] = diag2Marked;
    
    // --- VISUAL DEBUGGING: Apply border to successful lines ---
    gridContainer.querySelectorAll('.grid-cell').forEach(cell => {
        // Reset border before checking for completion
        cell.style.border = '2px solid var(--sky-blue-light)';
    });

    for (let i = 0; i < size; i++) {
        if (linesStatus[i]) { // Row i is complete (R0-R4, indices 0-4)
            for (let j = 0; j < size; j++) {
                gridContainer.children[i * size + j].style.border = '3px solid limegreen';
            }
        }
        if (linesStatus[i + 5]) { // Column i is complete (C0-C4, indices 5-9)
            for (let j = 0; j < size; j++) {
                // Use a darker green for columns to distinguish from rows, though the same border is applied to the cell
                gridContainer.children[j * size + i].style.border = '3px solid #00c853'; 
            }
        }
    }
    
    // Check Diagonals (D1-D2, indices 10-11) - Give them a slightly different color if complete
    if (linesStatus[10]) { 
        for (let i = 0; i < size; i++) {
            gridContainer.children[i * size + i].style.border = '3px solid #f9a825'; // Amber for Diagonals
        }
    }
    if (linesStatus[11]) { 
        for (let i = 0; i < size; i++) {
            gridContainer.children[i * size + (size - 1 - i)].style.border = '3px solid #f9a825'; // Amber for Diagonals
        }
    }


    // --- FIXED LOGIC FOR BINGO LETTERS (MAPPING) ---
    // B = Row 0 (linesStatus[0]) OR Col 0 (linesStatus[5])
    // I = Row 1 (linesStatus[1]) OR Col 1 (linesStatus[6])
    // ...
    let isGameWon = true;

    BINGO_LETTERS.forEach((letter, i) => {
        // Check if the corresponding Row OR Column is complete
        const shouldBeActive = linesStatus[i] || linesStatus[i + 5];

        const letterElement = document.getElementById('letter-' + letter);

        // Update the status
        bingoStatus[letter] = shouldBeActive;

        // Apply/Remove the active class
        if (shouldBeActive) {
            letterElement.classList.add('active');
        } else {
            letterElement.classList.remove('active');
        }

        // Determine if the game is won (all letters must be active)
        if (!bingoStatus[letter]) {
            isGameWon = false;
        }
    });
    
    // If all letters are active (i.e., all columns/rows corresponding to BINGO are complete)
    if (isGameWon) {
        showWinScreen();
    }
}

// --- Win Screen / Modal Logic ---

function showWinScreen() {
    isGamePlaying = false;
    
    // Clear existing confetti
    winModal.querySelectorAll('.confetti-piece').forEach(p => p.remove());

    // Generate Confetti Pieces
    for (let i = 0; i < 70; i++) {
        const piece = document.createElement('div');
        piece.classList.add('confetti-piece');
        // Scatter pieces across the viewport
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.width = Math.random() * 5 + 5 + 'px';
        piece.style.height = Math.random() * 10 + 15 + 'px';
        // Delay animation start slightly
        piece.style.animationDelay = Math.random() * 2 + 's';
        winModal.appendChild(piece);
    }

    winModal.classList.add('open');
}

function closeModal() {
    winModal.classList.remove('open');
    // Remove confetti pieces after animation (cleanup)
    setTimeout(() => {
        winModal.querySelectorAll('.confetti-piece').forEach(p => p.remove());
        goToHome(); // Return to the home screen
    }, 500); 
}

// --- Initialization ---

window.onload = function() {
    goToHome(); // Start at the home screen
};