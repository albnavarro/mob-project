import { clamp } from '../utils/animation-utils.js';
import {
    durationWarining,
    syncTimelineLabelWarning,
} from '../utils/warning.js';
import { handleSetUp } from '../../setup.js';
import {
    durationIsValid,
    isPositiveDuration,
    repeatIsValid,
    valueIsBooleanAndReturnDefault,
} from '../utils/tween-action/tween-validation.js';
import { MobCore } from '../../../mob-core/index.js';
import { directionConstant } from '../utils/timeline/timeline-constant.js';
import { fpsLoadedLog } from '../utils/fps-log-inizialization.js';

export default class MobSyncTimeline {
    /**
     * @type {number}
     */
    #duration;

    /**
     * @type {boolean}
     */
    #yoyo;

    /**
     * @type {number}
     */
    #repeat;

    /**
     * @type {import('./type.js').SyncTimelineSequencers[]}
     */
    #sequencers;

    /**
     * @type {number}
     */
    #startTime;

    /**
     * @type {number}
     */
    #timeElapsed;

    /**
     * @type {number}
     */
    #currentTime;

    /**
     * @type {number}
     */
    #pauseTime;

    /**
     * @type {number}
     */
    #timeAtReverse;

    /**
     * @type {number}
     */
    #timeAtReverseBack;

    /**
     * @type {boolean}
     */
    #isReverse;

    /**
     * @type {boolean}
     */
    #startReverse;

    /**
     * @type {boolean}
     */
    #isPlayngReverse;

    /**
     * @type {number}
     */
    #loopCounter;

    /**
     * @type {number}
     */
    #loopIteration;

    /**
     * @type {number}
     */
    #minLoopIteration;

    /**
     * @type {boolean}
     */
    #isStopped;

    /**
     * @type {boolean}
     */
    #skipFirstRender;

    /**
     * @type {boolean}
     */
    #completed;

    /**
     * @type {boolean}
     */
    #fpsIsInLoading;

    /**
     * Id of the last requested start. #startAnimation waits for the fps: if another play* or a stop arrives meanwhile, the superseded start stops and only the last request counts.
     *
     * @type {number}
     */
    #startId;

    /**
     * @type {boolean}
     */
    #isInPause;

    /**
     * @type {number}
     */
    #callbackId;

    /**
     * @type {import('./type.js').SyncTimelineEvent<{
     *     direction: import('../utils/timeline/type.js').DirectionType;
     *     loop: number;
     * }>[]}
     */
    #callbackLoop;

    /**
     * @type {import('./type.js').SyncTimelineEvent<void>[]}
     */
    #callbackComplete;

    /**
     * @type {import('./type.js').SyncTimelineEvent<{
     *     time: number;
     *     direction: import('../utils/timeline/type.js').DirectionType;
     * }>[]}
     */
    #callbackOnUpdate;

    /**
     * @type{((value:any) => void)|undefined}
     */
    #currentResolve;

    /**
     * @type{((value:any) => void)|undefined}
     */
    #currentReject;

    /**
     * Reusable object for onUpdate callbacks to avoid per-frame allocations
     *
     * @type {{ time: number; direction: import('../utils/timeline/type.js').DirectionType }}
     */
    #updateData;

    /**
     * Reusable object for onLoopEnd callbacks to avoid per-loop allocations
     *
     * @type {{ direction: import('../utils/timeline/type.js').DirectionType; loop: number }}
     */
    #loopData;

