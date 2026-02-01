const boardElement = document.getElementById('board');
const turnDot = document.getElementById('turn-dot');
const turnText = document.getElementById('turn-text');
const messageEl = document.getElementById('message');
const resetBtn = document.getElementById('reset-btn');
const aiToggle = document.getElementById('ai-toggle');
const aiMoveBtn = document.getElementById('ai-move-btn');
const historyList = document.getElementById('history-list');
const graveyardWhite = document.getElementById('graveyard-white');
const graveyardBlack = document.getElementById('graveyard-black');

let gameState = {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    turn: 'white',
    legal_moves: [],
    captured: { white: [], black: [] },
    history: []
};

let selectedSquare = null;
let aiEnabled = true;
let previousFen = null;

// Sound Effects (using Web Audio API to generate sounds)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    if (type === 'move') {
        oscillator.frequency.value = 300;
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    } else if (type === 'capture') {
        oscillator.frequency.value = 500;
        gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.15);
    } else if (type === 'check') {
        oscillator.frequency.value = 800;
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    } else if (type === 'gameover') {
        // Play a sequence of notes
        [400, 500, 600].forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.connect(gain);
            gain.connect(audioContext.destination);
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.1, audioContext.currentTime + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + i * 0.15 + 0.3);
            osc.start(audioContext.currentTime + i * 0.15);
            osc.stop(audioContext.currentTime + i * 0.15 + 0.3);
        });
    }
}

function wasCapture(oldFen, newFen) {
    // Count pieces in both positions
    const countPieces = (fen) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
    return countPieces(oldFen) > countPieces(newFen);
}

// Unicode Pieces
const PIECES = {
    'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚',
    'P': '♟', 'N': '♞', 'B': '♝', 'R': '♜', 'Q': '♛', 'K': '♚'
};

// Start
fetchStatus();

// Event Listeners
resetBtn.addEventListener('click', async () => {
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
        selectedSquare = null;
        await fetchStatus();
        messageEl.textContent = "New game started.";
    }
});

aiToggle.addEventListener('change', (e) => {
    aiEnabled = e.target.checked;
});

// Undo button
const undoBtn = document.getElementById('undo-btn');
undoBtn.addEventListener('click', async () => {
    const res = await fetch('/api/undo', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
        await fetchStatus();
        messageEl.textContent = "Move undone.";
        playSound('move');
    } else {
        messageEl.textContent = data.error || "Cannot undo";
    }
});

aiMoveBtn.addEventListener('click', async () => {
    if (gameState.is_game_over) return;
    messageEl.textContent = "AI is thinking...";

    const difficulty = document.getElementById('difficulty').value;
    console.log('Manual AI move requested, difficulty:', difficulty);

    try {
        const res = await fetch('/api/ai_move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ difficulty })
        });
        const data = await res.json();
        console.log('AI move response:', data);
        if (data.success) {
            await fetchStatus();
        } else {
            messageEl.textContent = data.error || "AI couldn't move";
        }
    } catch (error) {
        console.error('AI move error:', error);
        messageEl.textContent = "Error: " + error.message;
    }
});

// Theme Switcher
function setTheme(theme, btn) {
    document.body.setAttribute('data-theme', theme);
    document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}
window.setTheme = setTheme;

async function fetchStatus() {
    const oldFen = gameState.fen;
    const oldCheck = gameState.in_check;
    const oldGameOver = gameState.is_game_over;

    const res = await fetch('/api/status');
    const data = await res.json();
    gameState = data;

    // Play sounds based on state changes
    if (oldFen && oldFen !== gameState.fen) {
        if (gameState.is_game_over && !oldGameOver) {
            playSound('gameover');
        } else if (gameState.in_check && !oldCheck) {
            playSound('check');
        } else if (wasCapture(oldFen, gameState.fen)) {
            playSound('capture');
        } else {
            playSound('move');
        }
    }

    renderBoard();
    updateUI();
    updateHistory();
    updateGraveyard();
}

function updateUI() {
    turnText.textContent = gameState.turn === 'white' ? "White's Turn" : "Black's Turn";
    turnDot.className = `dot ${gameState.turn}`;

    if (gameState.is_game_over) {
        let resultText = "Game Over";
        if (gameState.in_check) resultText = "Checkmate!";
        else resultText = "Stalemate / Draw";
        messageEl.textContent = `${resultText} Result: ${gameState.result || '-'}`;
        turnText.textContent = "Game Over";
    } else if (gameState.in_check) {
        messageEl.textContent = "Check!";
    } else {
        messageEl.textContent = "";
    }
}

function updateHistory() {
    historyList.innerHTML = '';
    const moves = gameState.history || [];

    for (let i = 0; i < moves.length; i += 2) {
        const moveNum = Math.floor(i / 2) + 1;
        const whiteMove = moves[i];
        const blackMove = moves[i + 1] || '';

        const div = document.createElement('div');
        div.className = 'history-move';
        div.innerHTML = `<span>${moveNum}.</span> <span>${whiteMove} ${blackMove}</span>`;
        historyList.appendChild(div);
    }

    historyList.scrollTop = historyList.scrollHeight;
}

function updateGraveyard() {
    graveyardWhite.innerHTML = '';
    graveyardBlack.innerHTML = '';

    const captured = gameState.captured || { white: [], black: [] };

    captured.white.forEach(piece => {
        const span = document.createElement('span');
        span.textContent = PIECES[piece.toLowerCase()];
        span.style.fontSize = '1.5rem';
        span.className = 'piece black-piece';
        graveyardWhite.appendChild(span);
    });

    captured.black.forEach(piece => {
        const span = document.createElement('span');
        span.textContent = PIECES[piece.toUpperCase()];
        span.style.fontSize = '1.5rem';
        span.className = 'piece white-piece';
        graveyardBlack.appendChild(span);
    });
}

