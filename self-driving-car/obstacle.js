/**
 * Obstacle class - Rectangular obstacles for the car to avoid
 */
class Obstacle {
    /**
     * @param {number} x - Center x position
     * @param {number} y - Center y position
     * @param {number} width - Width of obstacle
     * @param {number} height - Height of obstacle
     * @param {string} color - Fill color
     */
    constructor(x, y, width, height, color = "#e85d4c") {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
    }

    /**
     * Get the four corner points of the obstacle (for ray intersection)
     * @returns {Array} Array of {x, y} corner points
     */
    getBounds() {
        return [
            { x: this.x - this.width / 2, y: this.y - this.height / 2 },
            { x: this.x + this.width / 2, y: this.y - this.height / 2 },
            { x: this.x + this.width / 2, y: this.y + this.height / 2 },
            { x: this.x - this.width / 2, y: this.y + this.height / 2 }
        ];
    }

    /**
     * Draw the obstacle on canvas
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;

        roundRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 8);
        ctx.fillStyle = this.color;
        ctx.fill();

        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }
}

function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
}
