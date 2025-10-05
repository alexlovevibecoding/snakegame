# Multiplayer Snake Game

A traditional snake game built with Node.js, Express, and Socket.IO for real-time multiplayer gameplay.

## Features

- **Traditional Snake Gameplay**: Control your snake with arrow keys, eat food to grow and score points
- **Multiplayer Support**: Multiple players can join the same game room
- **Real-time Synchronization**: All players see each other's snakes in real-time via Socket.IO
- **Collision Detection**: Die if you hit yourself or another player's snake
- **Scoreboard**: Live scoreboard showing all players and their scores
- **Color-coded Snakes**: Each player gets a unique color
- **Custom Game Rooms**: Join specific game rooms with game IDs

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open your browser and navigate to:
```
http://localhost:3000
```

## How to Play

1. Enter your name (optional)
2. Enter a game ID to join a specific room, or leave blank for the default room
3. Click "Join Game"
4. Use arrow keys to control your snake:
   - ↑ Arrow Up: Move up
   - ↓ Arrow Down: Move down
   - ← Arrow Left: Move left
   - → Arrow Right: Move right

## Game Rules

- Eat the white food circles to grow your snake and earn 10 points
- Don't hit yourself or other players' snakes
- Your snake wraps around the screen edges
- Last snake standing wins!
- You cannot reverse direction (e.g., if moving right, you can't immediately move left)

## Technical Details

- **Server**: Node.js with Express
- **WebSocket**: Socket.IO for real-time communication
- **Canvas Rendering**: HTML5 Canvas for game graphics
- **Grid Size**: 20x20 cells
- **Game Speed**: Updates every 100ms

## File Structure

```
snakegame/
├── server.js           # Node.js server with game logic
├── package.json        # Dependencies
├── public/
│   ├── index.html     # Game UI
│   └── game.js        # Client-side game rendering
└── README.md
```

## Multiplayer

Multiple players can join the same game by using the same Game ID. Each player's snake appears in a different color, and all players compete for food while avoiding collisions.

## License

ISC
