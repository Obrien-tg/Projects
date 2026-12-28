/**
 * Sensor class - Raycasting for obstacle detection
 *
 * Purpose: Gives the car "perception" by casting rays in different directions
 * and detecting distances to obstacles. This is the input for the neural network.
 */
class Sensor {
    /**
     * @param {Car} car - The car this sensor belongs to
     */
    constructor(car) {
        this.car = car;
        this.rayCount = 5;
        this.rayLength = 160;
        this.raySpread = Math.PI / 1.6;

        this.readings = [];
        this.rays = [];
    }

    /**
     * Cast rays and detect intersections with obstacles
     * @param {Obstacle[]} obstacles - Array of obstacles to detect
     */
    update(obstacles) {
        this.#castRays(obstacles);
    }

    /**
     * Cast rays in a spread around the car.
     * Angle 0 points up, matching the car's heading.
     * @private
     */
    #castRays(obstacles) {
        this.readings = [];
        this.rays = [];

        for (let i = 0; i < this.rayCount; i++) {
            const rayAngle = this.#lerp(
                -this.raySpread / 2,
                this.raySpread / 2,
                this.rayCount === 1 ? 0.5 : i / (this.rayCount - 1)
            ) + this.car.angle;

            const start = { x: this.car.x, y: this.car.y };
            const end = {
                x: this.car.x + Math.sin(rayAngle) * this.rayLength,
                y: this.car.y - Math.cos(rayAngle) * this.rayLength
            };

            const reading = this.#getReading(start, end, obstacles);
            this.readings.push(reading);
            this.rays.push({ start, end, reading });
        }
    }

    /**
     * Find the closest intersection point
     * @private
     */
    #getReading(start, end, obstacles) {
        let closest = null;

        for (const obstacle of obstacles) {
            const bounds = obstacle.getBounds();
            for (let j = 0; j < bounds.length; j++) {
                const touch = this.#getIntersection(
                    start,
                    end,
                    bounds[j],
                    bounds[(j + 1) % bounds.length]
                );

                if (!touch) continue;

                if (!closest || touch.offset < closest.offset) {
                    closest = touch;
                }
            }
        }

        return closest ? closest.offset : null;
    }

    /**
     * Line segment intersection math
     * @private
     */
    #getIntersection(A, B, C, D) {
        const tTop = (D.x - C.x) * (A.y - C.y) - (D.y - C.y) * (A.x - C.x);
        const uTop = (C.y - A.y) * (A.x - B.x) - (C.x - A.x) * (A.y - B.y);
        const bottom = (D.y - C.y) * (B.x - A.x) - (D.x - C.x) * (B.y - A.y);

        if (bottom !== 0) {
            const t = tTop / bottom;
            const u = uTop / bottom;

            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
                return {
                    x: this.#lerp(A.x, B.x, t),
                    y: this.#lerp(A.y, B.y, t),
                    offset: t
                };
            }
        }

        return null;
    }

    /**
     * Linear interpolation helper
     * @private
     */
    #lerp(A, B, t) {
        return A + (B - A) * t;
    }

    /**
     * Network inputs: 0 when a ray sees nothing, closer hits nearer to 1.
     * @returns {number[]}
     */
    offsets() {
        return this.readings.map((reading) => (reading == null ? 0 : 1 - reading));
    }

    /**
     * Draw sensor rays on canvas
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        for (let i = 0; i < this.rays.length; i++) {
            const ray = this.rays[i];
            const reading = this.readings[i];

            ctx.beginPath();
            ctx.moveTo(ray.start.x, ray.start.y);

            if (reading != null) {
                const touchX = ray.start.x + (ray.end.x - ray.start.x) * reading;
                const touchY = ray.start.y + (ray.end.y - ray.start.y) * reading;
                ctx.lineTo(touchX, touchY);
                ctx.strokeStyle = "rgba(255, 92, 92, 0.95)";
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(touchX, touchY);
                ctx.lineTo(ray.end.x, ray.end.y);
                ctx.strokeStyle = "rgba(255, 214, 102, 0.28)";
            } else {
                ctx.lineTo(ray.end.x, ray.end.y);
                ctx.strokeStyle = "rgba(255, 214, 102, 0.7)";
            }

            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
}
