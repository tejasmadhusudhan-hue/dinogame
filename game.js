// Get the canvas and its 2D rendering context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
// --- Game Configuration & Constants ---
const CONFIG = {
    DINO: {
        WIDTH: 20,
        HEIGHT: 20,
        DUCK_WIDTH: 30,
        DUCK_HEIGHT: 10,
        X_POSITION: 50,
        COLOR: 'green'
    },
    OBSTACLE: {
        LOW: { WIDTH: 25, HEIGHT: 20, COLOR: 'red' },
        HIGH: { WIDTH: 10, HEIGHT: 15, Y_POS: 100, COLOR: 'blue' },
    },
    PHYSICS: {
        GRAVITY: 0.3,
        JUMP_VELOCITY: -7,
        BASE_SPEED: 3,
        SPEED_INCREASE_FACTOR: 0.175,
    },
    GAME: {
        GROUND_Y: canvas.height - 20, // Based on DINO.HEIGHT
        SCORE_SPEED_THRESHOLD: 100,
        MIN_OBSTACLE_SEPARATION: 150 // Minimum pixels between obstacles
    },
    SPAWN_RATES: {
        LOW_OBSTACLE: { MIN_INTERVAL: 60, MAX_INTERVAL: 130, CHANCE: 0.9 },
        HIGH_OBSTACLE: { MIN_INTERVAL: 250, MAX_INTERVAL: 400, CHANCE: 0.4 },
    }
};

// For convenience
const GROUND_Y = CONFIG.GAME.GROUND_Y;

// Game state variables
let dino = {
    x: CONFIG.DINO.X_POSITION,
    y: GROUND_Y,
    vy: 0, // Vertical velocity
    isJumping: false,
    isDucking: false
};
let obstacles = [];
let score = 0;
let gameOver = false;

let gameStarted = false; // To handle the initial welcome screen
let isPaused = false;
// Load high score from browser's localStorage, or default to 0
let highScore = localStorage.getItem('dinoHighScore') || 0;
let frameCount = 0;
// Timers for random obstacle spawning
let nextLowObstacleFrame = 0;
let nextHighObstacleFrame = 0;


// --- Input Handling ---
document.addEventListener('keydown', (e) => {
    const isJumpKey = e.code === 'Space' || e.code === 'KeyW';

    if (!gameStarted && isJumpKey) {
        gameStarted = true;
        return;
    }

    if (gameOver && e.code === 'Space') {
        resetGame();
        return;
    }

    if (e.code === 'KeyP' && !gameOver && gameStarted) {
        isPaused = !isPaused; // Toggle pause state
    }

    // Use 'Space' or 'W' to jump
    if (isJumpKey && !dino.isJumping && !dino.isDucking && !gameOver && !isPaused) {
        dino.isJumping = true;
        dino.vy = CONFIG.PHYSICS.JUMP_VELOCITY;
    }
    // Use 'S' to duck
    if (e.code === 'KeyS' && !dino.isJumping && !gameOver && !isPaused) {
        dino.isDucking = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'KeyS') {
        dino.isDucking = false;
    }
});

// --- Game State Management ---
function resetGame() {
    dino = {
        x: CONFIG.DINO.X_POSITION,
        y: GROUND_Y,
        vy: 0,
        isJumping: false,
        isDucking: false
    };
    obstacles = [];
    score = 0;
    gameOver = false;
    frameCount = 0;
    isPaused = false;
    // Set initial random spawn times
    nextLowObstacleFrame = getNextSpawnTime('LOW_OBSTACLE');
    nextHighObstacleFrame = getNextSpawnTime('HIGH_OBSTACLE');
    // The game loop is already running, so it will just pick up the new state
}

function getNextSpawnTime(obstacleType) {
    const spawnConfig = CONFIG.SPAWN_RATES[obstacleType];
    const interval = Math.random() * (spawnConfig.MAX_INTERVAL - spawnConfig.MIN_INTERVAL) + spawnConfig.MIN_INTERVAL;
    return frameCount + interval;
}


