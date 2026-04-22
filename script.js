const boardElement = document.getElementById('board');
const currentPlayerSpan = document.getElementById('current-player');
const resetButton = document.getElementById('reset-button');
const difficultySelect = document.getElementById('difficulty-select');
const rewardsDisplay = document.getElementById('rewards-display');

const BOARD_SIZE = 15;
let board = [];
let currentPlayer = 1; // 1 for black (human), 2 for white (AI)
let gameOver = false;
let isPlayerTurn = true; // True if human player's turn, false if AI's turn
let playerRewards = 0;
let currentDifficulty = 'medium'; // Default difficulty

// --- Reward System ---
function loadRewards() {
    const storedRewards = localStorage.getItem('gomokuRewards');
    if (storedRewards) {
        playerRewards = parseInt(storedRewards, 10);
    }
    updateRewardsDisplay();
}

function saveRewards() {
    localStorage.setItem('gomokuRewards', playerRewards.toString());
    updateRewardsDisplay();
}

function updateRewardsDisplay() {
    rewardsDisplay.textContent = playerRewards;
}

function awardReward(amount) {
    playerRewards += amount;
    saveRewards();
    alert(`恭喜您獲勝！獲得 ${amount} 金幣！總金幣: ${playerRewards}`);
}

// --- Game Initialization ---
function initializeBoard() {
    board = Array(BOARD_SIZE).fill(0).map(() => Array(BOARD_SIZE).fill(0));
    currentPlayer = 1; // Human player starts
    gameOver = false;
    isPlayerTurn = true;
    currentPlayerSpan.textContent = '黑子';
    renderBoard();
    currentDifficulty = difficultySelect.value; // Update difficulty on new game
}

// --- Render Board ---
function renderBoard() {
    boardElement.innerHTML = '';
    boardElement.style.gridTemplateColumns = `repeat(${BOARD_SIZE}, 30px)`;
    boardElement.style.gridTemplateRows = `repeat(${BOARD_SIZE}, 30px)`;

    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = i;
            cell.dataset.col = j;
            cell.addEventListener('click', handleCellClick);

            if (board[i][j] === 1) {
                const stone = document.createElement('div');
                stone.classList.add('stone', 'black');
                cell.appendChild(stone);
            } else if (board[i][j] === 2) {
                const stone = document.createElement('div');
                stone.classList.add('stone', 'white');
                cell.appendChild(stone);
            }
            boardElement.appendChild(cell);
        }
    }
}

// --- Human Player Logic ---
function handleCellClick(event) {
    if (gameOver || !isPlayerTurn) return;

    const row = parseInt(event.target.dataset.row);
    const col = parseInt(event.target.dataset.col);

    if (board[row][col] === 0) {
        board[row][col] = currentPlayer;
        renderBoard();

        if (checkWin(row, col)) {
            awardReward(100); // Award 100 coins for winning
            gameOver = true;
        } else {
            currentPlayer = 2;
            currentPlayerSpan.textContent = '白子';
            isPlayerTurn = false;
            setTimeout(makeAIMove, 500);
        }
    }
}

// --- AI Logic ---
function makeAIMove() {
    if (gameOver) return;

    let bestScore = -Infinity;
    let bestMove = null;
    const emptyCells = getEmptyCells();

    // 1. Prioritize winning moves for AI
    for (const [r, c] of emptyCells) {
        board[r][c] = 2;
        if (checkWin(r, c)) {
            bestMove = [r, c];
            board[r][c] = 0;
            break;
        }
        board[r][c] = 0;
    }

    // 2. If AI can't win, prioritize blocking human's winning moves
    if (!bestMove) {
        for (const [r, c] of emptyCells) {
            board[r][c] = 1;
            if (checkWin(r, c)) {
                bestMove = [r, c];
                board[r][c] = 0;
                break;
            }
            board[r][c] = 0;
        }
    }

    // 3. If no immediate win or block, evaluate other moves based on difficulty
    if (!bestMove) {
        if (currentDifficulty === 'easy') {
            // Easy: Mostly random, but still checks for immediate win/block
            bestMove = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        } else {
            for (const [r, c] of emptyCells) {
                const score = evaluatePosition(r, c, 2, currentDifficulty);
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = [r, c];
                }
            }
        }
    }

    // Fallback for very early game or if no strategic move found
    if (!bestMove && emptyCells.length > 0) {
        bestMove = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    }

    if (bestMove) {
        const [row, col] = bestMove;
        board[row][col] = 2;
        renderBoard();

        if (checkWin(row, col)) {
            alert('白子 (電腦) 獲勝！');
            gameOver = true;
        } else {
            currentPlayer = 1;
            currentPlayerSpan.textContent = '黑子';
            isPlayerTurn = true;
        }
    }
}

