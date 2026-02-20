const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const finalScoreElement = document.getElementById('final-score');
const gameOverScreen = document.getElementById('game-over-screen');
const startScreen = document.getElementById('start-screen');
const restartBtn = document.getElementById('restart-btn');

// Game Constants
const GRID_SIZE = 20;
const TILE_COUNT = 30; // 30x30 grid = 600x600 canvas
const GAME_SPEED = 100; // ms

// Set canvas size
canvas.width = GRID_SIZE * TILE_COUNT;
canvas.height = GRID_SIZE * TILE_COUNT;

// Game State
let snake = [];
let food = { x: 0, y: 0 };
let dx = 0;
let dy = 0;
let score = 0;
let highScore = localStorage.getItem('neonSnakeHighScore') || 0;
let gameLoop;
let isGameRunning = false;
let isGameOver = false;
let particles = [];

// Initialize High Score
highScoreElement.textContent = highScore;

// Snake Head & Body Colors
const HEAD_COLOR = '#00f3ff';
const BODY_COLOR = '#007c85';
const FOOD_COLOR = '#bc13fe';

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 4 - 2;
        this.speedY = Math.random() * 4 - 2;
        this.life = 1.0; // Opacity/Life
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= 0.05;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}



function spawnFood() {
    food = {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT)
    };
    // Make sure food doesn't spawn on snake
    for (let segment of snake) {
        if (segment.x === food.x && segment.y === food.y) {
            spawnFood();
            break;
        }
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 10; i++) {
        particles.push(new Particle(x * GRID_SIZE + GRID_SIZE / 2, y * GRID_SIZE + GRID_SIZE / 2, color));
    }
}

function update() {
    if (!isGameRunning) return;

    // Move Snake
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Check Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
        return;
    }

    // Check Self Collision
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) {
            gameOver();
            return;
        }
    }

    snake.unshift(head);

    // Check Food Collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreElement.textContent = highScore;
            localStorage.setItem('neonSnakeHighScore', highScore);
        }
        createExplosion(food.x, food.y, FOOD_COLOR);
        spawnFood();
    } else {
        snake.pop();
    }
}

function draw() {
    // Clear Canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'; // Slight trail effect
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (Optional, low opacity)
    ctx.strokeStyle = '#111';
    for (let i = 0; i < TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
    }

    // Draw Food
    ctx.fillStyle = FOOD_COLOR;
    ctx.shadowBlur = 15;
    ctx.shadowColor = FOOD_COLOR;
    ctx.beginPath();
    ctx.arc(food.x * GRID_SIZE + GRID_SIZE / 2, food.y * GRID_SIZE + GRID_SIZE / 2, GRID_SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Snake
    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? HEAD_COLOR : BODY_COLOR;
        ctx.shadowBlur = index === 0 ? 20 : 0;
        ctx.shadowColor = HEAD_COLOR;
        ctx.fillRect(segment.x * GRID_SIZE + 1, segment.y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2);
        ctx.shadowBlur = 0;
    });

    // Draw Particles
    particles.forEach((particle, index) => {
        particle.update();
        particle.draw();
        if (particle.life <= 0) {
            particles.splice(index, 1);
        }
    });
}

// Animation Loop for rendering (separate from game logic to keep smooth 60fps)
let animationId;
function animate() {
    if (!isGameRunning && particles.length === 0) return;
    draw();
    if (isGameRunning || particles.length > 0) {
        animationId = requestAnimationFrame(animate);
    }
}

function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    score = 0;
    dx = 1;
    dy = 0;
    isGameOver = false;
    isGameRunning = true;
    scoreElement.textContent = score;
    gameOverScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    spawnFood();
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, GAME_SPEED);

    if (animationId) cancelAnimationFrame(animationId);
    animate(); // Start particle animation loop
}

function gameOver() {
    isGameRunning = false;
    isGameOver = true;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
    clearInterval(gameLoop);
}

// Input Handling
document.addEventListener('keydown', (e) => {
    if (!isGameRunning && !isGameOver && startScreen.classList.contains('hidden') === false) {
        initGame(); // Start game on any key press from start screen
        return;
    }

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (dy !== 1) { dx = 0; dy = -1; }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (dy !== -1) { dx = 0; dy = 1; }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (dx !== 1) { dx = -1; dy = 0; }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (dx !== -1) { dx = 1; dy = 0; }
            break;
    }
});

restartBtn.addEventListener('click', initGame);

// Initial Draw
draw();
