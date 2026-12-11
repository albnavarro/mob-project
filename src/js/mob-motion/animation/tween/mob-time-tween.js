import { compareKeys } from '../utils/animation-utils.js';
import {
    setFromCurrentByTo,
    setFromToByCurrent,
    setReverseValues,
    applyRelative,
    setToValProcessed,
} from '../utils/tween-action/set-values.js';
import { mergeDeep } from '../../utils/merge-deep.js';
import { setStagger } from '../utils/stagger/set-stagger.js';
import { STAGGER_DEFAULT_INDEX_OBJ } from '../utils/stagger/stagger-costant.js';
import {
    getStaggerFromProps,
    getStaggerArray,
} from '../utils/stagger/stagger-utils.js';
import {
    defaultCallbackOnComplete,
    defaultCallback,
} from '../utils/callbacks/default-callback.js';
import {
    updateSubScribers,
    updateSubscribersCache,
} from '../utils/callbacks/set-callback.js';
import {
    parseGoToObject,
    parseGoFromObject,
    parseGoFromToObject,
    parseSetObject,
} from '../utils/tween-action/actions.js';
import { initRaf } from '../utils/init-raf.js';
import {
    compareKeysWarning,
    staggerIsOutOfRangeWarning,
} from '../utils/warning.js';
import { fpsLoadedLog } from '../utils/fps-log-inizialization.js';
import {
    durationIsNumberOrFunctionIsValid,
    easeTweenIsValid,
    easeTweenIsValidGetFunction,
    relativeIsValid,
    valueIsBooleanAndTrue,
} from '../utils/tween-action/tween-validation.js';
import { MobCore } from '../../../mob-core/index.js';
import { shouldInizializzeStagger } from '../utils/stagger/should-inizialize.js';
import { mergeArrayTween } from '../utils/tween-action/merge-array.js';
import {
    getValueObj,
    getValueObjFromNative,
    getValueObjToNative,
} from '../utils/tween-action/get-values.js';
import { tweenGetValueOnDraw } from './get-values-on-draw.js';

export default class MobTimeTween {
    /**
     * @type {Function} This Value lives from user call ( goTo etc..) until next call
     */
    #ease;

    /**
     * @type {number}
     */
    #duration;

    /**
     * @type {boolean}
     */
    #relative;

    /**
     * @type {import('../utils/stagger/type.js').StaggerObject}
     */
    #stagger;

    /**
     * @type {string}
     */
    #uniqueId;

    /**
     * @type {boolean}
     */
    #isRunning;

    /**
     * @type{(() => void)|undefined }
     */
    #currentResolve;

    /**
     * @type{((value:any) => void)|undefined }
     */
    #currentReject;

    /**
     * @type {Promise<void> | undefined}
     */
    #currentPromise;

    /**
     * @type {import('./type.js').TimeTweenStoreData[]}
     */
    #values;

    /**
     * @type {import('./type.js').TimeTweenInitialData[]}
     */
    #initialData;

    /**
     * @type {import('../utils/callbacks/type.js').CallbackDefault}
     */
    #callback;

    /**
     * @type {import('../utils/callbacks/type.js').CallbackCache}
     */
    #callbackCache;

    /**
     * @type {import('../utils/callbacks/type.js').CallbackDefault}
     */
    #callbackOnComplete;

    /**
     * @type {{ validation: () => boolean; callback: () => void }[]}
     */
    #externalValidations;

    /**
     * @type {(() => void)[]}
     */
    #unsubscribeCache;

    /**
     * @type {boolean}
     */
    #pauseStatus;

    /**
     * @type {number}
     */
    #startTime;

    /**
     * Id of the current run. Every start (#startRaf) and every interruption increments it: frame chains and onComplete of a previous run stop by themselves. Needed because a goTo while running restarts the tween without closing the Promise.
     *
     * @type {number}
     */
    #runId;

    /**
     * @type {number}
     */
    #timeElapsed;

    /**
     * @type {number}
     */
    #pauseTime;

    /**
     * @type {boolean}
     */
    #firstRun;

    /**
     * @type {boolean}
     */
    #useStagger;

    /**
     * @type {boolean}
     */
    #staggerIsFreezed;

