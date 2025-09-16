
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { getAIMove } = require('./ai');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 8080;

const BOARD_SIZE = 19;
let board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
let clients = [];
let currentPlayer = 'B';
let gameOver = false;

app.use(express.static('public')); 

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));

function resetGame() {
  board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
  currentPlayer = 'B';
  gameOver = false;
  broadcast({ type: 'reset', board, currentPlayer });
}

function broadcast(msg) {
  const data = JSON.stringify(msg);
  clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) ws.send(data);
  });
}

function checkWin(color, row, col) {
  const directions = [[1,0],[0,1],[1,1],[1,-1]];
  for (const [dr,dc] of directions) {
    let count = 1;

    let r = row+dr, c = col+dc;
    while(r>=0 && r<BOARD_SIZE && c>=0 && c<BOARD_SIZE && board[r][c]===color){ count++; r+=dr; c+=dc; }

    r = row-dr; c = col-dc;
    while(r>=0 && r<BOARD_SIZE && c>=0 && c<BOARD_SIZE && board[r][c]===color){ count++; r-=dr; c-=dc; }

    if(count>=5) return true;
  }
  return false;
}

wss.on('connection', ws => {
  if (clients.length >= 2) { ws.close(); return; }
  clients.push(ws);

  const playerColor = clients.length === 1 ? 'B' : 'W';
  ws.color = playerColor;
  ws.send(JSON.stringify({ type:'color', color:playerColor }));
  ws.send(JSON.stringify({ type:'status', message:`You are ${playerColor==='B'?'Black':'White'}` }));

  ws.on('message', msg => {
    const data = JSON.parse(msg);

    if(data.type==='move' && !gameOver){
      const {row,col} = data;
      if(row<0||row>=BOARD_SIZE||col<0||col>=BOARD_SIZE) return;
      if(board[row][col]!=='') return;
      if(ws.color!==currentPlayer) return;

      board[row][col] = ws.color;

      if(checkWin(ws.color,row,col)){
        gameOver=true;
        broadcast({type:'move', row, col, color:ws.color, currentPlayer});
        broadcast({type:'gameOver', winner:ws.color});
        return;
      }

      currentPlayer = currentPlayer==='B'?'W':'B';
      broadcast({type:'move', row, col, color:ws.color, currentPlayer});

      if(!gameOver && clients.length===1){
        const aiColor = currentPlayer;
        const humanColor = aiColor==='B'?'W':'B';
        const move = getAIMove(board, aiColor, humanColor);

        if(move){
          board[move.row][move.col] = aiColor;

          if(checkWin(aiColor, move.row, move.col)){
            gameOver=true;
            broadcast({type:'move', row:move.row, col:move.col, color:aiColor, currentPlayer});
            broadcast({type:'gameOver', winner:aiColor});
            return;
          }

          currentPlayer = humanColor;
          broadcast({type:'move', row:move.row, col:move.col, color:aiColor, currentPlayer});
        }
      }
    }

    if(data.type==='newGame') resetGame();
  });

  ws.on('close', () => {
    clients = clients.filter(c=>c!==ws);
    if(clients.length===0) resetGame();
  });
});