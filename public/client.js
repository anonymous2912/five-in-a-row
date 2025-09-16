
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status');
const newGameBtn = document.getElementById('newGameBtn');

const BOARD_SIZE = 19;
const CELL_SIZE = 40;

canvas.width = BOARD_SIZE * CELL_SIZE;
canvas.height = BOARD_SIZE * CELL_SIZE;

let board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
let currentPlayer = 'B';
let myColor = null;
let gameOver = false;

const ws = new WebSocket(`ws://${window.location.host}`);

const vsAIButton = document.getElementById('vsAI');
    const vsPlayerButton = document.getElementById('vsPlayer');

    vsAIButton.addEventListener('click', () => {
      fetch('/setMode?mode=AI');
      document.getElementById('status').textContent = 'You chose Play vs AI. Start playing!';
    });

    vsPlayerButton.addEventListener('click', () => {
      fetch('/setMode?mode=PLAYER'); 
      document.getElementById('status').textContent = 'Waiting for another player...';
    });

ws.onmessage = event => {
  const data = JSON.parse(event.data);

  if (data.type === 'color') {
    myColor = data.color;
    drawBoard(); 
    setStatus(`You are ${myColor === 'B' ? 'Black' : 'White'}`);
  }

  if (data.type === 'status') {
    setStatus(data.message);
  }

  if (data.type === 'move') {
    board[data.row][data.col] = data.color;
    currentPlayer = data.currentPlayer;
    drawBoard();
    updateTurn();
  }

  if (data.type === 'gameOver') {
    gameOver = true;
    setStatus(`${data.winner === myColor ? 'You win!' : (data.winner === 'Draw' ? 'Draw!' : 'You lose!')}`);
    newGameBtn.style.display = 'block';
  }

  if (data.type === 'reset') {
    board = data.board;
    currentPlayer = data.currentPlayer;
    gameOver = false;
    drawBoard();
    newGameBtn.style.display = 'none';

    setStatus('New game started!');
    setTimeout(() => {
      setStatus(`You are ${myColor === 'B' ? 'Black' : 'White'}`);
    }, 1500);
  }
};

canvas.addEventListener('click', e => {
  if (gameOver || myColor !== currentPlayer) return;

  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / CELL_SIZE);
  const y = Math.floor((e.clientY - rect.top) / CELL_SIZE);

  if (board[y][x] === '') {
    ws.send(JSON.stringify({ type: 'move', row: y, col: x }));
  }
});

newGameBtn.addEventListener('click', () => {
  ws.send(JSON.stringify({ type: 'newGame' }));
});

function resetBoardForNewMode() {
  board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
  gameOver = false;
  currentPlayer = 'B';
  drawBoard();
  newGameBtn.style.display = 'none';
  setStatus('Board cleared!');
}

vsAIButton.addEventListener('click', () => {
  fetch('/setMode?mode=AI');
  resetBoardForNewMode();
});

vsPlayerButton.addEventListener('click', () => {
  fetch('/setMode?mode=PLAYER');
  resetBoardForNewMode();
});

function setStatus(msg) {
  statusText.textContent = msg;
}

function updateTurn() {
  if (!gameOver) {
    if (myColor === currentPlayer) {
      setStatus(`Your turn (${myColor === 'B' ? 'Black' : 'White'})`);
    } else {
      setStatus(`Opponent's turn`);
    }
  }
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const offset = CELL_SIZE / 2;

  ctx.strokeStyle = '#000';
  for (let i = 0; i < BOARD_SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(offset, i * CELL_SIZE + offset);
    ctx.lineTo(canvas.width - offset, i * CELL_SIZE + offset);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i * CELL_SIZE + offset, offset);
    ctx.lineTo(i * CELL_SIZE + offset, canvas.height - offset);
    ctx.stroke();
  }

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== '') drawStone(c, r, board[r][c], offset);
    }
  }
}

function drawStone(x, y, color, offset) {
  ctx.beginPath();
  ctx.arc(
    x * CELL_SIZE + offset,
    y * CELL_SIZE + offset,
    CELL_SIZE / 2.5,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = color === 'B' ? 'black' : 'white';
  ctx.fill();
  ctx.stroke();
}

drawBoard();