    /**
     * Available methods:
     *
     * ```javascript
     * myTimeline.add();
     * myTimeline.onLoopEnd();
     * myTimeline.onComplete();
     * myTimeline.onUpdate();
     * myTimeline.stop();
     * myTimeline.play();
     * myTimeline.playReverse();
     * myTimeline.playFrom();
     * myTimeline.playFromReverse();
     * myTimeline.reverse();
     * myTimeline.pause();
     * myTimeline.resume();
     * myTimeline.isActive();
     * myTimeline.isPaused();
     * myTimeline.getDirection();
     * myTimeline.getTime();
     * myTimeline.destroy();
     * ```
     *
     * @example
     *     ```javascript
     *     const myTimeline = new HandleSyncTimeline({
     *       duration: [ Number ],
     *       yoyo: [ Boolean ],
     *       repeat: [ Number ]
     *     })
     *
     *
     *     ```;
     *
     * @param {import('./type.js').SyncTimeline} data
     */
    constructor(data = {}) {
        this.#duration = durationIsValid(
            data?.duration,
            handleSetUp.get('syncTimeline').duration
        );
        this.#yoyo = valueIsBooleanAndReturnDefault(
            data?.yoyo,
            'syncTimeline: yoyo',
            false
        );
        this.#repeat = repeatIsValid(data?.repeat);
        this.#sequencers = [];
        this.#startTime = 0;
        this.#timeElapsed = 0;
        this.#currentTime = 0;
        this.#pauseTime = 0;
        this.#timeAtReverse = 0;
        this.#timeAtReverseBack = 0;
        this.#isReverse = false;
        this.#startReverse = false;
        this.#isPlayngReverse = false;
        this.#loopCounter = 0;
        this.#loopIteration = 0;
        this.#minLoopIteration = 10;
        this.#isStopped = true;
        this.#skipFirstRender = false;
        this.#completed = false;
        this.#fpsIsInLoading = false;
        this.#startId = 0;
        this.#isInPause = false;
        this.#callbackId = 0;
        this.#callbackLoop = [];
        this.#callbackComplete = [];
        this.#callbackOnUpdate = [];
        this.#currentResolve = undefined;
        this.#currentReject = undefined;
        this.#updateData = { time: 0, direction: directionConstant.NONE };
        this.#loopData = { direction: directionConstant.NONE, loop: 0 };
    }

    /**
     * @param {number} time
     * @param {number} fps
     */
    #updateTime(time, fps) {
        if (this.#isStopped || this.#fpsIsInLoading) return;

        // If loop anticipate by half frame ( in milliseconds ) next loop so we a have more precise animation.
        // Last loop (repeat 1 included): no threshold, so the last draw lands exactly on duration / 0.
        const frameThreshold =
            !this.#repeat || this.#loopCounter === this.#repeat - 1
                ? 0
                : 1000 / fps / 2;

        if (this.#isInPause) {
            this.#pauseTime =
                time -
                this.#startTime -
                this.#timeElapsed -
                this.#timeAtReverseBack;
        }

        this.#timeElapsed = Math.trunc(
            time - this.#startTime - this.#pauseTime - this.#timeAtReverseBack
        );

        const partial = this.#isReverse
            ? this.#timeAtReverse - (this.#timeElapsed - this.#timeAtReverse)
            : this.#timeElapsed;

        const direction = this.getDirection();

        if (!this.#isInPause) {
            this.#currentTime = clamp(partial, 0, this.#duration);

            // When come from playReverse skip first frame because is 0
            if (!this.#skipFirstRender) {
                for (const item of this.#sequencers) {
                    item.draw({
                        partial: this.#currentTime,
                        isLastDraw: false,
                        useFrame: true,
                        direction,
                    });
                }

                /*
                 * Fire callbackOnUpdate
                 */
                this.#updateData.time = this.#currentTime;
                this.#updateData.direction = direction;
                for (const { cb } of this.#callbackOnUpdate) {
                    cb(this.#updateData);
                }
            }
        }

        this.#skipFirstRender = false;
        this.#loopIteration++;

        /**
         * Loop control Check if end of time has been achieved
         */
        if (
            partial <= this.#duration - frameThreshold &&
            partial >= 0 + frameThreshold &&
            !this.#isStopped
        ) {
            this.#completed = false;
            this.#goToNextFrame();
            return;
        }

        // Reset sequancer callback add function state
        this.#resetSequencerLastValue();

        /*
         * Start revere animation
         * In start reverse the first framme jump directly here
         **/
        if (this.#startReverse) {
            this.#isReverse = true;
            this.#timeAtReverse = 0;
            this.#timeAtReverseBack = 0;
            this.#startReverse = false;
            this.#goToNextFrame();
            return;
        }

        /*
         * Store direction value before chengee during nextFrame
         * (already cached at start of function)
         **/
        MobCore.useNextFrame(() => {
            /*
             *
             * Prevent multiple fire of complete event
             * Send direction BACKWARD || FORWARD as argument
             * If loop is too fast consider end of loop invalid
             * Prevent error from cycle that start from end
             * in reverse mode
             **/
            if (!(
                !this.#fpsIsInLoading &&
                !this.#completed &&
                this.#loopIteration > this.#minLoopIteration
            )) {
                return;
            }

            this.#completed = true;
            this.#loopCounter++;
            // this callback is fired after a frame so
            // check end timeline use the right value not reset
            this.#loopIteration = 0;
            this.#loopData.direction = direction;
            this.#loopData.loop = this.#loopCounter;
            for (const { cb } of this.#callbackLoop) cb(this.#loopData);
        });

        /**
         * Timelinee is ended, no repeat or loop max iteration is reached
         */
        if (
            !this.#repeat ||
            (this.#loopCounter === this.#repeat - 1 &&
                this.#loopIteration > this.#minLoopIteration)
        ) {
            // Fire callbackLoop onStop of each sequencr
            // Prevent async problem, endTime back to start, so store the value
            const endTime = this.#currentTime;
            for (const item of this.#sequencers) {
                item.draw({
                    partial: endTime,
                    isLastDraw: true,
                    useFrame: true,
                    direction,
                });
            }

            this.#isStopped = true;
            this.#resetTime();
            this.#startTime = time;
            if (this.#isReverse) this.#isReverse = false;

            // Fire last callback on Complete
            for (const { cb } of this.#callbackComplete) cb();
            if (this.#currentResolve) this.#currentResolve(true);
            return;
        }

        /**
         * In yoyo mode time line have to reverst at the end of cycle
         */
        if (this.#yoyo) {
            this.reverse();
            this.#goToNextFrame();
            return;
        }

        /**
         * Reverse playing
         */
        if (this.#isPlayngReverse) {
            this.#resetTime();
            this.#startTime = time;
            if (!this.#isReverse)
                this.#isPlayngReverse = !this.#isPlayngReverse;
            this.#timeElapsed = this.#duration;
            this.#currentTime = this.#duration;
            this.#pauseTime = this.#duration;
            this.#goToNextFrame();
            return;
        }

        /**
         * Default playing
         */
        this.#resetTime();
        this.#startTime = time;
        if (this.#isReverse) this.#isPlayngReverse = !this.#isPlayngReverse;
        this.#goToNextFrame();
    }

    /**
     * @returns {void}
     */
    #goToNextFrame() {
        MobCore.useFrame(() => {
            MobCore.useNextTick(({ time, fps }) => {
                // Prevent fire too many raf
                if (!this.#fpsIsInLoading) this.#updateTime(time, fps);
            });
        });
    }

    /**
     * @returns {void}
     */
    #resetTime() {
        this.#timeElapsed = 0;
        this.#pauseTime = 0;
        this.#currentTime = 0;
        this.#timeAtReverse = 0;
        this.#timeAtReverseBack = 0;
    }

    /**
     * @param {string} label
     * @returns {number}
     */
    #getTimeFromLabel(label) {
        const labelObj = this.#sequencers.reduce(
            (
                /** @type {{ name: string; time: number } | undefined} */ previous,
                current
            ) => {
                const currentLabels = current.getLabels();
                const labelsMatched = currentLabels.find(
                    ({ name: currentName }) => currentName === label
                );

                return labelsMatched || previous;
            },
            undefined
        );

        if (!labelObj) {
            syncTimelineLabelWarning(label);
            return 0;
        }

        return labelObj.time;
    }

    /**
     * @param {number} time
     */
    #playFromTime(time = 0) {
        // Reset sequancer callback add function state
        this.#resetSequencerLastValue();
        this.#resetTime();

        /*
         * Set time
         */
        this.#currentTime = time;
        this.#timeAtReverseBack = -this.#currentTime;

        /*
         * Generic prop
         */
        this.#isPlayngReverse = false;
        this.#loopIteration = 0;

        /*
         * Prevent multiple firing
         */
        this.#fpsIsInLoading = true;
        this.#startAnimation(time);
    }

    /**
     * @returns {void}
     */
    #rejectPromise() {
        if (!this.#currentReject) {
            return;
        }

        this.#currentReject(MobCore.ANIMATION_STOP_REJECT);
        this.#currentReject = undefined;
    }

    /**
     * @param {number} time
     * @returns {void}
     */
    #playFromTimeReverse(time = 0) {
        // Reset sequancer callback add function state
        this.#resetSequencerLastValue();

        /*
         * Set time
         */
        this.#timeElapsed = time;
        this.#currentTime = time;
        this.#pauseTime = time;
        this.#timeAtReverse = 0;
        this.#timeAtReverseBack = 0;

        /*
         * Generic prop
         */
        this.#startReverse = true;
        this.#isPlayngReverse = true;
        this.#skipFirstRender = true;
        this.#loopIteration = 0;

        /*
         * Prevent multiple firing
         */
        this.#fpsIsInLoading = true;
        this.#startAnimation(time);
    }

    /**
     * Find label than match the occurrency and return the time
     *
     * @param {number} partial
     * @returns {Promise<any>}
     */
    async #startAnimation(partial) {
        if (this.#repeat === 0) return;
        const startId = ++this.#startId;

        const { averageFPS } = await MobCore.useFps();
        if (startId !== this.#startId) return;

        fpsLoadedLog('sequencer', averageFPS);
        this.#isReverse = false;

        for (const item of this.#sequencers) {
            item.inzializeStagger();
            item.disableStagger();
            item.draw({
                partial,
                isLastDraw: false,
                useFrame: true,
                direction: this.getDirection(),
            });
        }

        MobCore.useFrame(() => {
            MobCore.useNextTick(({ time, fps }) => {
                if (startId !== this.#startId) return;
                this.#startTime = time;
                this.#fpsIsInLoading = false;
                this.#isStopped = false;
                this.#isInPause = false;
                this.#loopCounter = 0;
                this.#updateTime(time, fps);
            });
        });
    }

    /**
     * @returns {void}
     */
    #resetSequencerLastValue() {
        for (const item of this.#sequencers) item.resetLastValue();
    }

    /**
     * Plays the timeline starting from the initial value With useCurrent set to true and with the timeline active, it
     * will reverse the direction from the current value if it is scrolling in reverse, otherwise it will continue in
     * the current direction. With useCurrent set to false (default) the animation will always start from frame 0
     * towards the final value.
     *
     * @type {import('./type.js').SyncTimelinePlay}
     */
    play(props = {}) {
        this.resume();

        const useCurrent = props?.useCurrent;
        if (!useCurrent) this.stop();

        return new Promise((resolve, reject) => {
            this.#rejectPromise();
            this.#currentResolve = resolve;
            this.#currentReject = reject;

            /**
             * If is running and useCurrent is true move from current time value
             */
            if (useCurrent && !this.#isStopped && !this.#isReverse) return;

            if (useCurrent && !this.#isStopped && this.#isReverse) {
                this.reverse();
                return;
            }

            this.#playFromTime();
        });
    }

    /**
     * Plays the timeline forward starting from the specific time or from a label defined in a Handle Sequencer |
     * HandleMasterSequencer instance
     *
     * @example
     *     ```javascript
     *     myTimeline.playFrom(1000).then(() => {
     *          // code
     *     })
     *
     *     myTimeline.playFrom('myLabel').then(() => {
     *          // code
     *     })
     *
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelinePlayFrom} value
     */
    playFrom(value = 0) {
        this.resume();
        this.stop();

        return new Promise((resolve, reject) => {
            const isNumber = MobCore.checkType(Number, value);
            // @ts-ignore
            const labelTime = isNumber ? value : this.#getTimeFromLabel(value);

            this.#rejectPromise();
            this.#currentResolve = resolve;
            this.#currentReject = reject;
            // @ts-ignore
            this.#playFromTime(labelTime);
        });
    }

    /**
     * Plays the timeline backward starting from the specific time or from a label defined in a Handle Sequencer |
     * HandleMasterSequencer instance
     *
     * @example
     *     ```javascript
     *     myTimeline.playFromReverse(1000).then(() => {
     *          // code
     *     })
     *
     *     myTimeline.playFromReverse('myLabel').then(() => {
     *          // code
     *     })
     *
     *
     *
     *     ```;
     *
     * @type {import('./type.js').syncTimelinePlayFromReverse} value
     */
    playFromReverse(value) {
        this.resume();
        this.stop();

        return new Promise((resolve, reject) => {
            const isNumber = MobCore.checkType(Number, value);
            // @ts-ignore
            const labelTime = isNumber ? value : this.#getTimeFromLabel(value);

            this.#rejectPromise();
            this.#currentResolve = resolve;
            this.#currentReject = reject;
            // @ts-ignore
            this.#playFromTimeReverse(labelTime, true);
        });
    }

    /**
     * Plays the timeline starting from the end value With useCurrent set to true and with the timeline active, it will
     * reverse the direction from the current value if it is scrolling in reverse, otherwise it will continue in the
     * current direction. With useCurrent set to false (default) the animation will always start from the final value
     * towards the initial value.
     *
     * @example
     *     ```javascript
     *     myTimeline.playReverse({
     *          useCurrent: true
     *     }).then(() => {
     *          // code
     *     })
     *
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelinePlayReverse}
     */
    playReverse(props = {}) {
        this.resume();

        const useCurrent = props?.useCurrent;
        if (!useCurrent) this.stop();

        return new Promise((resolve, reject) => {
            this.#rejectPromise();
            this.#currentResolve = resolve;
            this.#currentReject = reject;

            /**
             * If is running and useCurrent is true move from current time value
             */
            if (useCurrent && !this.#isStopped && this.#isReverse) return;
            if (useCurrent && !this.#isStopped && !this.#isReverse) {
                this.reverse();
                return;
            }

            // @ts-ignore
            this.#playFromTimeReverse(this.#duration, true);
        });
    }

    /**
     * @type {import('./type.js').SyncTimelinePause}
     */
    pause({ freezeCache = true } = {}) {
        if (this.#isStopped || this.#isInPause || this.#fpsIsInLoading) return;

        this.#isStopped = false;
        this.#isInPause = true;

        if (!freezeCache) {
            return;
        }

        for (const item of this.#sequencers) {
            item.freezeCachedId();
        }
    }

    /**
     * @type {import('./type.js').SyncTimelineResume}
     */
    resume({ unFreezeCache = true } = {}) {
        if (this.#isStopped || !this.#isInPause || this.#fpsIsInLoading) return;

        this.#isInPause = false;

        if (!unFreezeCache) {
            return;
        }

        for (const item of this.#sequencers) {
            item.unFreezeCachedId();
        }
    }

    /**
     * @type {import('./type.js').SyncTimelineReverse}
     */
    reverse() {
        if (this.#isInPause) this.resume();
        if (this.#isStopped || this.#fpsIsInLoading) return;

        // Reset sequancer callback add function state
        this.#resetSequencerLastValue();
        this.#isReverse = !this.#isReverse;
        if (this.#isReverse) {
            this.#timeAtReverse = this.#timeElapsed;
        } else {
            this.#timeAtReverseBack += this.#timeElapsed - this.#currentTime;
        }
    }

    /**
     * @type {import('./type.js').SyncTimelineStop}
     * @returns {void}
     */
    stop({ clearCache = true } = {}) {
        /**
         * In case timeline is in pause reset pause status.
         */
        this.resume();
        this.#isStopped = true;
        this.#rejectPromise();

        /**
         * Cancel a start still waiting for the fps (play* in the same tick).
         */
        this.#startId++;
        this.#fpsIsInLoading = false;

        if (clearCache) {
            for (const item of this.#sequencers) {
                item.cleanCachedId();
            }
            return;
        }

        /**
         * Con lo stagger il render del last frame ( es senza translate3d) va in conflitto con cleanCached Il render
         * parziale viene perso. Utitlizziamo il render onStop solo se clarCahe é diabilitato cosi da far finire in
         * maniera naturale il tween di ogni stagger.
         */

        // Fire callbackLoop onStop of each sequencr
        for (const item of this.#sequencers) {
            item.draw({
                partial: this.#currentTime,
                isLastDraw: true,
                useFrame: true,
                direction: this.getDirection(),
            });
        }
    }

    /**
     * Add the instance of a sequencer | masterSequencer to the timeline
     *
     * @example
     *     ```javascript
     *     myTimeline.add(mySequencer);
     *     myTimeline.add(myMasterSequencer);
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineAdd}
     */
    add(sequencer) {
        sequencer.setStretchFactor(this.#duration);
        this.#sequencers.push(sequencer);

        return this;
    }

    /**
     * Set duration (a number greater than 0, otherwise warning and duration unchanged). The sequencers already added
     * are scaled to the new duration.
     *
     * @type {import('./type.js').SyncTimelineSetDuration}
     */
    setDuration(duration) {
        if (!isPositiveDuration(duration)) {
            durationWarining(duration);
            return this;
        }

        this.#duration = duration;
        for (const sequencer of this.#sequencers) {
            sequencer.setStretchFactor(duration);
        }

        return this;
    }

    /**
     * Return active status
     *
     * @example
     *     ```javascript
     *     const isActive = myTimeline.isActive();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineIsActive}
     */
    isActive() {
        return !this.#isStopped;
    }

    /**
     * Return pause status
     *
     * @example
     *     ```javascript
     *     const isPaused = myTimeline.isPaused();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineIsPaused}
     */
    isPaused() {
        return this.#isInPause;
    }

    /**
     * Return direction forward|backward|none
     *
     * @example
     *     ```javascript
     *     myTimeline.getDirection();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineGetDirection}
     */
    getDirection() {
        if (this.#isStopped) return directionConstant.NONE;

        return this.#isReverse
            ? directionConstant.BACKWARD
            : directionConstant.FORWARD;
    }

    /**
     * Get current time
     *
     * @example
     *     ```javascript
     *     myTimeline.getTime();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineTime}
     */
    getTime() {
        return this.#currentTime;
    }

    /**
     * Callback thrown at the end of each cycle
     *
     * @example
     *     ```javascript
     *     const unsubscribeOnLoopEnd = myTimeline.onLoopEnd(({direction, loop})=>{
     *          /// code
     *     })
     *     unsubscribeOnLoopEnd();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineOnLoopEnd}
     */
    onLoopEnd(cb = () => {}) {
        this.#callbackLoop.push({ cb, id: this.#callbackId });
        const cbId = this.#callbackId;
        this.#callbackId++;

        return () => {
            this.#callbackLoop = this.#callbackLoop.filter(
                (item) => item.id !== cbId
            );
        };
    }

    /**
     * Callback thrown at the end of timeline
     *
     * @example
     *     ```javascript
     *     const unsubscribeOnComplete = myTimeline.onComplete(() => {
     *          /// code
     *     })
     *     unsubscribeOnComplete();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineOnComplete}
     */
    onComplete(cb = () => {}) {
        this.#callbackComplete.push({ cb, id: this.#callbackId });
        const cbId = this.#callbackId;
        this.#callbackId++;

        return () => {
            this.#callbackComplete = this.#callbackComplete.filter(
                (item) => item.id !== cbId
            );
        };
    }

    /**
     * Callback thrown at each frame during the animation
     *
     * @example
     *     ```javascript
     *     const unsubscribeOnUpdate = myTimeline.onUpdate(({direction, time}) => {
     *          /// code
     *     })
     *     unsubscribeOnUpdate();
     *
     *
     *     ```;
     *
     * @type {import('./type.js').SyncTimelineOnUpdate}
     */
    onUpdate(cb = () => {}) {
        this.#callbackOnUpdate.push({ cb, id: this.#callbackId });
        const cbId = this.#callbackId;
        this.#callbackId++;

        return () => {
            this.#callbackOnUpdate = this.#callbackOnUpdate.filter(
                (item) => item.id !== cbId
            );
        };
    }

    /**
     * Destroy timeline and all the sequencer
     */
    destroy() {
        this.stop();
        for (const item of this.#sequencers) item.destroy();
        this.#sequencers = [];
        this.#callbackOnUpdate = [];
        this.#callbackLoop = [];
        this.#callbackComplete = [];
    }
}