    /**
     * @type {boolean}
     */
    #fpsInLoading;

    /**
     * This value is the base value merged with new value in custom prop passed form user in goTo etc..
     *
     * @type {import('./type.js').TimeTweenDefault}
     */
    #defaultProps;

    /**
     * @type {import('../utils/stagger/type.js').StaggerFrameIndexObject}
     */
    #slowlestStagger;

    /**
     * @type {import('../utils/stagger/type.js').StaggerFrameIndexObject}
     */
    #fastestStagger;

    /**
     * Available methods:
     *
     * ```javascript
     * myTween.set();
     * myTween.goTo();
     * myTween.goFrom();
     * myTween.goFromTo();
     * myTween.subscribe();
     * myTween.subscribeCache();
     * myTween.onComplete();
     * myTween.updateEase();
     * myTween.getId();
     * myTween.get();
     * myTween.getTo();
     * myTween.getFrom();
     * myTween.getToNativeType();
     * myTween.getFromNativeType();
     * ```
     *
     * @example
     *     ```javascript
     *     const myTween = new HandleTween({
     *       data: Object.<string, number>,
     *       duration: Number,
     *       ease: String,
     *       relative: Boolean
     *       stagger:{
     *          each: Number,
     *          from: Number|String|{x:number,y:number},
     *          grid: {
     *              col: Number,
     *              row: Number,
     *              direction: String
     *          },
     *          waitComplete: Boolean,
     *       },
     *     })
     *
     *
     *     ```;
     *
     * @param {import('./type.js').TimeTweenProps} [data]
     */
    constructor(data) {
        this.#ease = easeTweenIsValidGetFunction(data?.ease);
        this.#duration = durationIsNumberOrFunctionIsValid(data?.duration);
        this.#relative = relativeIsValid(data?.relative, 'tween');
        this.#stagger = getStaggerFromProps(data ?? {});
        this.#uniqueId = MobCore.getUnivoqueId();
        this.#isRunning = false;
        this.#currentResolve = undefined;
        this.#currentReject = undefined;
        this.#currentPromise = undefined;
        this.#values = [];
        this.#initialData = [];
        this.#callback = [];
        this.#callbackCache = [];
        this.#callbackOnComplete = [];
        this.#externalValidations = [];
        this.#unsubscribeCache = [];
        this.#pauseStatus = false;
        this.#startTime = 0;
        this.#runId = 0;
        this.#timeElapsed = 0;
        this.#pauseTime = 0;
        this.#firstRun = true;
        this.#useStagger = true;
        this.#staggerIsFreezed = false;
        this.#fpsInLoading = false;
        this.#defaultProps = {
            duration: this.#duration,
            ease: easeTweenIsValid(data?.ease),
            relative: this.#relative,
            reverse: false,
            immediate: false,
        };
        this.#slowlestStagger = STAGGER_DEFAULT_INDEX_OBJ;
        this.#fastestStagger = STAGGER_DEFAULT_INDEX_OBJ;