function getPieceAt(fen, row, col) {
    const boardPart = fen.split(' ')[0];
    const rows = boardPart.split('/');
    const targetRow = rows[row];

    let currentCol = 0;
    for (let char of targetRow) {
        if (isNaN(char)) {
            if (currentCol === col) return char;
            currentCol++;
        } else {
            const emptyCount = parseInt(char);
            currentCol += emptyCount;
            if (currentCol > col) return null;
        }
    }
    return null;
}

function getSquareColor(r, c) {
    return (r + c) % 2 === 0 ? 'light' : 'dark';
}

function coordsToAlg(r, c) {
    const file = String.fromCharCode('a'.charCodeAt(0) + c);
    const rank = 8 - r;
    return `${file}${rank}`;
}

function renderBoard() {
    boardElement.innerHTML = '';

    // Get legal moves for selected piece
    let legalMovesForSelected = [];
    if (selectedSquare) {
        const fromAlg = coordsToAlg(selectedSquare.r, selectedSquare.c);
        legalMovesForSelected = gameState.legal_moves.filter(move => move.startsWith(fromAlg));
    }

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const square = document.createElement('div');
            const color = getSquareColor(r, c);
            square.className = `square ${color}`;
            square.dataset.r = r;
            square.dataset.c = c;

            const pieceChar = getPieceAt(gameState.fen, r, c);
            if (pieceChar) {
                const pieceSpan = document.createElement('span');
                pieceSpan.className = `piece ${pieceChar === pieceChar.toUpperCase() ? 'white-piece' : 'black-piece'}`;
                pieceSpan.textContent = PIECES[pieceChar];
                square.appendChild(pieceSpan);
            }

            if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
                square.classList.add('selected');
            }

            // Check if this square is a legal move destination
            const toAlg = coordsToAlg(r, c);
            const isLegalMove = legalMovesForSelected.some(move => {
                // Handle both normal moves and promotion moves (e.g., e7e8q)
                const moveTo = move.substring(2, 4);
                return moveTo === toAlg;
            });

            if (isLegalMove) {
                square.classList.add('legal-move');
            }

            if (gameState.in_check) {
                const kingChar = gameState.turn === 'white' ? 'K' : 'k';
                if (pieceChar === kingChar) {
                    square.classList.add('check');
                }
            }

            square.addEventListener('click', () => handleSquareClick(r, c, pieceChar));

            boardElement.appendChild(square);
        }
    }
}

async function handleSquareClick(r, c, pieceChar) {
    if (gameState.is_game_over) return;

    if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
        selectedSquare = null;
        renderBoard();
        return;
    }

    if (selectedSquare) {
        const fromAlg = coordsToAlg(selectedSquare.r, selectedSquare.c);
        const toAlg = coordsToAlg(r, c);
        const moveUci = fromAlg + toAlg;

        const piece = getPieceAt(gameState.fen, selectedSquare.r, selectedSquare.c);
        let finalMove = moveUci;
        if ((piece === 'P' && r === 0) || (piece === 'p' && r === 7)) {
            finalMove += 'q';
        }

        const res = await fetch('/api/move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ move: finalMove })
        });
        const data = await res.json();

        if (data.success) {
            selectedSquare = null;
            await fetchStatus();

            // Auto AI move if enabled and it's black's turn
            if (aiEnabled && gameState.turn === 'black' && !gameState.is_game_over) {
                console.log('Auto AI move triggered, aiEnabled:', aiEnabled, 'turn:', gameState.turn);
                setTimeout(async () => {
                    messageEl.textContent = "AI is thinking...";
                    const difficulty = document.getElementById('difficulty').value;
                    console.log('Auto AI move, difficulty:', difficulty);
                    try {
                        const aiRes = await fetch('/api/ai_move', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ difficulty })
                        });
                        const aiData = await aiRes.json();
                        console.log('Auto AI response:', aiData);
                        if (aiData.success) {
                            await fetchStatus();
                        } else {
                            console.error('AI move failed:', aiData.error);
                            messageEl.textContent = aiData.error || "AI couldn't move";
                        }
                    } catch (error) {
                        console.error('Auto AI error:', error);
                        messageEl.textContent = "AI Error: " + error.message;
                    }
                }, 500);
            }
        } else {
            if (isOwnPiece(pieceChar)) {
                selectedSquare = { r, c };
                renderBoard();
            } else {
                selectedSquare = null;
                renderBoard();
                shakeBoard();
            }
        }
    } else {
        if (pieceChar && isOwnPiece(pieceChar)) {
            selectedSquare = { r, c };
            renderBoard();
        }
    }
}

function isOwnPiece(char) {
    if (!char) return false;
    const isWhite = char === char.toUpperCase();
    return (gameState.turn === 'white' && isWhite) || (gameState.turn === 'black' && !isWhite);
}

function shakeBoard() {
    boardElement.style.animation = 'shake 0.3s';
    setTimeout(() => boardElement.style.animation = '', 300);
}

const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes shake {
  0% { transform: translateX(0); }
  25% { transform: translateX(5px); }
  50% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
  100% { transform: translateX(0); }
}
`;
document.head.appendChild(styleSheet);
