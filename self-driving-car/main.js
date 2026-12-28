/**
 * main.js - Self-driving car simulation
 *
 * A population of cars uses ray sensors and neural networks to drive up a
 * road. After each generation the best brain is kept and mutated.
 */

const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d");

const hud = {
    generation: document.getElementById("generation"),
    alive: document.getElementById("alive"),
    best: document.getElementById("best"),
    status: document.getElementById("status")
};

const CAR_COUNT = 60;
const MUTATION_RATE = 0.18;
const GENERATION_FRAMES = 60 * 10;
const STALL_FRAMES = 60 * 3;
const CAR_COLORS = ["#5eead4", "#60a5fa", "#f472b6", "#fbbf24", "#a78bfa", "#fb7185"];

let road = null;
let obstacles = [];
let cars = [];
let generation = 1;
let frame = 0;
let stallFrames = 0;
let lastProgress = 0;
let bestBrain = null;
let bestFitness = 0;
let generationBest = 0;
let cameraY = 0;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    buildWorld();
}

function buildWorld() {
    const roadWidth = Math.min(460, canvas.width * 0.46);
    const roadLeft = (canvas.width - roadWidth) / 2;
    const roadRight = roadLeft + roadWidth;
    const startY = canvas.height - 90;

    road = { left: roadLeft, right: roadRight, width: roadWidth, startY };

    const wallThickness = 28;
    obstacles = [
        new Obstacle(roadLeft - wallThickness / 2, 0, wallThickness, canvas.height * 40, "#334155"),
        new Obstacle(roadRight + wallThickness / 2, 0, wallThickness, canvas.height * 40, "#334155")
    ];

    const palette = ["#fb7185", "#f59e0b", "#38bdf8", "#c084fc", "#34d399", "#f97316"];
    const lanes = [roadLeft + 80, canvas.width / 2, roadRight - 80];
    for (let i = 0; i < 10; i++) {
        const lane = lanes[i % lanes.length];
        const y = startY - 220 - i * 210;
        const w = 54 + (i % 3) * 16;
        const h = 42 + (i % 2) * 18;
        obstacles.push(new Obstacle(lane + ((i % 2) * 24 - 12), y, w, h, palette[i % palette.length]));
    }

    spawnGeneration(startY);
}

function spawnGeneration(startY) {
    cars = [];
    for (let i = 0; i < CAR_COUNT; i++) {
        const car = new Car(
            canvas.width / 2,
            startY,
            28,
            48,
            "AI",
            CAR_COLORS[i % CAR_COLORS.length]
        );
        if (bestBrain) {
            car.brain = NeuralNetwork.clone(bestBrain);
            if (i > 0) {
                NeuralNetwork.mutate(car.brain, MUTATION_RATE);
            }
        }
        cars.push(car);
    }
    frame = 0;
    stallFrames = 0;
    lastProgress = 0;
    generationBest = 0;
    cameraY = 0;
}

function nextGeneration() {
    cars.sort((a, b) => b.fitness - a.fitness);
    bestBrain = NeuralNetwork.clone(cars[0].brain);
    bestFitness = Math.max(bestFitness, cars[0].fitness);
    generation += 1;
    spawnGeneration(road.startY);
}