        const props = data?.data;
        if (props) this.setData(props);
    }

    /**
     * @param {number} time
     * @param {number} runId
     * @returns {void}
     */
    #draw(time, runId) {
        this.#isRunning = true;

        if (this.#pauseStatus) {
            this.#pauseTime = time - this.#startTime - this.#timeElapsed;
        }

        this.#timeElapsed = time - this.#startTime - this.#pauseTime;

        if (Math.round(this.#timeElapsed) >= this.#duration) {
            this.#timeElapsed = this.#duration;
        }

        this.#values = tweenGetValueOnDraw({
            values: this.#values,
            timeElapsed: this.#timeElapsed,
            duration: this.#duration,
            ease: this.#ease,
        });

        const isSettled = Math.round(this.#timeElapsed) === this.#duration;

        // Prepare an obj to pass to the callback
        const callbackObject = getValueObj(this.#values, 'currentValue');

        if (!this.#pauseStatus) {
            defaultCallback({
                stagger: this.#stagger,
                callback: this.#callback,
                callbackCache: this.#callbackCache,
                callbackObject: callbackObject,
                useStagger: this.#useStagger,
            });
        }

        if (isSettled) {
            const onComplete = () => {
                /**
                 * With stagger onComplete fires some frames later: if the tween was restarted or stopped meanwhile, the new run must not be touched.
                 */
                if (runId !== this.#runId) return;
                /**
                 * End of animation Set fromValue with ended value At the next call fromValue become the start value
                 */
                for (const item of this.#values) {
                    if (!item.shouldUpdate) {
                        continue;
                    }

                    item.toValue = item.currentValue;
                    item.fromValue = item.currentValue;
                }

                /**
                 * On complete
                 */
                const resolve = this.#currentResolve;
                this.#clearPromise();
                resolve?.();

                /**
                 * TODO: should be removed, problem should be fixed.
                 *
                 * - Can happen that with fat pause/resume settled is resolve in pause. In this case consider pause ended.
                 */
                this.#pauseTime = 0;
                this.#pauseStatus = false;

                this.#isRunning = false;
            };

            defaultCallbackOnComplete({
                onComplete,
                callback: this.#callback,
                callbackCache: this.#callbackCache,
                callbackOnComplete: this.#callbackOnComplete,
                callbackObject: callbackObject,
                stagger: this.#stagger,
                slowlestStagger: this.#slowlestStagger,
                fastestStagger: this.#fastestStagger,
                useStagger: this.#useStagger,
            });

            return;
        }

        MobCore.useFrame(() => {
            MobCore.useNextTick(({ time }) => {
                if (this.#isRunning && runId === this.#runId)
                    this.#draw(time, runId);
            });
        });
    }

    /**
     * @param {number} time Current global time
     * @param {number} runId
     * @returns {void}
     */
    #onReuqestAnim(time, runId) {
        if (runId !== this.#runId) return;
        this.#startTime = time;
        this.#draw(time, runId);
    }

    /**
     * Inzialize stagger array
     *
     * @returns {Promise<any>}
     */
    async #inzializeStagger() {
        /**
         * First time il there is a stagger load fps then go next step next time no need to calculate stagger and jump
         * directly next step
         */
        if (
            shouldInizializzeStagger(
                this.#stagger.each,
                this.#firstRun,
                this.#callbackCache,
                this.#callback
            )
        ) {
            const { averageFPS } = await MobCore.useFps();

            fpsLoadedLog('tween', averageFPS);
            const cb = getStaggerArray(this.#callbackCache, this.#callback);

            if (this.#stagger.grid.col > cb.length) {
                staggerIsOutOfRangeWarning(cb.length);
                this.#firstRun = false;
                return;
            }

            const {
                staggerArray,
                staggerArrayOnComplete,
                fastestStagger,
                slowlestStagger,
            } = setStagger({
                arrayDefault: cb,
                arrayOnStop: this.#callbackOnComplete,
                stagger: this.#stagger,
                slowlestStagger: this.#slowlestStagger,
                fastestStagger: this.#fastestStagger,
            });

            if (this.#callbackCache.length > this.#callback.length) {
                this.#callbackCache =
                    /** @type {import('../utils/callbacks/type.js').CallbackCache} */ (
                        staggerArray
                    );
            } else {
                this.#callback =
                    /** @type {import('../utils/callbacks/type.js').CallbackDefault} */ (
                        staggerArray
                    );
            }

            this.#callbackOnComplete = staggerArrayOnComplete;
            this.#slowlestStagger = slowlestStagger;
            this.#fastestStagger = fastestStagger;
            this.#firstRun = false;
        }

        return { ready: true };
    }

    /**
     * @param {() => void} resolve
     * @param {(value: any) => void} reject
     * @returns {Promise<any>}
     */
    async #startRaf(resolve, reject) {
        /**
         * Save resolve/reject before the fps-loading check: a second call in the same tick (goTo, set, …) restarts
         * the tween while the first #startRaf is still awaiting the fps. That pending start then runs the animation
         * (with the merged values) and resolves the running promise.
         */
        this.#currentResolve = resolve;
        this.#currentReject = reject;
        if (this.#fpsInLoading) return;

        if (this.#firstRun) {
            this.#fpsInLoading = true;
            await this.#inzializeStagger();
            this.#fpsInLoading = false;

            /**
             * While waiting for the fps the run was closed (stop, destroy, immediate) and no new call opened another
             * one: do not start.
             */
            if (!this.#currentPromise) return;
        }

        /**
         * - Check if tween should run.
         * - External toll like async-timeline should use this method for avoid a tween that should be in pause run
         *   accidentally.
         */
        const runId = ++this.#runId;
        initRaf({
            validationFunction: this.#externalValidations,
            defaultRafInit: (time) => this.#onReuqestAnim(time, runId),
        });
    }

    /**
     * Update from value with current value
     *
     * @returns {void}
     */
    #updateDataWhileRunning() {
        for (const item of this.#values) {
            if (item.shouldUpdate) {
                item.fromValue = item.currentValue;
            }
        }
    }

    /**
     * Merge special props with default props
     *
     * @type {import('./type.js').TimeTweenMergeProps}
     */
    #mergeProps(props) {
        const newProps = { ...this.#defaultProps, ...props };
        const { ease, duration, relative } = newProps;
        this.#ease = easeTweenIsValidGetFunction(ease);
        this.#relative = relativeIsValid(relative, 'tween');
        this.#duration = durationIsNumberOrFunctionIsValid(duration);
        return newProps;
    }

    /**
     * @type {import('../../utils/type.js').DoAction<import('./type.js').TimeTweenAction>} obj To Values
     */
    #doAction(newObjectParsed, newObjectRaw, specialProps = {}) {
        const { reverse, immediate } = this.#mergeProps(specialProps);

        /**
         * Relative values become absolute before the merge (only the keys of the call).
         */
        this.#values = mergeArrayTween(
            applyRelative(newObjectParsed, this.#values, this.#relative),
            this.#values
        );

        /**
         * Check reverse.
         */
        if (valueIsBooleanAndTrue(reverse, 'reverse'))
            this.#values = setReverseValues(newObjectRaw, this.#values);

        /**
         * Distance to cover.
         */
        this.#values = setToValProcessed(this.#values);

        /**
         * Execute immediate if settled and exit.
         */
        if (valueIsBooleanAndTrue(immediate, 'immediate ')) {
            /**
             * Immediate arrival at the target: the active run ends and its Promise resolves (it is not an explicit stop).
             */
            const resolve = this.#currentResolve;
            this.#interrupt({ updateValues: false });
            this.#updateDataWhileRunning();
            this.#clearPromise();
            this.#values = setFromCurrentByTo(this.#values);
            resolve?.();
            return Promise.resolve();
        }

        /**
         * One Promise per run: the first call creates it. Calls made while the run is active (goTo, goFrom, goFromTo, set) restart the animation from the current value with the new options and return the same Promise, which resolves when the tween comes to rest and is rejected only by an explicit stop.
         */
        const resolve = this.#currentResolve;
        const reject = this.#currentReject;
        if (resolve && reject && this.#currentPromise) {
            this.#startRaf(resolve, reject);
            return this.#currentPromise;
        }

        this.#currentPromise = new Promise((resolve, reject) => {
            this.#startRaf(resolve, reject);
        });

        return this.#currentPromise;
    }

    /**
     * Stop the active run (frames, pause, frozen stagger) without touching the Promise: shared by stop() and by the restart of goTo/goFrom/goFromTo/set.
     *
     * @param {{ updateValues: boolean }} options
     * @returns {void}
     */
    #interrupt({ updateValues }) {
        this.#pauseTime = 0;
        this.#pauseStatus = false;
        if (updateValues) this.#values = setFromToByCurrent(this.#values);
        this.unFreezeStagger();
        this.#isRunning = false;
        this.#runId++;
    }

    /**
     * @returns {void}
     */
    #clearPromise() {
        this.#currentPromise = undefined;
        this.#currentReject = undefined;
        this.#currentResolve = undefined;
    }

    /**
     * AsyncTimeline utils.
     *
     * - We perform a Promise.reject() of the tween. We are sure that the tween can start with a new promise to resolve.
     *   If in a Promise.race(), a tween continues because it is slower and risks not resolving its promise, we force
     *   manual cleanup. Importantly, this must not happen when the tween is paused—forcing the this.#isRunning
     *   parameter could interfere with the pause mechanism.
     *
     * @returns {void}
     */
    clearCurretPromise() {
        if (this.#pauseStatus) {
            return;
        }

        const reject = this.#currentReject;
        this.#clearPromise();
        this.#isRunning = false;
        this.#runId++;
        reject?.(MobCore.ANIMATION_STOP_REJECT);
    }

    /**
     * @type {import('./type.js').TimeTweenStop}
     */
    stop({ clearCache = true, updateValues = true } = {}) {
        this.#interrupt({ updateValues });

        /**
         * Clear stagger cache if needed.
         */
        if (clearCache)
            for (const { cb } of this.#callbackCache)
                MobCore.useCache.clean(cb);

        // Explicit stop: the Promise of the active run is rejected.
        const reject = this.#currentReject;
        this.#clearPromise();
        reject?.(MobCore.ANIMATION_STOP_REJECT);
    }

    /**
     * @returns {void}
     */
    freezeStagger() {
        if (this.#staggerIsFreezed) return;

        for (const { cb } of this.#callbackCache) MobCore.useCache.freeze(cb);
        this.#staggerIsFreezed = true;
    }

    /**
     * @returns {void}
     */
    unFreezeStagger() {
        if (!this.#staggerIsFreezed) return;

        for (const { cb } of this.#callbackCache)
            MobCore.useCache.unFreeze({ id: cb });

        this.#staggerIsFreezed = false;
    }

    /**
     * @type {import('./type.js').TimeTweenPause}
     */
    pause() {
        if (this.#pauseStatus) return;
        this.#pauseStatus = true;
        this.freezeStagger();
    }

    /**
     * @type {import('./type.js').TimeTweenResume}
     */
    resume() {
        if (!this.#pauseStatus) return;
        this.#pauseStatus = false;
        this.unFreezeStagger();
    }

    /**
     * @type {import('../../utils/type.js').SetData}
     */
    setData(obj) {
        this.#values = Object.entries(obj).map((item) => {
            const [prop, value] = item;
            return {
                prop: prop,
                toValue: value,
                toValueOnPause: value,
                toValProcessed: value,
                fromValue: value,
                currentValue: value,
                shouldUpdate: false,
                fromFn: () => 0,
                fromIsFn: false,
                toFn: () => 0,
                toIsFn: false,
                settled: false, // not used, only for uniformity with lerp and spring
            };
        });

        this.#initialData = this.#values.map((item) => {
            return {
                prop: item.prop,
                toValue: item.toValue,
                fromValue: item.fromValue,
                currentValue: item.currentValue,
                shouldUpdate: false,
                fromFn: () => 0,
                fromIsFn: false,
                toFn: () => 0,
                toIsFn: false,
                settled: false, // not used, only for uniformity with lerp and spring
            };
        });
    }

    /**
     * @type {import('./type.js').TimeTweenResetData}
     */
    resetData() {
        this.#values = mergeDeep(this.#values, this.#initialData);
    }

    /**
     * @type {import('../../utils/type.js').GoTo<import('./type.js').TimeTweenAction>} obj To Values
     */
    goTo(toObject, specialProps = {}) {
        /**
         * Time tween needs a clean restart from the current value (it is not 'reactive' like spring or lerp). The Promise of the active run is not closed: #doAction returns it.
         */
        this.#interrupt({ updateValues: true });

        /**
         * Enable stagger.
         */
        this.#useStagger = true;

        /**
         * Normalize data
         */
        const toObjectparsed = parseGoToObject(toObject);

        /**
         * Fire action
         */
        return this.#doAction(toObjectparsed, toObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').GoFrom<import('./type.js').TimeTweenAction>} obj To Values
     */
    goFrom(htmlObject, specialProps = {}) {
        /**
         * Time tween needs a clean restart from the current value (it is not 'reactive' like spring or lerp). The Promise of the active run is not closed: #doAction returns it.
         */
        this.#interrupt({ updateValues: true });

        /**
         * Enable stagger.
         */
        this.#useStagger = true;

        /**
         * Normalize data
         */
        const htmlObjectParsed = parseGoFromObject(htmlObject);

        /**
         * Fire action
         */
        return this.#doAction(htmlObjectParsed, htmlObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').GoFromTo<import('./type.js').TimeTweenAction>} obj To Values
     */
    goFromTo(htmlObject, toObject, specialProps = {}) {
        /**
         * Set does not need stagger.
         */
        this.#useStagger = true;

        /**
         * Check if keys from/to is equal.
         */
        if (!compareKeys(htmlObject, toObject)) {
            compareKeysWarning('tween goFromTo:', htmlObject, toObject);
            return this.#currentPromise ?? Promise.resolve();
        }

        /**
         * Time tween needs a clean restart from the current value (it is not 'reactive' like spring or lerp). The Promise of the active run is not closed: #doAction returns it.
         */
        this.#interrupt({ updateValues: true });

        /**
         * Normalize data
         */
        const objectParsed = parseGoFromToObject(htmlObject, toObject);

        /**
         * Fire action
         */
        return this.#doAction(objectParsed, htmlObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').Set<import('./type.js').TimeTweenAction>} obj To Values
     */
    set(setObject, specialProps = {}) {
        /**
         * Time tween needs a clean restart from the current value (it is not 'reactive' like spring or lerp). The Promise of the active run is not closed: #doAction returns it.
         */
        this.#interrupt({ updateValues: true });

        /**
         * Set does not need stagger.
         */
        this.#useStagger = false;

        /**
         * Normalize data
         */
        const setObjectParsed = parseSetObject(setObject);

        /**
         * Immediate is very fast, 1 ms
         */
        const propsParsed = specialProps
            ? { ...specialProps, duration: 1 }
            : { duration: 1 };

        /**
         * Fire action
         */
        return this.#doAction(setObjectParsed, setObject, propsParsed);
    }

    /**
     * @type {import('../../utils/type.js').SetImmediate<import('./type.js').TimeTweenAction>} obj To Values
     */
    setImmediate(setObject, specialProps = {}) {
        /**
         * Secure check, stop tween if is running, TODO:should remove ? updateValues in below
         */
        this.stop({ clearCache: false, updateValues: false });

        /**
         * Skip if is in pause
         */
        if (this.#pauseStatus) return;

        /**
         * Immediate does not need stagger.
         */
        this.#useStagger = false;

        /**
         * Normalize data
         */
        const setObjectParsed = parseSetObject(setObject);

        /**
         * Immediate is very fast, 1 ms
         */
        const propsParsed = specialProps
            ? { ...specialProps, duration: 1 }
            : { duration: 1 };

        const { reverse } = this.#mergeProps(propsParsed);

        /**
         * Update values, relative values become absolute before the merge (only the keys of the call).
         */
        this.#values = mergeArrayTween(
            applyRelative(setObjectParsed, this.#values, this.#relative),
            this.#values
        );

        /**
         * Check and update reverse.
         */
        if (valueIsBooleanAndTrue(reverse, 'reverse'))
            this.#values = setReverseValues(setObject, this.#values);

        /**
         * Distance to cover.
         */
        this.#values = setToValProcessed(this.#values);

        /**
         * Finally update current value.
         */
        this.#values = setFromCurrentByTo(this.#values);
        return;
    }

    /**
     * Get current values, If the single value is a function it returns the result of the function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.get();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValue}
     */
    get() {
        return getValueObj(this.#values, 'currentValue');
    }

    /**
     * Get initial values, If the single value is a function it returns the result of the function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.getIntialData();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValue}
     */
    getInitialData() {
        return getValueObj(this.#initialData, 'currentValue');
    }

    /**
     * Get from values, If the single value is a function it returns the result of the function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.getFrom();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValue}
     */
    getFrom() {
        return getValueObj(this.#values, 'fromValue');
    }

    /**
     * Get to values, If the single value is a function it returns the result of the function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.getTo();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValue}
     */
    getTo() {
        return getValueObj(this.#values, 'toValue');
    }

    /**
     * Get From values, if the single value is a function it returns the same function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.getFromNativeType();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValueNative}
     */
    getFromNativeType() {
        return getValueObjFromNative(this.#values);
    }

    /**
     * Get To values, if the single value is a function it returns the same function.
     *
     * @example
     *     ```javascript
     *
     *
     *     const { prop } = myTween.getToNativeType();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetValueNative}
     */
    getToNativeType() {
        return getValueObjToNative(this.#values);
    }

    /**
     * Get tween type
     *
     * @example
     *     ```javascript
     *
     *
     *     const type = myTween.getType();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetType} tween Type
     */
    getType() {
        return 'TWEEN';
    }

    /**
     * Get univoque Id
     *
     * @example
     *     ```javascript
     *
     *
     *     const type = myTween.getId();
     *     ```;
     *
     * @type {import('./type.js').TimeTweenGetId}
     */
    getId() {
        return this.#uniqueId;
    }

    /**
     * Return active state.
     *
     * @returns {boolean}
     */
    isActive() {
        return this.#isRunning;
    }

    /**
     * Update ease with new preset
     *
     * @type {import('./type.js').TimeTweenUpdateEase}
     */
    updateEase(ease) {
        this.#ease = easeTweenIsValidGetFunction(ease);
        this.#defaultProps = mergeDeep(this.#defaultProps, {
            ease,
        });
    }

    /**
     * Callback that returns updated values ready to be usable, it is advisable to use it for single elements, although
     * it works well on a not too large number of elements (approximately 100-200 elements) for large staggers it is
     * advisable to use the subscribeCache method .
     *
     * @type {import('./type.js').TimeTweenSubscribe}
     */
    subscribe(cb) {
        const { arrayOfCallbackUpdated, unsubscribeCb } = updateSubScribers(
            cb,
            this.#callback
        );
        this.#callback = arrayOfCallbackUpdated;

        return () => (this.#callback = unsubscribeCb(this.#callback));
    }

    /**
     * Callback that returns updated values ready to be usable, specific to manage large staggers.
     *
     * @type {import('./type.js').TimeTweenSubscribeCache}
     */
    subscribeCache(fn) {
        const { arrayOfCallbackUpdated, unsubscribeCb, unsubscribeCache } =
            updateSubscribersCache(
                fn,
                this.#callbackCache,
                this.#unsubscribeCache
            );

        this.#callbackCache = arrayOfCallbackUpdated;
        this.#unsubscribeCache = unsubscribeCache;
        return () => (this.#callbackCache = unsubscribeCb(this.#callbackCache));
    }

    /**
     * Support callback to asyncTimeline. Callback to manage the departure of tweens in a timeline. If a delay is
     * applied to the tween and before the delay ends the timeline pauses the tween at the end of the delay will
     * automatically pause. Add callback to start in pause to stack
     *
     * @param {object} params
     * @param {() => boolean} params.validation
     * @param {() => void} params.callback
     * @returns {() => void}
     */
    validateInitialization({ validation, callback }) {
        const valuesUpdated = [
            ...this.#externalValidations,
            { validation, callback },
        ];

        this.#externalValidations = valuesUpdated;
        return () => (this.#externalValidations = []);
    }

    /**
     * Similar to subscribe this callback is launched when the data calculation stops (when the timeline ends or the
     * scroll trigger is inactive). Useful for applying a different style to an inactive element. A typical example is
     * to remove the teansform3D property:
     *
     * @type {import('./type.js').TimeTweenOnComplete}
     */
    onComplete(cb) {
        const { arrayOfCallbackUpdated, unsubscribeCb } = updateSubScribers(
            cb,
            this.#callbackOnComplete
        );
        this.#callbackOnComplete = arrayOfCallbackUpdated;

        return () =>
            (this.#callbackOnComplete = unsubscribeCb(
                this.#callbackOnComplete
            ));
    }

    /**
     * Destroy tween
     *
     * @returns {void}
     */
    destroy() {
        if (this.#currentPromise) this.stop();
        this.#callbackOnComplete = [];
        this.#externalValidations = [];
        this.#callback = [];
        this.#callbackCache = [];
        this.#values = [];
        this.#currentPromise = undefined;
        for (const unsubscribe of this.#unsubscribeCache) unsubscribe();
        this.#unsubscribeCache = [];
    }
}
