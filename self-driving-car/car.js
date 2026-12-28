/**
 * Car class represents a car entity in the simulation.
 */
class Car {
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} width
     * @param {number} height
     * @param {"KEYS"|"AI"} controlType
     * @param {string} color
     */
    constructor(x, y, width, height, controlType = "AI", color = "#3dd6c6") {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;

        this.speed = 0;
        this.angle = 0;
        this.acceleration = 0.22;
        this.maxSpeed = 3.4;
        this.maxReverseSpeed = -1.8;
        this.friction = 0.04;

        this.controls = new Controls(controlType);
        this.sensor = new Sensor(this);
        this.brain = controlType === "AI" ? new NeuralNetwork([5, 6, 4]) : null;

        this.damaged = false;
        this.fitness = 0;
        this.startY = y;
    }

    /**
     * @param {Obstacle[]} obstacles
     */
    update(obstacles) {
        if (this.damaged) {
            this.speed = 0;
            return;
        }

        this.sensor.update(obstacles);

        if (this.brain) {
            const outputs = NeuralNetwork.feedForward(this.sensor.offsets(), this.brain);
            this.controls.setFromNetwork(outputs);
        }

        if (this.controls.forward) {
            this.speed += this.acceleration;
        }
        if (this.controls.reverse) {
            this.speed -= this.acceleration;
        }

        if (this.speed > 0) {
            this.speed -= this.friction;
            if (this.speed < 0) this.speed = 0;
        } else if (this.speed < 0) {
            this.speed += this.friction;
            if (this.speed > 0) this.speed = 0;
        }

        if (this.speed > this.maxSpeed) this.speed = this.maxSpeed;
        if (this.speed < this.maxReverseSpeed) this.speed = this.maxReverseSpeed;

        if (this.speed !== 0) {
            const flip = this.speed < 0 ? -1 : 1;

            if (this.controls.left) {
                this.angle -= 0.035 * flip;
            }
            if (this.controls.right) {
                this.angle += 0.035 * flip;
            }
        }

        this.x += Math.sin(this.angle) * this.speed;
        this.y -= Math.cos(this.angle) * this.speed;

        // Score how far the car has driven up the road. Going backward does not help.
        this.fitness = Math.max(this.fitness, this.startY - this.y);

        if (this.#hitsObstacle(obstacles)) {
            this.damaged = true;
            this.speed = 0;
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} highlight
     */
    draw(ctx, highlight = false) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.globalAlpha = this.damaged ? 0.28 : highlight ? 1 : 0.72;

        ctx.shadowColor = highlight ? "rgba(255, 214, 102, 0.7)" : "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = highlight ? 18 : 8;

        // Wheels
        ctx.fillStyle = "#1b1f24";
        ctx.fillRect(-this.width / 2 - 3, -this.height / 2 + 6, 5, 12);
        ctx.fillRect(this.width / 2 - 2, -this.height / 2 + 6, 5, 12);
        ctx.fillRect(-this.width / 2 - 3, this.height / 2 - 18, 5, 12);
        ctx.fillRect(this.width / 2 - 2, this.height / 2 - 18, 5, 12);

        // Body
        roundRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 7);
        ctx.fillStyle = this.damaged ? "#6b7280" : this.color;
        ctx.fill();

        ctx.shadowColor = "transparent";

        // Cabin glass
        roundRect(ctx, -this.width / 2 + 5, -8, this.width - 10, 16, 4);
        ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
        ctx.fill();

        // Headlights
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(-this.width / 2 + 4, -this.height / 2 + 2, 6, 3);
        ctx.fillRect(this.width / 2 - 10, -this.height / 2 + 2, 6, 3);

        ctx.restore();
    }

    /**
     * @param {Obstacle[]} obstacles
     * @returns {boolean}
     * @private
     */
    #hitsObstacle(obstacles) {
        const corners = this.#corners();
        for (const obstacle of obstacles) {
            if (polygonHitsRect(corners, obstacle)) {
                return true;
            }
        }
        return false;
    }

    /**
     * @returns {{x:number,y:number}[]}
     * @private
     */
    #corners() {
        const hw = this.width / 2;
        const hh = this.height / 2;
        const local = [
            [-hw, -hh],
            [hw, -hh],
            [hw, hh],
            [-hw, hh]
        ];
        return local.map(([lx, ly]) => ({
            x: this.x + lx * Math.cos(this.angle) - ly * Math.sin(this.angle),
            y: this.y + lx * Math.sin(this.angle) + ly * Math.cos(this.angle)
        }));
    }
}

function polygonHitsRect(corners, obstacle) {
    const bounds = obstacle.getBounds();
    for (const corner of corners) {
        if (
            corner.x >= bounds[0].x &&
            corner.x <= bounds[1].x &&
            corner.y >= bounds[0].y &&
            corner.y <= bounds[2].y
        ) {
            return true;
        }
    }

    const obstacleCenter = { x: obstacle.x, y: obstacle.y };
    if (pointInPolygon(obstacleCenter, corners)) {
        return true;
    }

    for (let i = 0; i < corners.length; i++) {
        const a = corners[i];
        const b = corners[(i + 1) % corners.length];
        for (let j = 0; j < bounds.length; j++) {
            const c = bounds[j];
            const d = bounds[(j + 1) % bounds.length];
            if (segmentsIntersect(a, b, c, d)) {
                return true;
            }
        }
    }
    return false;
}

function pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i].x;
        const yi = polygon[i].y;
        const xj = polygon[j].x;
        const yj = polygon[j].y;
        const intersect =
            yi > point.y !== yj > point.y &&
            point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 0.0) + xi;
        if (intersect) inside = !inside;
    }
    return inside;
}

function segmentsIntersect(A, B, C, D) {
    const bottom = (D.y - C.y) * (B.x - A.x) - (D.x - C.x) * (B.y - A.y);
    if (bottom === 0) return false;
    const tTop = (D.x - C.x) * (A.y - C.y) - (D.y - C.y) * (A.x - C.x);
    const uTop = (C.y - A.y) * (A.x - B.x) - (C.x - A.x) * (A.y - B.y);
    const t = tTop / bottom;
    const u = uTop / bottom;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