// --- Drawing Functions ---
function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawDino() {
    const groundY = canvas.height - CONFIG.DINO.HEIGHT;
    const pixelSize = 2; // Each "pixel" of our art is 2x2 real pixels
    ctx.fillStyle = CONFIG.DINO.COLOR;

    if (dino.isDucking) {
        // Draw a pixelated ducking T-Rex
        const duckingY = groundY + (CONFIG.DINO.HEIGHT - CONFIG.DINO.DUCK_HEIGHT);
        ctx.fillRect(dino.x, duckingY + pixelSize * 2, pixelSize * 13, pixelSize * 2); // Body
        ctx.fillRect(dino.x + pixelSize * 4, duckingY, pixelSize * 5, pixelSize * 2); // Head
        ctx.fillRect(dino.x + pixelSize * 13, duckingY + pixelSize * 3, pixelSize * 2, pixelSize); // Tail
    } else {
        // Draw a pixelated running T-Rex
        const x = dino.x;
        const y = dino.y;
        // Head
        ctx.fillRect(x + pixelSize * 4, y, pixelSize * 5, pixelSize * 4);
        ctx.fillRect(x + pixelSize * 9, y + pixelSize, pixelSize, pixelSize);
        // Body
        ctx.fillRect(x + pixelSize * 2, y + pixelSize * 4, pixelSize * 6, pixelSize * 3);
        // Legs
        ctx.fillRect(x + pixelSize * 3, y + pixelSize * 7, pixelSize, pixelSize * 3);
        ctx.fillRect(x + pixelSize * 6, y + pixelSize * 7, pixelSize, pixelSize * 3);
        // Tail
        ctx.fillRect(x, y + pixelSize * 5, pixelSize * 2, pixelSize);
        ctx.fillRect(x + pixelSize, y + pixelSize * 6, pixelSize, pixelSize);
    }
}

function drawObstacles() {
    const pixelSize = 2; // Using a consistent pixel size for art
    obstacles.forEach(obs => {
        if (obs.type === 'HIGH') {
            ctx.fillStyle = CONFIG.OBSTACLE.HIGH.COLOR;
            // Draw a pixelated bird
            const x = obs.x;
            const y = CONFIG.OBSTACLE.HIGH.Y_POS;
            ctx.fillRect(x, y + pixelSize, pixelSize * 3, pixelSize); // Left wing
            ctx.fillRect(x + pixelSize, y, pixelSize, pixelSize * 3); // Body
            ctx.fillRect(x + pixelSize * 2, y + pixelSize, pixelSize * 3, pixelSize); // Right wing
        } else {
            ctx.fillStyle = CONFIG.OBSTACLE.LOW.COLOR;
            // Draw low obstacles on the ground
            const groundY = canvas.height - CONFIG.OBSTACLE.LOW.HEIGHT;
            // Draw a pixelated cactus that fits the original hitbox
            const x = obs.x;
            const y = groundY;
            const p = 2.5; // Use a pixel size that fits the 25x20 dimension
            ctx.fillRect(x + p * 3, y, p * 4, p * 8); // Main stalk
            ctx.fillRect(x + p, y + p * 2, p * 2, p * 3); // Left arm
            ctx.fillRect(x + p * 7, y + p * 3, p * 2, p * 3); // Right arm
        }
    });
}

function drawScore() {
    ctx.fillStyle = 'black';
    ctx.font = '20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}  High Score: ${highScore}`, 10, 20);
}

function drawWelcomeScreen() {
    clearCanvas();
    ctx.fillStyle = 'black';
    ctx.font = '22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Welcome to the Dino Run Game', canvas.width / 2, canvas.height / 2 - 30);
    ctx.font = '16px Arial';
    ctx.fillText('Press Space or W to Start', canvas.width / 2, canvas.height / 2);
    ctx.fillText('Press P to Pause/Resume', canvas.width / 2, canvas.height / 2 + 20);
}

