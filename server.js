const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

const games = {};
const GRID_SIZE = 20;
const CELL_SIZE = 20;

class SnakeGame {
  constructor(gameId) {
    this.gameId = gameId;
    this.players = {};
    this.walls = this.generateWalls();
    this.food = this.generateFood();
    this.gameLoop = null;
    this.isRunning = false;
  }

  addPlayer(playerId, playerName) {
    const colors = ['#00FF00', '#FF0000', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF'];
    const usedColors = Object.values(this.players).map(p => p.color);
    const availableColors = colors.filter(c => !usedColors.includes(c));
    const color = availableColors[0] || '#' + Math.floor(Math.random()*16777215).toString(16);

    this.players[playerId] = {
      id: playerId,
      name: playerName || `Player ${Object.keys(this.players).length + 1}`,
      snake: [{ x: 10, y: 10 }],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      score: 0,
      alive: true,
      color: color
    };
  }

  removePlayer(playerId) {
    delete this.players[playerId];
    if (Object.keys(this.players).length === 0) {
      this.stop();
    }
  }

  changeDirection(playerId, direction) {
    const player = this.players[playerId];
    if (!player || !player.alive) return;

    const oppositeDirections = {
      'ArrowUp': 'ArrowDown',
      'ArrowDown': 'ArrowUp',
      'ArrowLeft': 'ArrowRight',
      'ArrowRight': 'ArrowLeft'
    };

    const currentDir = this.getDirectionKey(player.direction);
    if (oppositeDirections[direction] === currentDir) return;

    const directionMap = {
      'ArrowUp': { x: 0, y: -1 },
      'ArrowDown': { x: 0, y: 1 },
      'ArrowLeft': { x: -1, y: 0 },
      'ArrowRight': { x: 1, y: 0 }
    };

    if (directionMap[direction]) {
      player.nextDirection = directionMap[direction];
    }
  }

  getDirectionKey(direction) {
    if (direction.x === 0 && direction.y === -1) return 'ArrowUp';
    if (direction.x === 0 && direction.y === 1) return 'ArrowDown';
    if (direction.x === -1 && direction.y === 0) return 'ArrowLeft';
    if (direction.x === 1 && direction.y === 0) return 'ArrowRight';
  }

  generateWalls() {
    const walls = [];
    const numWalls = Math.floor(Math.random() * 6) + 5; // 5-10 walls

    for (let i = 0; i < numWalls; i++) {
      const wallLength = Math.floor(Math.random() * 4) + 2; // 2-5 cells long
      const isHorizontal = Math.random() > 0.5;

      const x = Math.floor(Math.random() * GRID_SIZE);
      const y = Math.floor(Math.random() * GRID_SIZE);

      for (let j = 0; j < wallLength; j++) {
        if (isHorizontal) {
          const wallX = (x + j) % GRID_SIZE;
          walls.push({ x: wallX, y: y });
        } else {
          const wallY = (y + j) % GRID_SIZE;
          walls.push({ x: x, y: wallY });
        }
      }
    }

    return walls;
  }

  generateFood() {
    let food;
    let attempts = 0;

    do {
      food = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      attempts++;
    } while (this.isWall(food.x, food.y) && attempts < 100);

    return food;
  }

  isWall(x, y) {
    return this.walls.some(wall => wall.x === x && wall.y === y);
  }

  update() {
    const alivePlayers = Object.values(this.players).filter(p => p.alive);

    if (alivePlayers.length === 0) {
      this.stop();
      return;
    }

    alivePlayers.forEach(player => {
      player.direction = player.nextDirection;

      const head = player.snake[0];
      const newHead = {
        x: (head.x + player.direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + player.direction.y + GRID_SIZE) % GRID_SIZE
      };

      if (this.checkCollision(newHead, player)) {
        player.alive = false;
        return;
      }

      player.snake.unshift(newHead);

      if (newHead.x === this.food.x && newHead.y === this.food.y) {
        player.score += 10;
        this.food = this.generateFood();
      } else {
        player.snake.pop();
      }
    });
  }

  checkCollision(head, player) {
    // Check wall collision
    if (this.isWall(head.x, head.y)) {
      return true;
    }

    // Check snake collision
    for (let p of Object.values(this.players)) {
      if (!p.alive) continue;

      for (let i = (p.id === player.id ? 1 : 0); i < p.snake.length; i++) {
        if (head.x === p.snake[i].x && head.y === p.snake[i].y) {
          return true;
        }
      }
    }
    return false;
  }

  getState() {
    return {
      players: this.players,
      food: this.food,
      walls: this.walls,
      gridSize: GRID_SIZE,
      cellSize: CELL_SIZE
    };
  }

  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.gameLoop = setInterval(() => {
      this.update();
      io.to(this.gameId).emit('gameState', this.getState());
    }, 100);
  }

  stop() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
      this.gameLoop = null;
    }
    this.isRunning = false;
  }
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('joinGame', (data) => {
    const gameId = data.gameId || 'default';
    const playerName = data.playerName || `Player ${socket.id.substring(0, 4)}`;

    socket.join(gameId);
    socket.gameId = gameId;

    if (!games[gameId]) {
      games[gameId] = new SnakeGame(gameId);
    }

    games[gameId].addPlayer(socket.id, playerName);

    if (!games[gameId].isRunning) {
      games[gameId].start();
    }

    io.to(gameId).emit('gameState', games[gameId].getState());
    console.log(`Player ${playerName} joined game ${gameId}`);
  });

  socket.on('changeDirection', (direction) => {
    if (socket.gameId && games[socket.gameId]) {
      games[socket.gameId].changeDirection(socket.id, direction);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);

    if (socket.gameId && games[socket.gameId]) {
      games[socket.gameId].removePlayer(socket.id);

      if (Object.keys(games[socket.gameId].players).length === 0) {
        delete games[socket.gameId];
      } else {
        io.to(socket.gameId).emit('gameState', games[socket.gameId].getState());
      }
    }
  });
});

http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
