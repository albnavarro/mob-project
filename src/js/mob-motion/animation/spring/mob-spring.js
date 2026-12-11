import { compareKeys } from '../utils/animation-utils.js';
import {
    setFromByCurrent,
    setFromCurrentByTo,
    setFromToByCurrent,
    setReverseValues,
    applyRelative,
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
    relativeIsValid,
    springConfigIsValid,
    springConfigIsValidAndGetNew,
    springConfigPropIsValid,
    valueIsBooleanAndTrue,
} from '../utils/tween-action/tween-validation.js';
import { handleSetUp } from '../../setup.js';
import { MobCore } from '../../../mob-core/index.js';
import { shouldInizializzeStagger } from '../utils/stagger/should-inizialize.js';
import { resume } from '../utils/resume-tween.js';
import {
    getValueObj,
    getValueObjFromNative,
    getValueObjToNative,
} from '../utils/tween-action/get-values.js';
import { mergeArray } from '../utils/tween-action/merge-array.js';
import { springGetValuesOndraw } from './get-values-on-draw.js';
import { springPresetConfig } from './spring-config.js';

export default class MobSpring {
    /**
     * @type {import('../utils/stagger/type.js').StaggerObject}
     */
    #stagger;

    /**
     * @type {boolean}
     */
    #relative;

    /**
     * @type {import('./type.js').SpringProps} This
     *
     *   Value lives from user call ( goTo etc..) until next call
     */
    #configProps;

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
     * @type {import('./type.js').SpringValues[] | []}
     */
    #values;

    /**
     * @type {import('./type.js').SpringInitialData[]}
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
     * @type {import('./type.js').SpringDefault}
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
     * mySpring.set();
     * mySpring.goTo();
     * mySpring.goFrom();
     * mySpring.goFromTo();
     * mySpring.subscribe();
     * mySpring.subscribeCache();
     * mySpring.onComplete();
     * mySpring.updateConfigProp();
     * mySpring.updateConfig();
     * mySpring.getId();
     * mySpring.get();
     * mySpring.getTo();
     * mySpring.getFrom();
     * mySpring.getToNativeType();
     * mySpring.getFromNativeType();
     * ```
     *
     * @example
     *     ```javascript
     *     const mySpring = new HandleSpring({
     *       data: Object.<string, number>,
     *       config: String,
     *       configProps: {
     *          tension: Number,
     *          mass: Number,
     *          friction: Number,
     *          velocity: Number,
     *          precision: Number,
     *       },
     *       relative: Boolean
     *       stagger:{
     *          each: Number,
     *          from: Number|String|{x:number,y:number},
     *          grid: {
     *              col: Number,
     *              row: Number,
     *              direction: String,
     *          },
     *          waitComplete: Boolean,
     *       },
     *     })
     *
     *
     *     ```;
     *
     * @param {import('./type.js').SpringTweenProps} [data]
     */
    constructor(data) {
        this.#stagger = getStaggerFromProps(data ?? {});
        this.#relative = relativeIsValid(data?.relative, 'spring');
        this.#configProps = springConfigIsValidAndGetNew(data?.config);
        this.updateConfigProp(data?.configProps ?? {});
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
        this.#firstRun = true;
        this.#useStagger = true;
        this.#staggerIsFreezed = false;
        this.#fpsInLoading = false;
        this.#defaultProps = {
            reverse: false,
            configProps: this.#configProps,
            relative: this.#relative,
            immediate: false,
        };
        this.#slowlestStagger = STAGGER_DEFAULT_INDEX_OBJ;
        this.#fastestStagger = STAGGER_DEFAULT_INDEX_OBJ;

