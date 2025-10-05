const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const joinBtn = document.getElementById('joinBtn');
const playerNameInput = document.getElementById('playerName');
const gameIdInput = document.getElementById('gameId');
const scoresDiv = document.getElementById('scores');

let socket;
let gameState = null;
let cellSize = 20;

joinBtn.addEventListener('click', () => {
  const playerName = playerNameInput.value.trim() || `Player${Math.floor(Math.random() * 1000)}`;
  const gameId = gameIdInput.value.trim() || 'default';

  socket = io();

  socket.emit('joinGame', {
    playerName: playerName,
    gameId: gameId
  });

  socket.on('gameState', (state) => {
    gameState = state;
    render();
    updateScoreboard();
  });

  joinBtn.disabled = true;
  playerNameInput.disabled = true;
  gameIdInput.disabled = true;
});

document.addEventListener('keydown', (e) => {
  if (!socket) return;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    socket.emit('changeDirection', e.key);
  }
});

function render() {
  if (!gameState) return;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawWalls();

  Object.values(gameState.players).forEach(player => {
    if (!player.alive) return;

    ctx.fillStyle = player.color;
    player.snake.forEach((segment, index) => {
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;

      ctx.fillRect(x, y, cellSize - 1, cellSize - 1);

      if (index === 0) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + cellSize / 3, y + cellSize / 4, 3, 3);
        ctx.fillRect(x + 2 * cellSize / 3, y + cellSize / 4, 3, 3);
        ctx.fillStyle = player.color;
      }
    });
  });

  ctx.fillStyle = '#fff';
  const foodX = gameState.food.x * cellSize;
  const foodY = gameState.food.y * cellSize;
  ctx.beginPath();
  ctx.arc(foodX + cellSize / 2, foodY + cellSize / 2, cellSize / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawGrid() {
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 0.5;

  for (let i = 0; i <= gameState.gridSize; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cellSize, 0);
    ctx.lineTo(i * cellSize, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * cellSize);
    ctx.lineTo(canvas.width, i * cellSize);
    ctx.stroke();
  }
}

function drawWalls() {
  if (!gameState.walls) return;

  ctx.fillStyle = '#888';
  gameState.walls.forEach(wall => {
    const x = wall.x * cellSize;
    const y = wall.y * cellSize;

    ctx.fillRect(x, y, cellSize - 1, cellSize - 1);

    // Add brick pattern
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, cellSize - 1, cellSize - 1);
  });
}

function updateScoreboard() {
  if (!gameState) return;

  const sortedPlayers = Object.values(gameState.players).sort((a, b) => b.score - a.score);

  scoresDiv.innerHTML = sortedPlayers.map(player => `
    <div class="player-score ${!player.alive ? 'dead' : ''}">
      <div>
        <span class="color-indicator" style="background-color: ${player.color}"></span>
        <span class="name">${player.name}</span>
        ${!player.alive ? ' 💀' : ''}
      </div>
      <span class="score">${player.score}</span>
    </div>
  `).join('');
}
