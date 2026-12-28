/**
 * Controls class handles keyboard or neural-network input for the car.
 *
 * KEYS cars listen for Arrow keys and WASD.
 * AI cars expose the same flags so the neural network can drive them.
 */
class Controls {
    /**
     * @param {"KEYS"|"AI"} type
     */
    constructor(type = "KEYS") {
        this.forward = false;
        this.left = false;
        this.right = false;
        this.reverse = false;
        this.type = type;

        if (type === "KEYS") {
            this.#addKeyBoardListeners();
        }
    }

    /**
     * Copy network outputs onto the driving flags.
     * @param {number[]} outputs - [forward, left, right, reverse]
     */
    setFromNetwork(outputs) {
        this.forward = Boolean(outputs[0]);
        this.left = Boolean(outputs[1]);
        this.right = Boolean(outputs[2]);
        this.reverse = Boolean(outputs[3]);
    }

    /**
     * @private
     */
    #addKeyBoardListeners() {
        const movementKeys = [
            "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
            "a", "A", "d", "D", "w", "W", "s", "S"
        ];

        window.addEventListener("keydown", (event) => {
            if (movementKeys.includes(event.key)) {
                event.preventDefault();
            }

            switch (event.key) {
                case "ArrowLeft":
                case "a":
                case "A":
                    this.left = true;
                    break;
                case "ArrowRight":
                case "d":
                case "D":
                    this.right = true;
                    break;
                case "ArrowUp":
                case "w":
                case "W":
                    this.forward = true;
                    break;
                case "ArrowDown":
                case "s":
                case "S":
                    this.reverse = true;
                    break;
            }
        });

        window.addEventListener("keyup", (event) => {
            if (movementKeys.includes(event.key)) {
                event.preventDefault();
            }

            switch (event.key) {
                case "ArrowLeft":
                case "a":
                case "A":
                    this.left = false;
                    break;
                case "ArrowRight":
                case "d":
                case "D":
                    this.right = false;
                    break;
                case "ArrowUp":
                case "w":
                case "W":
                    this.forward = false;
                    break;
                case "ArrowDown":
                case "s":
                case "S":
                    this.reverse = false;
                    break;
            }
        });
    }
}