        /**
         * @private Set Initial store data if defined in constructor props If not use setData methods
         */
        const props = data?.data;
        if (props) this.setData(props);
    }

    /**
     * @param {number} _time
     * @param {number} fps
     * @param {number} tension
     * @param {number} friction
     * @param {number} mass
     * @param {number} precision
     * @returns {void}
     */
    #draw(_time, fps, tension, friction, mass, precision) {
        this.#isRunning = true;

        this.#values = springGetValuesOndraw({
            values: this.#values,
            tension,
            friction,
            mass,
            precision,
            fps,
        });

        /**
         * Prepare an obj to pass to the callback
         */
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

        /**
         * Check if all values is completed
         */
        const allSettled = this.#values.every((item) => item.settled === true);

        if (allSettled) {
            const onComplete = () => {
                /**
                 * End of animation Set fromValue with ended value At the next call fromValue become the start value
                 */
                for (const item of this.#values) {
                    item.fromValue = item.toValue;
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
                this.#pauseStatus = false;

                this.#isRunning = false;
            };

            /**
             * Prepare an obj to pass to the callback with rounded value ( end user value)
             */
            const cbObjectSettled = getValueObj(this.#values, 'toValue');

            defaultCallbackOnComplete({
                onComplete,
                callback: this.#callback,
                callbackCache: this.#callbackCache,
                callbackOnComplete: this.#callbackOnComplete,
                callbackObject: cbObjectSettled,
                stagger: this.#stagger,
                slowlestStagger: this.#slowlestStagger,
                fastestStagger: this.#fastestStagger,
                useStagger: this.#useStagger,
            });

            return;
        }

        MobCore.useFrame(() => {
            MobCore.useNextTick(({ time, fps }) => {
                if (this.#isRunning)
                    this.#draw(time, fps, tension, friction, mass, precision);
            });
        });
    }

    /**
     * Merge special props with default props
     *
     * @type {import('./type.js').SpringMergeProps}
     */
    #mergeProps(props) {
        const springParams = handleSetUp.get('spring');

        /**
         * Step 1 Get news confic props ( mass, friction etc... ) Get props from new config ( wobble etc.. ) or get each
         * default prop.
         *
         * @type {import('./type.js').SpringPresentConfigType}
         */
        const allPresetConfig = springParams.config;
        const configPreset = springConfigIsValid(props?.config)
            ? (allPresetConfig?.[props?.config ?? 'default'] ??
              springPresetConfig.default)
            : this.#defaultProps.configProps;

        /*
         * Step 2
         * Modify previuos confic ( newConfigPreset ) single value ( mass ... )
         * Merge single prop or {}
         */
        const configPropsToMerge = springConfigPropIsValid(props?.configProps);
        const configProps = {
            ...configPreset,
            ...configPropsToMerge,
        };

        /*
         * Current config for spring for current cycle.
         */
        const newProps = {
            reverse: props?.reverse ?? this.#defaultProps.reverse,
            relative: props?.relative ?? this.#defaultProps.relative,
            immediate: props?.immediate ?? this.#defaultProps.immediate,
            configProps,
        };

        const { relative } = newProps;

        /**
         * Current spring config used in current cycle. Current relative value used in current cycle.
         */
        this.#configProps = configProps;
        this.#relative = relative;

        return newProps;
    }

    /**
     * @type {import('../../utils/type.js').DoAction<import('./type.js').SpringActions>} obj To Values
     */
    #doAction(newObjectParsed, newObjectRaw, spacialProps = {}) {
        const { reverse, immediate } = this.#mergeProps(spacialProps);

        /**
         * Relative values become absolute before the merge (only the keys of the call).
         */
        this.#values = mergeArray(
            applyRelative(newObjectParsed, this.#values, this.#relative),
            this.#values
        );

        /**
         * Check reverse.
         */
        if (valueIsBooleanAndTrue(reverse, 'reverse'))
            this.#values = setReverseValues(newObjectRaw, this.#values);

        /**
         * Execute immediate if settled and exit.
         */
        if (valueIsBooleanAndTrue(immediate, 'immediate ')) {
            /**
             * Immediate arrival at the target: the active run ends and its Promise resolves (it is not an explicit stop).
             */
            const resolve = this.#currentResolve;
            this.#clearPromise();
            if (this.#isRunning) this.stop({ updateValues: false });
            this.#values = setFromCurrentByTo(this.#values);
            resolve?.();
            return Promise.resolve();
        }

        /**
         * The Promise is created by the first call of a run. this.#currentPromise is necessary to avoid wrong fps calculation ( async stagger function ).
         */
        const shouldInitializeRAF = !this.#isRunning && !this.#currentPromise;

        if (shouldInitializeRAF) {
            this.#currentPromise = new Promise((resolve, reject) => {
                this.#startRaf(resolve, reject);
            });
        }

        /**
         * One Promise per run: calls made while the run is active update the target and return the same Promise, which resolves on arrival and is rejected only by an explicit stop.
         */
        return this.#currentPromise ?? Promise.resolve();
    }

    /**
     * @param {number} time Current global time
     * @param {number} fps Current FPS
     */
    #onReuqestAnim(time, fps) {
        for (const item of this.#values) {
            item.velocity = Math.trunc(this.#configProps.velocity);
        }

        /**
         * Normalize spring config props
         */
        const tension = this.#configProps.tension;
        const friction = this.#configProps.friction;
        const mass = Math.max(1, this.#configProps.mass);
        const precision = this.#configProps.precision;

        this.#draw(time, fps, tension, friction, mass, precision);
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

            fpsLoadedLog('spring', averageFPS);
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
     * @param {() => void} reject
     * @returns {Promise<any>}
     */
    async #startRaf(resolve, reject) {
        /**
         * Save resolve/reject before the fps-loading check: after a stop in the same tick a new call opens a new run
         * while the first #startRaf is still awaiting the fps. That pending start then runs the animation and
         * resolves the new promise.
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
        initRaf({
            validationFunction: this.#externalValidations,
            defaultRafInit: (time, fps) => this.#onReuqestAnim(time, fps),
        });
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
        reject?.(MobCore.ANIMATION_STOP_REJECT);
    }

    /**
     * @type {import('./type.js').SpringStop}
     */
    stop({ clearCache = true, updateValues = true } = {}) {
        if (this.#pauseStatus) this.#pauseStatus = false;
        if (updateValues) this.#values = setFromToByCurrent(this.#values);

        this.unFreezeStagger();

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

        this.#isRunning = false;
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
     * @type {import('./type.js').SpringPause}
     */
    pause() {
        if (this.#pauseStatus) return;
        this.#pauseStatus = true;
        this.#isRunning = false;
        this.#values = setFromByCurrent(this.#values);
        this.freezeStagger();
    }

    /**
     * @type {import('./type.js').SpringResume}
     */
    resume() {
        if (!this.#pauseStatus) return;
        this.#pauseStatus = false;
        this.unFreezeStagger();

        if (!this.#isRunning && this.#currentResolve) {
            resume((time, fps) => this.#onReuqestAnim(time, fps));
        }
    }

    /**
     * Set initial data structure, the method is call by data prop in constructor. In case of need it can be called
     * after creating the instance
     *
     * @example
     *     ```javascript
     *
     *
     *     mySpring.setData({ val: 100 });
     *     ```;
     *
     * @type {import('../../utils/type.js').SetData} obj Initial data structure
     */
    setData(obj) {
        this.#values = Object.entries(obj).map((item) => {
            const [prop, value] = item;
            return {
                prop: prop,
                toValue: value,
                fromValue: value,
                velocity: this.#configProps.velocity,
                currentValue: value,
                fromFn: () => 0,
                fromIsFn: false,
                toFn: () => 0,
                toIsFn: false,
                settled: false,
            };
        });

        this.#initialData = this.#values.map((item) => {
            return {
                prop: item.prop,
                toValue: item.toValue,
                fromValue: item.fromValue,
                currentValue: item.currentValue,
                fromFn: () => 0,
                fromIsFn: false,
                toFn: () => 0,
                toIsFn: false,
                settled: false,
            };
        });
    }

    /**
     * @type {import('./type.js').SpringResetData}
     */
    resetData() {
        this.#values = mergeDeep(this.#values, this.#initialData);
    }

    /**
     * @type {import('../../utils/type.js').GoTo<import('./type.js').SpringActions>} obj To Values
     */
    goTo(toObject, specialProps = {}) {
        /**
         * Skip if is in pause
         */
        if (this.#pauseStatus)
            return Promise.reject(MobCore.ANIMATION_STOP_REJECT);

        /**
         * Enable stagger.
         */
        this.#useStagger = true;

        /**
         * Normalize data
         */
        const toObjectParsed = parseGoToObject(toObject);

        /**
         * Fire action
         */
        return this.#doAction(toObjectParsed, toObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').GoFrom<import('./type.js').SpringActions>} obj To Values
     */
    goFrom(htmlObject, spacialProps = {}) {
        /**
         * Skip if is in pause
         */
        if (this.#pauseStatus)
            return Promise.reject(MobCore.ANIMATION_STOP_REJECT);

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
        return this.#doAction(htmlObjectParsed, htmlObject, spacialProps);
    }

    /**
     * @type {import('../../utils/type.js').GoFromTo<import('./type.js').SpringActions>} obj To Values
     */
    goFromTo(htmlObject, toObject, specialProps = {}) {
        /**
         * Skip if is in pause
         */
        if (this.#pauseStatus)
            return Promise.reject(MobCore.ANIMATION_STOP_REJECT);

        /**
         * Set does not need stagger.
         */
        this.#useStagger = true;

        /**
         * Check if keys from/to is equal.
         */
        if (!compareKeys(htmlObject, toObject)) {
            compareKeysWarning('spring goFromTo:', htmlObject, toObject);
            return Promise.resolve();
        }

        /**
         * Normalize data
         */
        const objectParsed = parseGoFromToObject(htmlObject, toObject);
        return this.#doAction(objectParsed, htmlObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').Set<import('./type.js').SpringActions>} obj To Values
     */
    set(setObject, specialProps = {}) {
        /**
         * Skip if is in pause
         */
        if (this.#pauseStatus)
            return Promise.reject(MobCore.ANIMATION_STOP_REJECT);

        /**
         * Set does not need stagger.
         */
        this.#useStagger = false;

        /**
         * Normalize data
         */
        const setObjectParsed = parseSetObject(setObject);

        /**
         * Fire action
         */
        return this.#doAction(setObjectParsed, setObject, specialProps);
    }

    /**
     * @type {import('../../utils/type.js').SetImmediate<import('./type.js').SpringActions>} obj To Values
     */
    setImmediate(setObject, specialProps = {}) {
        /**
         * Secure check, stop tween if is running, TODO:should remove ?
         */
        if (this.#isRunning)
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

        const { reverse } = this.#mergeProps(specialProps ?? {});

        /**
         * Update values, relative values become absolute before the merge (only the keys of the call).
         */
        this.#values = mergeArray(
            applyRelative(setObjectParsed, this.#values, this.#relative),
            this.#values
        );

        /**
         * Check and update reverse.
         */
        if (valueIsBooleanAndTrue(reverse, 'reverse'))
            this.#values = setReverseValues(setObject, this.#values);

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
     *     const { prop } = mySpring.get();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValue}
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
     *     const { prop } = mySpring.getIntialData();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValue}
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
     *     const { prop } = mySpring.getFrom();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValue}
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
     *     const { prop } = mySpring.getTo();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValue}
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
     *     const { prop } = mySpring.getFromNativeType();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValueNative}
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
     *     const { prop } = mySpring.getToNativeType();
     *     ```;
     *
     * @type {import('./type.js').SpringGetValueNative}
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
     *     const type = mySpring.getType();
     *     ```;
     *
     * @type {import('./type.js').SpringGetType} tween Type
     */
    getType() {
        return 'SPRING';
    }

    /**
     * Get univoque Id
     *
     * @example
     *     ```javascript
     *
     *
     *     const type = mySpring.getId();
     *     ```;
     *
     * @type {import('./type.js').SpringGetId}
     */
    getId() {
        return this.#uniqueId;
    }

    /**
     * Return active state: true while moving and while paused with a run still pending (as time tween and
     * timelines). `#isRunning` is false in pause because `resume()` uses it to restart the frames.
     *
     * @returns {boolean}
     */
    isActive() {
        return this.#isRunning || (this.#pauseStatus && !!this.#currentResolve);
    }

    /**
     * Update config object, every || some properties The change will be persistent
     *
     * @example
     *     ```javascript
     *      mySpring.updateConfigProp({
     *          mass: 2,
     *          friction: 5
     *      })
     *
     *
     *      ```;
     *
     * @type {import('./type.js').SpringUdateConfigProp}
     */
    updateConfigProp(configProps = {}) {
        const configToMerge = springConfigPropIsValid(configProps);
        this.#configProps = { ...this.#configProps, ...configToMerge };

        this.#defaultProps = mergeDeep(this.#defaultProps, {
            configProps: configToMerge,
        });
    }

    /**
     * UpdateConfig - Update config object with new preset
     *
     * @type {import('./type.js').SpringUdateConfig}
     */
    updateConfig(config) {
        this.#configProps = springConfigIsValidAndGetNew(config);
        this.#defaultProps = mergeDeep(this.#defaultProps, {
            configProps: this.#configProps,
        });
    }

    /**
     * Callback that returns updated values ready to be usable, it is advisable to use it for single elements, although
     * it works well on a not too large number of elements (approximately 100-200 elements) for large staggers it is
     * advisable to use the subscribeCache method .
     *
     * @type {import('./type.js').SpringSubscribe}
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
     * @type {import('./type.js').SpringSubscribeCache}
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
     * @type {import('./type.js').SpringOnComplete}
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
