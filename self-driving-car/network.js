/**
 * NeuralNetwork - tiny feed-forward brain for the self-driving cars.
 *
 * Inputs: 5 sensor readings (0 = clear, 1 = obstacle touching the car)
 * Hidden: 6 neurons
 * Outputs: forward, left, right, reverse (on/off)
 */
class NeuralNetwork {
    constructor(neuronCounts) {
        this.levels = [];
        for (let i = 0; i < neuronCounts.length - 1; i++) {
            this.levels.push(new Level(neuronCounts[i], neuronCounts[i + 1]));
        }

        // Give untrained cars a tendency to drive forward instead of sitting still.
        const outputs = this.levels[this.levels.length - 1];
        outputs.biases[0] = -0.55; // forward
        outputs.biases[3] = 0.65;  // reverse
    }

    static feedForward(givenInputs, network) {
        let outputs = Level.feedForward(givenInputs, network.levels[0]);
        for (let i = 1; i < network.levels.length; i++) {
            outputs = Level.feedForward(outputs, network.levels[i]);
        }
        return outputs;
    }

    static mutate(network, amount = 1) {
        network.levels.forEach((level) => {
            for (let i = 0; i < level.biases.length; i++) {
                level.biases[i] = lerp(level.biases[i], Math.random() * 2 - 1, amount);
            }
            for (let i = 0; i < level.weights.length; i++) {
                for (let j = 0; j < level.weights[i].length; j++) {
                    level.weights[i][j] = lerp(
                        level.weights[i][j],
                        Math.random() * 2 - 1,
                        amount
                    );
                }
            }
        });
    }

    static clone(network) {
        const copy = new NeuralNetwork(
            [network.levels[0].inputs.length].concat(
                network.levels.map((level) => level.outputs.length)
            )
        );
        for (let i = 0; i < network.levels.length; i++) {
            copy.levels[i].biases = network.levels[i].biases.slice();
            copy.levels[i].weights = network.levels[i].weights.map((row) => row.slice());
        }
        return copy;
    }
}

class Level {
    constructor(inputCount, outputCount) {
        this.inputs = new Array(inputCount);
        this.outputs = new Array(outputCount);
        this.biases = new Array(outputCount);
        this.weights = [];
        for (let i = 0; i < inputCount; i++) {
            this.weights[i] = new Array(outputCount);
        }
        Level.#randomize(this);
    }

    static #randomize(level) {
        for (let i = 0; i < level.inputs.length; i++) {
            for (let j = 0; j < level.outputs.length; j++) {
                level.weights[i][j] = Math.random() * 2 - 1;
            }
        }
        for (let i = 0; i < level.biases.length; i++) {
            level.biases[i] = Math.random() * 2 - 1;
        }
    }

    static feedForward(givenInputs, level) {
        for (let i = 0; i < level.inputs.length; i++) {
            level.inputs[i] = givenInputs[i];
        }

        for (let i = 0; i < level.outputs.length; i++) {
            let sum = 0;
            for (let j = 0; j < level.inputs.length; j++) {
                sum += level.inputs[j] * level.weights[j][i];
            }
            // Step activation keeps the driving outputs as on/off controls.
            level.outputs[i] = sum > level.biases[i] ? 1 : 0;
        }

        return level.outputs;
    }
}

function lerp(A, B, t) {
    return A + (B - A) * t;
}