// --- Game Logic ---
function update() {
    if (!gameStarted) {
        drawWelcomeScreen();
        requestAnimationFrame(update);
        return;
    }

    if (gameOver) {
        ctx.fillStyle = 'black';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';

        const endMessage = score < 500 ? "You Lost!" : "Well Done!";
        ctx.fillText(endMessage, canvas.width / 2, canvas.height / 2 - 20);

        ctx.font = '16px Arial';
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2 + 10);
        ctx.fillText('Press Space to Restart', canvas.width / 2, canvas.height / 2 + 40);
        requestAnimationFrame(update); // Keep the loop running to listen for restart
        return;
    }

    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Paused', canvas.width / 2, canvas.height / 2);
        requestAnimationFrame(update);
        return;
    }

    clearCanvas();

    // Update and draw dino
    if (dino.isJumping) {
        dino.y += dino.vy;
        dino.vy += CONFIG.PHYSICS.GRAVITY;
        if (dino.y >= GROUND_Y) {
            dino.y = GROUND_Y;
            dino.isJumping = false;
        }
    }
    drawDino();

    // Generate and move obstacles
    frameCount++;
    const lastObstacle = obstacles[obstacles.length - 1];
    const canSpawn = !lastObstacle || (canvas.width - lastObstacle.x) >= CONFIG.GAME.MIN_OBSTACLE_SEPARATION;

    // Generate low obstacles (for jumping)
    if (frameCount >= nextLowObstacleFrame) {
        if (canSpawn && Math.random() < CONFIG.SPAWN_RATES.LOW_OBSTACLE.CHANCE) {
            obstacles.push({ x: canvas.width, type: 'LOW' });
        }
        nextLowObstacleFrame = getNextSpawnTime('LOW_OBSTACLE');
    }
    // Generate high obstacles (for ducking) less frequently
    if (frameCount >= nextHighObstacleFrame) {
        if (canSpawn && Math.random() < CONFIG.SPAWN_RATES.HIGH_OBSTACLE.CHANCE) {
            obstacles.push({ x: canvas.width, type: 'HIGH' });
        }
        nextHighObstacleFrame = getNextSpawnTime('HIGH_OBSTACLE');
    }

    // Calculate current game speed based on score
    // Speed increases by 30% of the base speed for every 100 points
    const speedMultiplier = 1 + Math.floor(score / CONFIG.GAME.SCORE_SPEED_THRESHOLD) * CONFIG.PHYSICS.SPEED_INCREASE_FACTOR;
    const currentSpeed = CONFIG.PHYSICS.BASE_SPEED * speedMultiplier;

    obstacles.forEach(obs => {
        obs.x -= currentSpeed; // Move obstacle left
    });
    obstacles = obstacles.filter(obs => obs.x + Math.max(CONFIG.OBSTACLE.LOW.WIDTH, CONFIG.OBSTACLE.HIGH.WIDTH) > 0); // Remove off-screen obstacles
    drawObstacles();

    // Collision detection
    const dinoHeight = dino.isDucking ? CONFIG.DINO.DUCK_HEIGHT : CONFIG.DINO.HEIGHT;
    const dinoWidth = dino.isDucking ? CONFIG.DINO.DUCK_WIDTH : CONFIG.DINO.WIDTH;
    const dinoY = dino.isDucking ? GROUND_Y + (CONFIG.DINO.HEIGHT - CONFIG.DINO.DUCK_HEIGHT) : dino.y;

    for (let obs of obstacles) {
        if (obs.type === 'HIGH') {
            // Collision logic for high obstacles
            if (dino.x < obs.x + CONFIG.OBSTACLE.HIGH.WIDTH &&
                dino.x + dinoWidth > obs.x &&
                dinoY < CONFIG.OBSTACLE.HIGH.Y_POS + CONFIG.OBSTACLE.HIGH.HEIGHT &&
                dinoY + dinoHeight > CONFIG.OBSTACLE.HIGH.Y_POS) {
                // On collision, check and set high score before ending the game
                if (score > highScore) {
                    highScore = score;
                    localStorage.setItem('dinoHighScore', highScore);
                }
                gameOver = true;
            }
        } else {
            // Collision logic for low obstacles
            const groundY = canvas.height - CONFIG.OBSTACLE.LOW.HEIGHT;
            if (dino.x < obs.x + CONFIG.OBSTACLE.LOW.WIDTH &&
                dino.x + dinoWidth > obs.x &&
                dinoY < groundY + CONFIG.OBSTACLE.LOW.HEIGHT &&
                dinoY + dinoHeight > groundY) {
                // On collision, check and set high score before ending the game
                if (score > highScore) {
                    highScore = score;
                    localStorage.setItem('dinoHighScore', highScore);
                }
                gameOver = true;
            }
        }
    }

    // Increment score every 5 frames instead of every frame
    if (frameCount % 5 === 0) {
        score++;
    }
    drawScore();

    requestAnimationFrame(update); // The browser's game loop
}

// Start the game loop
nextLowObstacleFrame = getNextSpawnTime('LOW_OBSTACLE');
nextHighObstacleFrame = getNextSpawnTime('HIGH_OBSTACLE');
update();
