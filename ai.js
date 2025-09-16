// ai.js
function getAIMove(board, aiColor, humanColor) {
  const size = board.length;

  // 1. Try to find a winning move for AI
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === '') {
        board[r][c] = aiColor;
        if (checkWin(board, aiColor, r, c)) {
          board[r][c] = '';
          return { row: r, col: c };
        }
        board[r][c] = '';
      }
    }
  }

  // 2. Try to block the human player
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === '') {
        board[r][c] = humanColor;
        if (checkWin(board, humanColor, r, c)) {
          board[r][c] = '';
          return { row: r, col: c };
        }
        board[r][c] = '';
      }
    }
  }

  // 3. Otherwise, pick a random empty cell
  const empty = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === '') empty.push({ row: r, col: c });
    }
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

// Small helper: check if placing at (row,col) wins
function checkWin(board, color, row, col) {
  const directions = [
    [1, 0], [0, 1], [1, 1], [1, -1]
  ];
  for (const [dr, dc] of directions) {
    let count = 1;

    // forward
    let r = row + dr, c = col + dc;
    while (r >= 0 && r < board.length && c >= 0 && c < board.length && board[r][c] === color) {
      count++; r += dr; c += dc;
    }

    // backward
    r = row - dr; c = col - dc;
    while (r >= 0 && r < board.length && c >= 0 && c < board.length && board[r][c] === color) {
      count++; r -= dr; c -= dc;
    }

    if (count >= 5) return true;
  }
  return false;
}

module.exports = { getAIMove };