// Get all empty cells
function getEmptyCells() {
    const empty = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            if (board[i][j] === 0) {
                empty.push([i, j]);
            }
        }
    }
    return empty;
}

// Evaluate a position for a given player (simple heuristic)
function evaluatePosition(row, col, player, difficulty) {
    let score = 0;
    const opponent = player === 1 ? 2 : 1;

    const directions = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];

    for (const [dr, dc] of directions) {
        score += checkLineScore(row, col, dr, dc, player, difficulty);
        score += checkLineScore(row, col, dr, dc, opponent, difficulty) * (difficulty === 'hard' ? 1.2 : 0.8); // Hard AI blocks more aggressively
    }
    return score;
}

// Helper to score a line based on difficulty
function checkLineScore(r, c, dr, dc, player, difficulty) {
    let score = 0;
    let count = 0;
    let openEnds = 0;
    let tempBoard = JSON.parse(JSON.stringify(board)); // Create a temporary board for evaluation
    tempBoard[r][c] = player; // Simulate placing the stone

    // Check in one direction
    for (let i = -4; i <= 4; i++) {
        const currR = r + i * dr;
        const currC = c + i * dc;

        if (currR >= 0 && currR < BOARD_SIZE && currC >= 0 && currC < BOARD_SIZE) {
            if (tempBoard[currR][currC] === player) {
                count++;
            } else if (tempBoard[currR][currC] === 0) {
                openEnds++;
            } else {
                // Blocked by opponent
                openEnds = 0;
                count = 0;
            }

            // Scoring based on count and open ends, adjusted by difficulty
            if (count >= 5) score += 100000; // Winning move
            if (count === 4 && openEnds >= 1) score += (difficulty === 'hard' ? 5000 : 1000); // Live four
            if (count === 4 && openEnds === 0) score += (difficulty === 'hard' ? 2000 : 500); // Blocked four (衝四)
            if (count === 3 && openEnds >= 2) score += (difficulty === 'hard' ? 1000 : 500); // Live three (double three threat)
            if (count === 3 && openEnds === 1) score += (difficulty === 'hard' ? 400 : 200); // Blocked three
            if (count === 2 && openEnds >= 2) score += (difficulty === 'hard' ? 150 : 100); // Live two
            if (count === 2 && openEnds === 1) score += (difficulty === 'hard' ? 75 : 50); // Blocked two

            // Reset for next segment
            if (tempBoard[currR][currC] !== player) {
                count = 0;
                openEnds = 0;
            }
        }
    }
    return score;
}

// --- Win Condition ---
function checkWin(row, col) {
    const player = board[row][col];
    if (player === 0) return false;

    const directions = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];

    for (const [dr, dc] of directions) {
        let count = 1;
        for (let i = 1; i < 5; i++) {
            const r = row + i * dr;
            const c = col + i * dc;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
                count++;
            } else {
                break;
            }
        }
        for (let i = 1; i < 5; i++) {
            const r = row - i * dr;
            const c = col - i * dc;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
                count++;
            } else {
                break;
            }
        }

        if (count >= 5) {
            return true;
        }
    }
    return false;
}

// --- Event Listeners ---
resetButton.addEventListener('click', initializeBoard);
difficultySelect.addEventListener('change', initializeBoard);

// --- Initial Setup ---
loadRewards();
initializeBoard();
