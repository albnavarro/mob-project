import { eventStore } from '../event-store.js';

/**
 * @type {Map<number, import('./type.js').HandleFrameCallbak[]>}
 */
const indexCallbackMap = new Map();

/**
 * Last frame whose callbacks have been fired, -1 when the frame counter starts again from 0.
 *
 * While `currentFrame` is still this frame (handleFrameIndex / handleCache phase of the same render) a callback added
 * for it would get a key already fired and never reached again: it would stay in the map and keep the loop running.
 *
 * @type {number}
 */
let firedFrame = -1;

/**
 * Frame counter starts again from 0 (loop stopped or frame limit reached).
 *
 * @returns {void}
 */
const resetFiredFrame = () => {
    firedFrame = -1;
};

/**
 * Update each callback's frame when handleFrame resets its index to avoid too large numbers>
 *
 * @param {number} currentFrameLimit
 */
const updateKeys = (currentFrameLimit) => {
    const oldMapToArray = indexCallbackMap.entries().toArray();
    indexCallbackMap.clear();

    for (const [index, value] of oldMapToArray) {
        indexCallbackMap.set(index - currentFrameLimit, value);
    }

    resetFiredFrame();
};

/**
 * Fire callback
 *
 * @example
 *     ```javascript
 *     handleFrameIndex.fire(({ currentFrame, fps,  time });      *
 *     ```;
 *
 * @param {Object} obj
 * @param {number} obj.currentFrame
 * @param {number} obj.time
 * @param {number} obj.fps
 * @returns {void}
 */
const fire = ({ currentFrame, time, fps }) => {
    firedFrame = currentFrame;

    /**
     * Get arrays of callback related to the current currentFrame indexCb is a 'global' variables instead constant to
     * reduce garbage collector
     */
    const callabacks = indexCallbackMap.get(currentFrame) ?? [];
    if (!callabacks || callabacks.length === 0) return;

    for (const item of callabacks) item({ time, fps });
    indexCallbackMap.delete(currentFrame);
};

/**
 * Add callback to a specific frame.
 *
 * @memberof module:handleFrameIndex
 * @example
 *     ```javascript
 *     handleFrameIndex.add(({ fps,  time }) => {
 *         // code ...
 *     }, 5);
 *
 *     ```;
 *
 * @param {import('./type.js').HandleFrameCallbak} callback - Callback function
 * @param {number} index
 */
const add = (callback, index) => {
    const currentFrame = eventStore.getProp('currentFrame');

    /**
     * Current frame already fired (added by a handleFrameIndex / handleCache callback): run at the next frame.
     */
    const minIndex = currentFrame === firedFrame ? 1 : 0;
    const indexSanitize = Math.max(index, minIndex);

    /**
     * @type {number}
     */
    const frameIndex = indexSanitize + currentFrame;

    /**
     * Add callback to array related to specific index idf exxist or create in a bigger set of callaback
     */
    const callabacks = indexCallbackMap.get(frameIndex) ?? [];
    indexCallbackMap.set(frameIndex, [...callabacks, callback]);
    eventStore.emit('requestFrame');
};

/**
 * Get callback array length
 *
 * @returns {number}
 */
const getAmountOfFrameToFire = () => {
    return indexCallbackMap.size;
};

/**
 * Execute a callback at a specific frame.
 */
export const handleFrameIndex = (() => {
    return {
        add,
        fire,
        updateKeys,
        getAmountOfFrameToFire,
        resetFiredFrame,
    };
})();