function bestCar() {
    const alive = cars.filter((car) => !car.damaged);
    const pool = alive.length ? alive : cars;
    return pool.reduce((best, car) => {
        if (!best || car.fitness > best.fitness) return car;
        return best;
    }, null);
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#0f172a");
    sky.addColorStop(1, "#1e293b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, road.left - 18, canvas.height);
    ctx.fillRect(road.right + 18, 0, canvas.width - road.right - 18, canvas.height);

    ctx.fillStyle = "#166534";
    for (let y = -((cameraY * 0.4) % 40); y < canvas.height; y += 40) {
        ctx.fillRect(12, y, 18, 10);
        ctx.fillRect(canvas.width - 30, y + 16, 18, 10);
    }
}

function drawRoad() {
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(road.left, 0, road.width, canvas.height);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(road.left, 0, 6, canvas.height);
    ctx.fillRect(road.right - 6, 0, 6, canvas.height);

    ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 22]);
    ctx.lineDashOffset = cameraY;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawNetwork(brain) {
    if (!brain) return;

    const panelX = canvas.width - 250;
    const panelY = 92;
    const panelW = 226;
    const panelH = 250;

    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    roundRect(ctx, panelX, panelY, panelW, panelH, 14);
    ctx.fill();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 13px Segoe UI, sans-serif";
    ctx.fillText("Best brain", panelX + 16, panelY + 22);

    const layers = [
        brain.levels[0].inputs,
        brain.levels[0].outputs,
        brain.levels[1].outputs
    ];
    const xs = [panelX + 36, panelX + 112, panelX + 188];

    for (let l = 0; l < brain.levels.length; l++) {
        const level = brain.levels[l];
        for (let i = 0; i < level.inputs.length; i++) {
            for (let j = 0; j < level.outputs.length; j++) {
                const weight = level.weights[i][j];
                ctx.beginPath();
                ctx.moveTo(xs[l], nodeY(panelY, layers[l].length, i));
                ctx.lineTo(xs[l + 1], nodeY(panelY, layers[l + 1].length, j));
                ctx.strokeStyle = weight > 0
                    ? `rgba(52, 211, 153, ${Math.min(1, Math.abs(weight))})`
                    : `rgba(248, 113, 113, ${Math.min(1, Math.abs(weight))})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }

    for (let l = 0; l < layers.length; l++) {
        for (let i = 0; i < layers[l].length; i++) {
            const value = layers[l][i] || 0;
            ctx.beginPath();
            ctx.arc(xs[l], nodeY(panelY, layers[l].length, i), 8, 0, Math.PI * 2);
            ctx.fillStyle = value > 0.5 ? "#fde68a" : "#334155";
            ctx.fill();
            ctx.strokeStyle = "#94a3b8";
            ctx.stroke();
        }
    }
}

function nodeY(panelY, count, index) {
    const top = panelY + 48;
    const bottom = panelY + 230;
    if (count === 1) return (top + bottom) / 2;
    return top + ((bottom - top) * index) / (count - 1);
}

function updateHud() {
    const alive = cars.filter((car) => !car.damaged).length;
    const leader = bestCar();
    hud.generation.textContent = String(generation);
    hud.alive.textContent = `${alive} / ${cars.length}`;
    hud.best.textContent = Math.round(Math.max(bestFitness, generationBest));
    hud.status.textContent = alive === 0 ? "All cars crashed — evolving" : "Self-driving";
}

function animate() {
    const leader = bestCar();
    if (leader && !leader.damaged) {
        const target = Math.max(0, road.startY - leader.y - canvas.height * 0.55);
        cameraY += (target - cameraY) * 0.08;
    }

    for (const car of cars) {
        car.update(obstacles);
    }

    frame += 1;
    const progress = cars.reduce((max, car) => Math.max(max, car.fitness), 0);
    generationBest = Math.max(generationBest, progress);
    if (progress > lastProgress + 8) {
        lastProgress = progress;
        stallFrames = 0;
    } else {
        stallFrames += 1;
    }
    const alive = cars.some((car) => !car.damaged);
    if (!alive || frame >= GENERATION_FRAMES || stallFrames >= STALL_FRAMES) {
        nextGeneration();
    }

    drawBackground();
    drawRoad();

    ctx.save();
    ctx.translate(0, cameraY);
    for (const obstacle of obstacles) {
        if (obstacle.color === "#334155") continue;
        obstacle.draw(ctx);
    }

    const currentBest = bestCar();
    for (const car of cars) {
        if (car !== currentBest) {
            car.draw(ctx, false);
        }
    }
    if (currentBest) {
        currentBest.sensor.draw(ctx);
        currentBest.draw(ctx, true);
    }
    ctx.restore();

    if (canvas.width > 1100) {
        drawNetwork(currentBest ? currentBest.brain : bestBrain);
    }
    updateHud();
    requestAnimationFrame(animate);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
animate();
