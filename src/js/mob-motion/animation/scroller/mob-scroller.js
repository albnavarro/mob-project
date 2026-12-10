// @ts-check

import { mq } from '../../utils/media-manager.js';
import {
    getTranslateValues,
    offset,
    position,
} from '../../../mob-core/utils/index.js';
import MobLerp from '../lerp/mob-lerp.js';
import MobSpring from '../spring/mob-spring.js';
import { clamp, getRoundedValue } from '../utils/animation-utils.js';
import { getRangeUnitMisure } from './get-constant-from-regex.js';
import {
    breakpointIsValid,
    breakpointTypeIsValid,
    checkStringRangeOnPropierties,
    domNodeIsValidAndReturnElOrWin,
    domNodeIsValidAndReturnNull,
    functionIsValidAndReturnDefault,
    scrollerAlignIsValid,
    directionIsValid,
    scrollerDynamicRangeIsValid,
    scrollerDynamicValueIsValid,
    scrollerEaseTypeIsValid,
    scrollerLerpConfigIsValid,
    scrollerOnSwitchIsValid,
    scrollerOpacityIsValid,
    scrollerPropiertiesIsValid,
    scrollerRangeIsValid,
    scrollerSpringConfigIsValid,
    scrollerTweenIsValid,
    scrollerTypeIsValid,
    valueIsBooleanAndReturnDefault,
    valueIsNumberAndReturnDefault,
    valueIsStringAndReturnDefault,
} from '../utils/tween-action/tween-validation.js';
import { MobScrollerConstant } from './mob-scroller-constant.js';
import { MobScrollerEmitter } from './mob-scroller-emitter.js';
import { MobScrollerMarker } from './mob-scroller-marker.js';
import { MobScrollerPin } from './mob-scroller-pin.js';
import { MobCore } from '../../../mob-core/index.js';
import {
    getEndPoint,
    getRetReverseValue,
    getStartPoint,
    getValueOnSwitch,
    checkIfisInViewport,
    processFixedLimit,
    getScrollFunction,
} from './mob-scroller-utils.js';
import { scrollerEaseTypeSpringWarining } from '../utils/warning.js';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import MobScrollerTween from './mob-scroller-tween.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import MobSequencer from '../sequencer/mob-sequencer.js';

export default class MobScroller {
    /**
     * @type {boolean}
     */
    #isInzialized = false;

    /**
     * @type {boolean}
     */
    #willChangeIsActive = false;

    /**
     * @type {number}
     */
    #offset = 0;

    /**
     * @type {number}
     */
    #screenPosition = 0;

    /**
     * @type {number}
     */
    #endValue = 0;

    /**
     * @type {number}
     */
    #height = 0;

    /**
     * @type {number}
     */
    #width = 0;

    /**
     * @type {number}
     */
    #scrollerScroll = 0;

    /**
     * @type {number}
     */
    #scrollerHeight = 0;

    /**
     * @type {number}
     */
    #windowInnerWidth;

    /**
     * @type {number}
     */
    #windowInnerHeight;

    /**
     * @type {number}
     */
    #gap;

    /**
     * @type {number}
     */
    #numericRange;

    /**
     * @type {Function}
     */
    #unsubscribeResize;

    /**
     * @type {Function}
     */
    #unsubscribeScroll;

    /**
     * @type {Function}
     */
    #unsubscribeScrollStart;

    /**
     * @type {Function}
     */
    #unsubscribeScrollEnd;

    /**
     * @type {Function}
     */
    #unsubscribeMarker;

    /**
     * @type {Element | undefined}
     */
    #startMarker;

    /**
     * @type {Element | undefined}
     */
    #endMarker;

    /**
     * @type {number | undefined}
     */
    #lastValue;

    /**
     * @type {number}
     */
    #prevFixedRawValue;

    /**
     * @type {boolean}
     */
    #fixedShouldRender;

    /**
     * @type {number | undefined}
     */
    #prevFixedClamp;

    /**
     * @type {boolean}
     */
    #firstTime;

    /**
     * @type {boolean}
     */
    #isInViewport;

    /**
     * @type {boolean}
     */
    #iSControlledFromOutside;

    /**
     * @type {boolean}
     */
    #force3D;

    /**
     * @type {MobScrollerPin | undefined}
     */
    #pinInstance;

    /**
     * @type {string}
     */
    #unitMisure;

    /**
     * @type {number}
     */
    #startPoint;

    /**
     * @type {number}
     */
    #endPoint;

    /**
     * @type {Function}
     */
    #unsubscribeMotion;

    /**
     * @type {Function}
     */
    #unsubscribeOnComplete;

    /**
     * Fixed prop
     */

    /**
     * @type {boolean}
     */
    #pin;

    /**
     * @type {boolean}
     */
    #animatePin;

    /**
     * @type {boolean}
     */
    #forceTranspond;

    /**
     * @type {boolean}
     */
    #anticipatePinOnLoad;

    /**
     * @type {string}
     */
    #start;

    /**
     * @type {string}
     */
    #end;

    /**
     * @type {boolean}
     */
    #invertSide;

    /**
     * @type {string}
     */
    #marker;

    /**
     * @type {import('./type.js').DynamicStart}
     */
    #dynamicStart;

    /**
     * @type {import('./type.js').DynamicEnd}
     */
    #dynamicEnd;

    /**
     * @type {Function | undefined}
     */
    #dynamicRange;

    /**
     * @type {boolean}
     */
    #animateAtStart;

    /**
     * @type {Function}
     */
    #onEnter;

    /**
     * @type {Function}
     */
    #onEnterBack;

    /**
     * @type {Function}
     */
    #onLeave;

    /**
     * @type {Function}
     */
    #onLeaveBack;

    /**
     * @type {Function}
     */
    #onTickCallback;

    /**
     * @type {string | number}
     */
    #align;

    /**
     * @type {string | boolean}
     */
    #onSwitch;

    /**
     * @type {boolean}
     */
    #reverse;

    /**
     * @type {number}
     */
    #opacityStart;

    /**
     * @type {number}
     */
    #opacityEnd;

    /**
     * @type {boolean}
     */
    #limiterOff;

    /**
     * Common prop
     */

    /**
     * @type {boolean | undefined}
     */
    #useWillChange;

    /**
     * @type {import('../../type.js').MobMasterSequencer | MobScrollerTween | MobSequencer}
     */
    #tween;

    /**
     * @type {HTMLElement | null}
     */
    #item;

    /**
     * @type {HTMLElement | typeof globalThis | null}
     */
    #scroller;

    /**
     * @type {HTMLElement | typeof globalThis | null}
     */
    #screen;

    /**
     * @type {HTMLElement | null | undefined}
     */
    #trigger;

    /**
     * @type {HTMLElement | null | undefined}
     */
    #applyTo;

    /**
     * @type {string}
     */
    #direction;

    /**
     * @type {boolean}
     */
    #disableForce3D;

    // With pin active no throttle is usable, pin need precision
    /**
     * @type {boolean}
     */
    #useThrottle;

    /**
     * @type {string}
     */
    #type;

    /**
     * @type {number}
     */
    #perspective;

    /**
     * @type {string}
     */
    #breakpoint;

    /**
     * @type {string}
     */
    #queryType;

    /**
     * @type {string}
     */
    #propierties;

    /**
     * Skip render and set a default 100px value for trigger the events.
     *
     * @type {boolean}
     */
    #shouldTrackOnlyEvents;

    /**
     * @type {string | number}
     */
    #range;

    /**
     * Get properties, check if there is sequencer inside a Parallax, In case return y propierties
     *
     * @type {boolean}
     */
    #ease;

    /**
     * Get easeType properties, Check if a sequencer is used inside a scrollTrigger In case return a lerp
     *
     * @type {string}
     */
    #easeType;

    /**
     * Get easeType properties, Check if a sequencer is used inside a scrollTrigger In case return a lerp
     *
     * @type {import('../spring/type.js').SpringChoiceConfig}
     */
    #springConfig;

    /**
     * Get easeType properties, Check if a sequencer is used inside a scrollTrigger In case return a lerp
     *
     * @type {number}
     */
    #lerpConfig;

    /**
     * Add more precision to motion spring/lerp to trigger better force3D
     *
     * @type {any}
     */
    #motionParameters;

    /**
     * Add more precision to motion spring/lerp to trigger better force3D
     *
     * @type {import('./type.js').MobScrollerMotion}
     */
    #motion;

    /**
     * Available methods:
     *
     * ```javascript
     * myInstance.init();
     * myInstance.destroy();
     * myInstance.refresh();
     * myInstance.move();
     * ```
     *
     * @example
     *     ```javascript
     *      Parallax property schema:
     *
     *
     *      const myParallax = new MobScroller({
     *          type: 'parallax',
     *          item: String | Element,
     *          applyTo: [ String | Element ],
     *          trigger: [ String | Element ],
     *          screen: [ String | Element ],
     *          scroller: [ String | Element ],
     *          breakpoint: [ String ],
     *          queryType: [ String ],
     *          direction: [ String ],
     *          propierties: [ String ],
     *          tween: [ MobSequencer | MobScrollerTween ],
     *          range: [ String | Number ],
     *          align: [ String ],
     *          onSwitch: [ String ],
     *          reverse: [ Boolean ],
     *          ease: [ Boolean ],
     *          easeType: [ String ],
     *          lerpConfig: [ Number ],
     *          springConfig: [ String ],
     *          opacityEnd: [ Number ],
     *          opacityStart: [ Number ],
     *          limiterOff: [ Boolean ],
     *          perspective: [ Number ],
     *          disableForce3D: [ Boolean ],
     *          useThrottle: [ Boolean ],
     *      });
     *
     *
     *
     *      Scrolltrigger property schema:
     *
     *
     *      const myScrollTrigger = new MobScroller({
     *          item: String | Element,
     *          applyTo: [ String | Element ],
     *          trigger: [ String | Element ],
     *          screen: [ String | Element ],
     *          scroller: [ String | Element ],
     *          breakpoint: [ String ],
     *          queryType: [ String ],
     *          direction: [ String ],
     *          propierties: [ String ],
     *          tween: [ MobSequencer | MobScrollerTween ],
     *          range: [ String ],
     *          dynamicRange: [ Function ],
     *          start: [ String ],
     *          dynamicStart: {
     *             position: [ String ],
     *             value: [ Function ]
     *          },
     *          end: [ String ],
     *          dynamicEnd: {
     *             position: [ String ],
     *             value: [ Function ]
     *          },
     *          ease: [ Boolean ],
     *          easeType: [ String ],
     *          lerpConfig: [ Number ],
     *          springConfig: [ String ],
     *          pin: [ Boolean ],
     *          animatePin: [ Boolean ],
     *          anticipatePinOnLoad: [ Boolean ],
     *          marker: [ String ],
     *          forceTranspond: [ Boolean ],
     *          animateAtStart: [ Boolean ],
     *          disableForce3D: [ Boolean ],
     *          onEnter: [ Function ],
     *          onEnterBack: [ Function ],
     *          onLeave: [ Function ],
     *          onLeaveBack: [ Function ],
     *          onTick: [ Function ],
     *          perspective: [ Number ],
     *          useThrottle: [ Boolean ],
     *      });
     *
     *
     *     ```;
     *
     * @param {import('./type.js').MobScrollerCommon &
     *     import('./type.js').Parallax &
     *     import('./type.js').ScrollTrigger} data
     */

    constructor(data) {
        this.#windowInnerWidth = window.innerWidth;
        this.#windowInnerHeight = window.innerHeight;
        this.#gap = 800;
        this.#numericRange = 0;
        this.#unsubscribeResize = () => {};
        this.#unsubscribeScroll = () => {};
        this.#unsubscribeScrollStart = () => {};
        this.#unsubscribeScrollEnd = () => {};
        this.#unsubscribeMarker = () => {};
        this.#startMarker = undefined;
        this.#endMarker = undefined;
        this.#lastValue = undefined;
        this.#prevFixedRawValue = 0;
        this.#fixedShouldRender = false;
        this.#prevFixedClamp = undefined;
        this.#firstTime = true;
        this.#isInViewport = false;
        this.#iSControlledFromOutside = false;
        this.#force3D = false;
        this.#pinInstance = undefined;
        this.#unitMisure = '';
        this.#startPoint = 0;
        this.#endPoint = 0;
        this.#unsubscribeMotion = () => {};
        this.#unsubscribeOnComplete = () => {};

        // Initial value of direction bottom/top or right/left
        this.#invertSide = false;

        /**
         * Fixed prop
         */

        this.#pin = valueIsBooleanAndReturnDefault(
            data?.pin,
            'Scrolltrigger pin propierties error:',
            false
        );

        this.#animatePin = valueIsBooleanAndReturnDefault(
            data?.animatePin,
            'Scrolltrigger animatePin propierties error:',
            false
        );

        this.#forceTranspond = valueIsBooleanAndReturnDefault(
            data?.forceTranspond,
            'Scrolltrigger forceTranspond propierties error:',
            false
        );

        this.#anticipatePinOnLoad = valueIsBooleanAndReturnDefault(
            data?.anticipatePinOnLoad,
            'Scrolltrigger anticipatePinOnLoad propierties error:',
            false
        );

        this.#start = valueIsStringAndReturnDefault(
            data?.start,
            'Scrolltrigger start propierties error:',
            'bottom 0px'
        );

        this.#end = valueIsStringAndReturnDefault(
            data?.end,
            'Scrolltrigger end propierties error:',
            'top'
        );

        this.#marker = valueIsStringAndReturnDefault(
            data?.marker,
            'Scrolltrigger marker propierties error:',
            // eslint-disable-next-line unicorn/no-useless-undefined
            undefined
        );

        this.#dynamicStart = data?.dynamicStart
            ? scrollerDynamicValueIsValid(data.dynamicStart, 'dynamicStart')
            : null;

        this.#dynamicEnd = data?.dynamicEnd
            ? scrollerDynamicValueIsValid(data.dynamicEnd, 'dynamicEnd')
            : null;

        this.#dynamicRange = scrollerDynamicRangeIsValid(data?.dynamicRange);

        this.#animateAtStart = valueIsBooleanAndReturnDefault(
            data?.animateAtStart,
            'Scrolltrigger animateAtStart propierties error:',
            false
        );

        this.#onEnter = functionIsValidAndReturnDefault(
            data?.onEnter,
            false,
            'Scrolltrigger onEnter propierties error'
        );

        this.#onEnterBack = functionIsValidAndReturnDefault(
            data?.onEnterBack,
            false,
            'Scrolltrigger onEnterBack propierties error'
        );

        this.#onLeave = functionIsValidAndReturnDefault(
            data?.onLeave,
            false,
            'Scrolltrigger onLeave propierties error'
        );

        this.#onLeaveBack = functionIsValidAndReturnDefault(
            data?.onLeaveBack,
            false,
            'Scrolltrigger onLeaveBack propierties error'
        );

        this.#onTickCallback = functionIsValidAndReturnDefault(
            data?.onTick,
            false,
            'Scrolltrigger onTickCallback propierties error'
        );

        this.#align = scrollerAlignIsValid(data?.align);
        this.#onSwitch = scrollerOnSwitchIsValid(data?.onSwitch);

        this.#reverse = valueIsBooleanAndReturnDefault(
            data?.reverse,
            'Parallax reverse propierties error:',
            false
        );

        this.#opacityStart = scrollerOpacityIsValid(
            data?.opacityStart,
            'Parallax opacityStart propierties error:',
            100
        );

        this.#opacityEnd = scrollerOpacityIsValid(
            data?.opacityEnd,
            'Parallax opacityEnd propierties error:',
            0
        );

        this.#limiterOff = valueIsBooleanAndReturnDefault(
            data?.limiterOff,
            'Parallax|Scrolltrigger limiterOff propierties error:',
            false
        );

        /**
         * Common prop
         */
        this.#useWillChange = data?.useWillChange;
        this.#tween = scrollerTweenIsValid(data?.tween);

        const tweenIsSequencer =
            this.#tween?.getType &&
            this.#tween.getType() === MobScrollerConstant.TWEEN_TIMELINE;

        const tweenIsParallaxTween =
            this.#tween?.getType &&
            this.#tween.getType() === MobScrollerConstant.TWEEN_TWEEN;

        this.#item = domNodeIsValidAndReturnElOrWin(data?.item, false);
        this.#scroller = domNodeIsValidAndReturnElOrWin(data?.scroller, true);
        this.#screen = domNodeIsValidAndReturnElOrWin(data?.screen, true);
        this.#trigger = domNodeIsValidAndReturnNull(data?.trigger);
        this.#applyTo = domNodeIsValidAndReturnNull(data?.applyTo);

        this.#direction = directionIsValid(
            data?.direction,
            'Parallax/Scrolltrigger'
        );

        this.#disableForce3D = valueIsBooleanAndReturnDefault(
            data?.disableForce3D,
            'Parallax|Scrolltrigger disableForce3D propierties error:',
            false
        );

        this.#useThrottle = valueIsBooleanAndReturnDefault(
            data?.useThrottle,
            'Parallax|Scrolltrigger useThrottle propierties error:',
            false
        );

        this.#type = scrollerTypeIsValid(data?.type);

        this.#perspective = valueIsNumberAndReturnDefault(
            data?.perspective,
            'Parallax|Scrolltrigger perspective propierties error:',
            0
        );

        this.#breakpoint = breakpointIsValid(
            data?.breakpoint,
            'breakpoint',
            'parallax/scrolltrigger'
        );

        this.#queryType = breakpointTypeIsValid(
            data?.queryType,
            'queryType',
            'parallax/scrolltrigger'
        );

        /**
         * Get properties, check if there is sequencer inside a Parallax, In case return y propierties
         *
         * In case of scrollTrigger if no propierties is specified skip render. Use scrollTrigger only for check events.
         */
        const { propierties, shouldTrackOnlyEvents } =
            scrollerPropiertiesIsValid(
                data?.propierties,
                this.#type,
                tweenIsParallaxTween,
                tweenIsSequencer
            );

        this.#propierties = propierties;
        this.#shouldTrackOnlyEvents = shouldTrackOnlyEvents;
        this.#range = shouldTrackOnlyEvents
            ? '100px'
            : scrollerRangeIsValid(data?.range, this.#type);

        this.#ease = valueIsBooleanAndReturnDefault(
            data?.ease,
            'Parallax|Scrolltrigger ease propierties error:',
            false
        );

        /**
         * Check if ease is spring and tween is a sequencer. Not allowed.
         */
        if (
            tweenIsSequencer &&
            data?.easeType === MobScrollerConstant.EASE_SPRING
        )
            scrollerEaseTypeSpringWarining();

        this.#easeType = tweenIsSequencer
            ? MobScrollerConstant.EASE_LERP
            : scrollerEaseTypeIsValid(data?.easeType);

        this.#springConfig = scrollerSpringConfigIsValid(
            data?.springConfig,
            this.#type
        );

        this.#lerpConfig = scrollerLerpConfigIsValid(
            data?.lerpConfig,
            this.#type
        );

        this.#motionParameters =
            this.#easeType === MobScrollerConstant.EASE_SPRING
                ? {
                      configProps: {
                          precision: MobScrollerConstant.EASE_PRECISION,
                      },
                  }
                : { precision: MobScrollerConstant.EASE_PRECISION };

        this.#motion =
            this.#easeType === MobScrollerConstant.EASE_SPRING
                ? new MobSpring()
                : new MobLerp();
    }

    #getPinParams() {
        return {
            item: this.#item,
            marker: this.#marker,
            screen: this.#screen,
            animatePin: this.#animatePin,
            anticipatePinOnLoad: this.#anticipatePinOnLoad,
            forceTranspond: this.#forceTranspond,
            invertSide: this.#invertSide,
            direction: this.#direction,
            scrollerHeight: this.#scrollerHeight,
            getStart: () => this.#startPoint,
            getEnd: () => this.#endPoint,
        };
    }

    #setMotion() {
        const initialValue =
            MobScrollerConstant.PROP_SCALE ||
            MobScrollerConstant.PROP_SCALE_X ||
            MobScrollerConstant.PROP_SCALE_Y ||
            MobScrollerConstant.PROP_OPACITY
                ? 1
                : 0;

        this.#motion.setData({ val: initialValue });
        this.#unsubscribeMotion = this.#motion.subscribe(({ val }) => {
            if (val === this.#lastValue) return;

            if (
                this.#propierties === MobScrollerConstant.PROP_TWEEN &&
                this.#tween?.draw
            ) {
                this.#tween.draw({
                    partial: val,
                    isLastDraw: false,
                    useFrame: false,
                });
                this.#lastValue = val;
                this.#firstTime = false;
            } else {
                this.#updateStyle(val);
            }

            MobCore.useNextTick(() => {
                if (this.#onTickCallback)
                    this.#onTickCallback({ value: val, parentIsMoving: true });
            });
        });

        this.#unsubscribeOnComplete = this.#motion.onComplete(({ val }) => {
            this.#force3D = false;

            if (
                this.#propierties === MobScrollerConstant.PROP_TWEEN &&
                this.#tween?.draw
            ) {
                this.#tween.draw({
                    partial: val,
                    isLastDraw: true,
                    useFrame: false,
                });
            } else {
                this.#updateStyle(val);
            }

            MobCore.useNextTick(() => {
                if (this.#onTickCallback)
                    this.#onTickCallback({ value: val, parentIsMoving: false });
            });
        });

        switch (this.#easeType) {
            case MobScrollerConstant.EASE_LERP: {
                if (this.#lerpConfig && 'updateVelocity' in this.#motion) {
                    this.#motion?.updateVelocity?.(this.#lerpConfig);
                }
                break;
            }

            case MobScrollerConstant.EASE_SPRING: {
                if (this.#springConfig && 'updateConfig' in this.#motion) {
                    this.#motion?.updateConfig?.(this.#springConfig);
                }
                break;
            }
        }
    }

    #calcRangeAndUnitMiusure() {
        if (this.#dynamicRange) {
            const range = this.#dynamicRange();
            this.#numericRange = Number.isNaN(range) ? 0 : range;
            this.#unitMisure = MobScrollerConstant.PX;
        } else {
            const str = String(this.#range);

            /**
             * Validate value and return value or 0px.
             *
             * Check if px|vw|deg or other is associated with the right props Es: rotate have a value like '45deg'
             */
            const strParsed = checkStringRangeOnPropierties(
                str,
                this.#propierties
            );

            /**
             * - Disable `prefer-number-coercion`, value should be number + string.
             * - Extract number forms string
             * - "-100px" -> -100
             * - ".5vh" -> 0.5
             * - " 50 px" -> 50
             */

            // eslint-disable-next-line unicorn/prefer-number-coercion
            const value = Number.parseFloat(str);
            this.#numericRange = Number.isNaN(value) ? 0 : value;

            /**
             * Get px|vw|etc...
             */
            this.#unitMisure = getRangeUnitMisure(strParsed);
        }
    }

    #calcFixedLimit() {
        const screenUnit = this.#scrollerHeight / 100;

        // Check if there is a function that return a start value dynamically
        if (
            this.#dynamicStart &&
            this.#dynamicStart?.position &&
            this.#dynamicStart?.value?.() !== undefined
        ) {
            const { position, value: fn } = this.#dynamicStart;
            const valueResult = fn();
            if (!Number.isNaN(valueResult)) {
                this.#start = `${position} ${valueResult}px`;
            }
        }

        // Get position ( es: 'bottom'),
        // Get processed value ( based on px || vh || vw)
        // Get additional val ( +height -halfHeight etc ..)
        const {
            value: startPoint,
            additionalVal: additionalStartVal,
            position: startPosition,
        } = getStartPoint(screenUnit, this.#start, this.#direction);

        // Check if come from top or left
        this.#invertSide =
            startPosition === MobScrollerConstant.POSITION_TOP ||
            startPosition === MobScrollerConstant.POSITION_LEFT;

        // Add/subtract with height or half value
        this.#startPoint = processFixedLimit(
            startPoint,
            additionalStartVal,
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? this.#height
                : this.#width,
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? this.#width
                : this.#height
        );

        // Check if there is a function that return a end value dynamically
        if (
            this.#dynamicEnd &&
            this.#dynamicEnd?.position &&
            this.#dynamicEnd?.value?.() !== undefined
        ) {
            const { position, value: fn } = this.#dynamicEnd;
            const valueResult = fn();
            if (!Number.isNaN(valueResult)) {
                this.#end = `${position} ${valueResult}px`;
            }
        }

        // Get position ( es: 'bottom'),
        // Get processed value ( based on px || vh || vw)
        // Get additional val ( +height -halfHeight etc ..)
        const {
            value: endPoint,
            additionalVal: additionalEndVal,
            position: endPosition,
        } = getEndPoint(
            screenUnit,
            this.#end,
            this.#startPoint,
            this.#scrollerHeight,
            this.#invertSide,
            this.#direction
        );

        // Get positive or negative multiplier to add or subtract value basedto the position
        const multiplier = (() => {
            if (this.#invertSide) {
                return endPosition === MobScrollerConstant.POSITION_BOTTOM ||
                    endPosition === MobScrollerConstant.POSITION_RIGHT
                    ? -1
                    : 1;
            }

            return endPosition === MobScrollerConstant.POSITION_BOTTOM ||
                endPosition === MobScrollerConstant.POSITION_RIGHT
                ? 1
                : -1;
        })();

        // Add/subtract with height or half value
        this.#endPoint = processFixedLimit(
            endPoint,
            additionalEndVal,
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? this.#height * multiplier
                : this.#width * multiplier,
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? this.#width * multiplier
                : this.#height * multiplier
        );

        this.#setMarker();

        // From left to right or top to bottom
        // the botom or right side of item sollide with start point
        if (this.#invertSide) this.#startPoint -= this.#height;
    }

    #setMarker() {
        if (!this.#marker) {
            return;
        }

        // Add Marker
        const { startMarker, endMarker } = MobScrollerMarker({
            startMarker: this.#startMarker,
            endMarker: this.#endMarker,
            startPoint: this.#startPoint,
            endPoint: this.#endPoint,
            screen: this.#screen,
            direction: this.#direction,
            invertSide: this.#invertSide,
            label: this.#marker,
        });

        this.#startMarker = startMarker;
        this.#endMarker = endMarker;
    }

    #calcOffset() {
        const el = this.#trigger ?? this.#item;

        if (!el) return;

        let x = 0;
        let y = 0;
        let z = 0;

        if (this.#trigger) {
            x = getTranslateValues(this.#trigger)?.x ?? 0;
            y = getTranslateValues(this.#trigger)?.y ?? 0;
            z = getTranslateValues(this.#trigger)?.z ?? 0;
        }

        /**
         * Reset transform for get right offset value if transform is applied itself
         *
         * @ts-ignore all element is not window ( check the if statement ).
         */
        el.style.transform = '';

        if (this.#direction === MobScrollerConstant.DIRECTION_VERTICAL) {
            this.#offset =
                this.#scroller === globalThis
                    ? Math.trunc(offset(el).top)
                    : Math.trunc(offset(el).top) -
                      offset(/** @type {HTMLElement} */ (this.#scroller)).top;
        } else {
            this.#offset =
                this.#scroller === globalThis
                    ? Math.trunc(offset(el).left)
                    : Math.trunc(offset(el).left) -
                      offset(/** @type {HTMLElement} */ (this.#scroller)).left;
        }

        if (this.#screen && this.#screen !== globalThis) {
            this.#offset -=
                this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                    ? Math.trunc(
                          offset(/** @type {HTMLElement} */ (this.#screen)).top
                      )
                    : Math.trunc(
                          position(/** @type {HTMLElement} */ (this.#screen))
                              .left
                      );
        }

        if (this.#trigger && (x !== 0 || y !== 0 || z !== 0)) {
            this.#trigger.style.transform = `translate3D(${x}px, ${y}px, ${z}px)`;
        }
    }

    #calcScreenPosition() {
        if (this.#screen === globalThis || !this.#screen) return;

        /**
         * @ts-ignore all element is not window ( check the if statement ).
         */
        this.#screenPosition =
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? Math.trunc(
                      offset(/** @type {HTMLElement} */ (this.#screen)).top
                  )
                : Math.trunc(
                      position(/** @type {HTMLElement} */ (this.#screen)).left
                  );
    }

    #calcHeight() {
        const el = this.#trigger ?? this.#item;

        if (!el) return;

        this.#height =
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? Math.trunc(el.offsetHeight)
                : Math.trunc(el.offsetWidth);
    }

    #calcWidth() {
        const el = this.#trigger ?? this.#item;

        if (!el) return;

        this.#width =
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? Math.trunc(el.offsetWidth)
                : Math.trunc(el.offsetHeight);
    }

    #getScrollerOffset() {
        if (!this.#scroller) return;

        if (this.#scroller === globalThis) {
            this.#scrollerScroll =
                this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                    ? this.#scroller.scrollY
                    : this.#scroller.scrollX;
        } else {
            this.#scrollerScroll =
                this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                    ? -offset(/** @type {HTMLElement} */ (this.#scroller)).top
                    : -offset(/** @type {HTMLElement} */ (this.#scroller)).left;
        }
    }

    #getScreenHeight() {
        if (!this.#screen) return;

        this.#windowInnerWidth = window.innerWidth;
        this.#windowInnerHeight = window.innerHeight;

        /**
         * @ts-ignore all element is not window ( check the if statement ).
         */
        if (this.#screen === globalThis) {
            this.#scrollerHeight =
                this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                    ? window.innerHeight
                    : window.innerWidth;
        } else {
            this.#scrollerHeight =
                this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                    ? // @ts-ignore
                      Math.trunc(this.#screen.offsetHeight)
                    : // @ts-ignore
                      Math.trunc(this.#screen.offsetWidth);
        }
    }

    /**
     * @param {number | undefined} value
     */
    #getScrollValueOnMove(value) {
        if (value === undefined) return;
        return this.#screen === globalThis
            ? value
            : value + this.#screenPosition;
    }

    /**
     * @param {number} [scrollVal]
     */
    #updateEndValue(scrollVal) {
        if (!mq[this.#queryType](this.#breakpoint)) return;

        /**
         * Value from move() ( 0 included: parent at start ), otherwise read the scroller.
         */
        if (scrollVal === undefined) {
            this.#getScrollerOffset();
        } else {
            this.#scrollerScroll = -scrollVal;
        }

        this.#isInViewport = checkIfisInViewport({
            offset: this.#offset,
            height: this.#height,
            gap: this.#gap,
            wScrollTop: this.#scrollerScroll,
            wHeight: this.#scrollerHeight,
        });

        // Skip motion default with limiterOff not active
        if (
            !this.#isInViewport &&
            !this.#limiterOff &&
            this.#type === MobScrollerConstant.TYPE_PARALLAX
        )
            return;

        if (this.#pin && this.#pinInstance) {
            this.#pinInstance.onScroll(this.#scrollerScroll);
        }

        switch (this.#type) {
            case MobScrollerConstant.TYPE_SCROLLTRIGGER: {
                this.#endValue = getRoundedValue(this.#getFixedValue());
                break;
            }

            default: {
                switch (this.#propierties) {
                    case MobScrollerConstant.PROP_OPACITY: {
                        this.#endValue = getRoundedValue(
                            this.#getOpacityValue()
                        );
                        break;
                    }

                    default: {
                        this.#endValue = Number.isNaN(
                            // @ts-ignore
                            Number.parseInt(this.#align)
                        )
                            ? getRoundedValue(this.#getIsNaNValue() / 2)
                            : getRoundedValue(this.#getIsANumberValue() / 2);
                        break;
                    }
                }
            }
        }

        /**
         * Get reverse value
         */
        const reverseValue =
            this.#reverse &&
            this.#type !== MobScrollerConstant.TYPE_SCROLLTRIGGER
                ? getRetReverseValue(this.#propierties, this.#endValue)
                : this.#endValue;

        /**
         * Get switch after 0 value for non scrolTrigger
         */
        this.#endValue =
            this.#type === MobScrollerConstant.TYPE_SCROLLTRIGGER
                ? reverseValue
                : this.#getSwitchAfterZeroValue(reverseValue);
    }

    /**
     * @param {number} [scrollVal]
     */
    #easeRender(scrollVal) {
        if (!mq[this.#queryType](this.#breakpoint)) return;

        this.#updateEndValue(scrollVal);

        // Skip motion fixed type
        if (
            !this.#fixedShouldRender &&
            !this.#firstTime &&
            this.#type === MobScrollerConstant.TYPE_SCROLLTRIGGER
        )
            return;

        // Skip motion default type
        if (
            !this.#isInViewport &&
            !this.#firstTime &&
            this.#type === MobScrollerConstant.TYPE_PARALLAX
        )
            return;

        // Maybe a destroy method is callad during animation, so check if exist.
        if (!this.#motion) return;

        // First time render with no easing
        const action =
            this.#firstTime && !this.#animateAtStart ? 'set' : 'goTo';

        void this.#motion
            [action]({ val: this.#endValue }, this.#motionParameters)
            .catch(() => {});
    }

    /**
     * @param {object} params
     * @param {boolean} [params.forceRender]
     * @param {boolean} [params.parentIsMoving]
     * @returns {void}
     */
    #noEasingRender({ forceRender = false, parentIsMoving = false } = {}) {
        if (!mq[this.#queryType](this.#breakpoint)) return;

        MobCore.useFrame(() => {
            /**
             * Skip unnecessary rendering ( no control from outside )
             */
            if (
                !forceRender &&
                (this.#endValue === this.#lastValue || !this.#isInViewport)
            )
                return;

            /**
             * Set force3D if is not control from outside.
             */
            if (!this.#disableForce3D && !this.#iSControlledFromOutside)
                this.#force3D = !forceRender;

            /**
             * Set force3D if is control from outside.
             */
            if (!this.#disableForce3D && this.#iSControlledFromOutside)
                this.#force3D = parentIsMoving && this.#isInViewport;

            /**
             * Draw
             */
            if (this.#propierties === MobScrollerConstant.PROP_TWEEN) {
                this.#tween.draw({
                    partial: this.#endValue,
                    isLastDraw: !this.#force3D,
                    useFrame: false,
                });
                this.#lastValue = this.#endValue;
                this.#firstTime = false;
            } else {
                this.#updateStyle(this.#endValue);
            }

            /**
             * Children
             */
            MobCore.useNextTick(() => {
                if (this.#onTickCallback)
                    this.#onTickCallback({
                        value: this.#endValue,
                        parentIsMoving: this.#force3D,
                    });
            });
        });
    }

    #getFixedValue() {
        /*
         * PASSO 1: Calcolo della distanza percorsa (partials)
         *
         * Geometria di riferimento:
         * - this.#scrollerScroll: posizione assoluta dello scroll (0 = top del documento)
         * - this.#scrollerHeight: altezza del viewport (o container screen)
         * - this.#offset: posizione assoluta del top/left dell'elemento trigger rispetto al documento
         * - this.#startPoint: distanza dal bordo viewport dove inizia l'animazione (in px)
         * - this.#endPoint: lunghezza totale della traccia di animazione (in px)
         * - this.#invertSide: boolean che indica se l'animazione procede dal top/left verso il basso/dx (true)
         *   o dal bottom/right verso l'alto/sx (false)
         *
         * Logica invertSide = false (default: bottom → top):
         * L'animazione inizia quando il TOP dell'elemento tocca il BOTTOM del viewport meno startPoint.
         * this.#scrollerScroll + this.#scrollerHeight rappresenta la posizione Y del bottom del viewport.
         * Sottraendo (this.#offset + this.#endPoint) otteniamo quanto il bottom del viewport ha "superato"
         * il punto finale dell'animazione.
         * Il risultato è negativo: più scorriamo verso il basso (aumenta scroll), più il valore diventa
         * negativo (ci avviciniamo all'elemento).
         *
         * Logica invertSide = true (top → bottom):
         * L'animazione inizia quando il BOTTOM dell'elemento tocca il TOP del viewport più startPoint.
         * Il calcolo inverte la logica per considerare la distanza dal top del viewport.
         * -(scroll + start + end - (offset + end)) semplifica a -(scroll + start - offset)
         * Ovvero: quanto lo scroll ha superato la posizione (offset - start).
         */
        const partials = this.#invertSide
            ? -(
                  this.#scrollerScroll +
                  this.#startPoint +
                  this.#endPoint -
                  (this.#offset + this.#endPoint)
              )
            : -(
                  this.#scrollerScroll +
                  this.#scrollerHeight -
                  this.#startPoint -
                  (this.#offset + this.#endPoint)
              );

        /*
         * PASSO 2: Normalizzazione sul range utente
         *
         * maxVal: Il valore massimo che l'animazione deve raggiungere, espresso nell'unità utente.
         * Esempio: se range = "100px" o "100deg", numericRange = 100.
         * La formula scala linearmente: se endPoint (px) corrisponde al 100% dell'animazione,
         * allora ogni pixel di endPoint vale (numericRange/100).
         *
         * partialVal: Quanto abbiamo "consumato" dell'animazione nell'unità utente.
         * partials è in px (o unità screen), lo convertiamo nella scala dell'utente.
         * Nota: partials è tipicamente negativo quando siamo "prima" dell'inizio animazione
         * e diventa positivo (o meno negativo) avvicinandoci al punto finale.
         */
        const maxVal = (this.#endPoint / 100) * this.#numericRange;
        const partialVal = (partials / 100) * this.#numericRange;

        /*
         * PASSO 3: Orientamento del valore (reverse vs invertSide)
         *
         * Due flag indipendenti che controllano 4 combinazioni:
         *
         * reverse: Inverte il senso di crescita dell'animazione.
         * - Normalmente: scroll avanti → valore cresce da 0 a maxVal
         * - Con reverse: scroll avanti → valore decresce da maxVal a 0
         *
         * invertSide: Cambia il sistema di riferimento (da dove misuriamo).
         * - false: Misuriamo quanto manca ad arrivare (maxVal - progresso)
         * - true: Misuriamo quanto abbiamo fatto (progresso diretto)
         *
         * Tabella risultati:
         * reverse=false, invert=false: valore = maxVal - partialVal (scroll giù → valore su)
         * reverse=true,  invert=false: valore = partialVal          (scroll giù → valore giù, ma da max a 0 scende)
         * reverse=false, invert=true:  valore = partialVal          (scroll giù → valore giù, da 0 a max sale)
         * reverse=true,  invert=true:  valore = maxVal - partialVal (scroll giù → valore su, ma max a 0, inverte segno)
         *
         * Nota: partialVal in realtà contiene il "delta" di avvicinamento, non la posizione assoluta.
         * Quando invertSide=false, valori più negativi di partialVal (siamo lontani) devono dare 0,
         * quindi facciamo maxVal - partialVal.
         */
        const valePerDirections = (() => {
            if (this.#reverse) {
                return this.#invertSide ? maxVal - partialVal : partialVal;
            }

            return this.#invertSide ? partialVal : maxVal - partialVal;
        })();

        /*
         * PASSO 4: Clamping (limitazione ai bordi)
         *
         * L'animazione non deve superare i limiti 0 e maxVal (o maxVal e 0 se maxVal è negativo).
         * Il valore negativo finale (-clamp) serve per uniformare la convenzione CSS:
         * - translateY(-100px) muove verso l'alto
         * - rotate(-45deg) ruota in senso antiorario
         * - scale(0.5) rimpicciolisce (ma qui è gestito diversamente in #updateStyle)
         *
         * Se maxVal > 0 (animazione crescente): limitiamo tra 0 e maxVal
         * Se maxVal < 0 (animazione negativa, es: "rotate -45deg"): limitiamo tra maxVal e 0
         */
        const clampValue =
            maxVal > 0
                ? -clamp(valePerDirections, 0, maxVal)
                : -clamp(valePerDirections, maxVal, 0);

        /*
         * PASSO 5: Ottimizzazione rendering (skip frame identici)
         *
         * Se il valore clampato è identico al frame precedente (stessa posizione di scroll
         * e stessa geometria), non serve ricalcolare stili o emitter.
         * Questo salva cicli CPU su scroll lenti o fermi.
         */
        this.#fixedShouldRender = this.#prevFixedClamp !== clampValue;
        this.#prevFixedClamp = clampValue;
        if (!this.#fixedShouldRender && !this.#firstTime) return this.#endValue;

        /*
         * PASSO 6: Conversione in percentuale standard (0-100%)
         *
         * Indipendentemente dall'unità utente (px, deg, scale), convertiamo in una percentuale
         * normalizzata della durata totale dell'animazione.
         * Questo standardizza il calcolo per le diverse proprietà CSS in #updateStyle.
         *
         * Esempio: se endPoint = 800px e numericRange = 100px, maxVal = 800.
         * Se siamo a 400px di scroll nella zona attiva, clampValue ≈ -400.
         * percentValue = (-400 * 100) / 800 = -50%.
         */
        const percentValue = (clampValue * 100) / this.#endPoint;

        /*
         * PASSO 7: Emissione eventi di lifecycle
         *
         * valePerDirections (valore grezzo prima del clamp) determina le transizioni:
         * - valePerDirections ≤ 0: Prima dell'inizio (non ancora entrati)
         * - 0 < valePerDirections < maxVal: Dentro la zona attiva
         * - valePerDirections ≥ maxVal: Dopo il completamento (usciti)
         *
         * Confrontando con prevValue possiamo determinare:
         * - Entrata da sopra: prev ≤ 0 e current > 0
         * - Entrata da sotto: prev ≥ max e current < max (ma > 0)
         * - Uscita verso basso: prev < max e current ≥ max
         * - Uscita verso alto: prev > 0 e current ≤ 0
         */
        if (
            this.#onEnter ||
            this.#onEnterBack ||
            this.#onLeave ||
            this.#onLeaveBack
        ) {
            MobScrollerEmitter({
                prevValue: this.#prevFixedRawValue,
                value: valePerDirections, // Usiamo il valore grezzo per rilevare transizioni precise
                maxVal: maxVal,
                onEnter: this.#onEnter,
                onEnterBack: this.#onEnterBack,
                onLeave: this.#onLeave,
                onLeaveBack: this.#onLeaveBack,
            });
        }

        /**
         * Aggiorniamo lo stato per il prossimo frame
         */
        this.#prevFixedRawValue = valePerDirections;

        /*
         * PASSO 8: Conversione finale per proprietà specifiche
         *
         * A seconda della proprietà animata, interprettiamo la percentuale diversamente:
         *
         * - y/x/rotate: La percentuale rappresenta la progressione diretta
         * - scale/opacity: Rappresentano moltiplicatori (1.0 = default)
         *
         * Per scale/opacity: il valore va da 1 (0%) a (1 - percent) (100%)
         * Per esempio con range scale 0.5: 1 - 0.5 = 0.5 (rimpicciolisce a metà)
         *
         * Per y/x/rotate: il valore è la percentuale diretta negata (-percent)
         * che verrà poi moltiplicata per le unità (px, vh, deg) in #getHVval()
         */
        switch (this.#propierties) {
            case MobScrollerConstant.PROP_HORIZONTAL:
            case MobScrollerConstant.PROP_VERTICAL: {
                return this.#getHVval(percentValue);
            }

            case MobScrollerConstant.PROP_SCALE:
            case MobScrollerConstant.PROP_SCALE_X:
            case MobScrollerConstant.PROP_SCALE_Y:
            case MobScrollerConstant.PROP_OPACITY: {
                return 1 - percentValue;
            }

            default: {
                return -percentValue;
            }
        }
    }

    /**
     * @param {number} percent
     */
    #getHVval(percent) {
        switch (this.#unitMisure) {
            case MobScrollerConstant.VW: {
                return (this.#windowInnerWidth / 100) * -percent;
            }

            case MobScrollerConstant.VH: {
                return (this.#windowInnerHeight / 100) * -percent;
            }

            case MobScrollerConstant.WPERCENT: {
                return this.#direction ===
                    MobScrollerConstant.DIRECTION_VERTICAL
                    ? (this.#width / 100) * -percent
                    : (this.#height / 100) * -percent;
            }

            case MobScrollerConstant.HPERCENT: {
                return this.#direction ===
                    MobScrollerConstant.DIRECTION_VERTICAL
                    ? (this.#height / 100) * -percent
                    : (this.#width / 100) * -percent;
            }

            default: {
                return -percent;
            }
        }
    }

    #getOpacityValue() {
        const vhLimit = (this.#scrollerHeight / 100) * this.#opacityEnd;
        const vhStart =
            this.#scrollerHeight -
            (this.#scrollerHeight / 100) * this.#opacityStart;

        const value =
            this.#align == MobScrollerConstant.ALIGN_START
                ? -(-this.#scrollerScroll)
                : -(this.#scrollerScroll + vhLimit - this.#offset);

        const valClamped =
            this.#align == MobScrollerConstant.ALIGN_START
                ? 1 - value / this.#offset
                : 1 - value / (this.#scrollerHeight - vhStart - vhLimit);

        return clamp(valClamped, 0, 1);
    }

    #getIsNaNValue() {
        const valuetoNumber = Number(this.#range);
        const rangeNumber = Number.isNaN(valuetoNumber) ? 0 : valuetoNumber;

        const documentHeight =
            this.#direction === MobScrollerConstant.DIRECTION_VERTICAL
                ? document.documentElement.scrollHeight
                : document.documentElement.scrollWidth;

        // Prefixed align
        switch (this.#align) {
            case MobScrollerConstant.ALIGN_START: {
                return (
                    (this.#scrollerScroll + this.#screenPosition) / rangeNumber
                );
            }

            case MobScrollerConstant.ALIGN_TOP:
            case MobScrollerConstant.ALIGN_LEFT: {
                return (this.#scrollerScroll - this.#offset) / rangeNumber;
            }

            case MobScrollerConstant.ALIGN_CENTER: {
                return (
                    (this.#scrollerScroll +
                        (this.#scrollerHeight / 2 - this.#height / 2) -
                        this.#offset) /
                    rangeNumber
                );
            }

            case MobScrollerConstant.ALIGN_BOTTOM:
            case MobScrollerConstant.ALIGN_RIGHT: {
                return (
                    (this.#scrollerScroll +
                        (this.#scrollerHeight - this.#height) -
                        this.#offset) /
                    rangeNumber
                );
            }

            case MobScrollerConstant.ALIGN_END: {
                return (
                    -(
                        documentHeight -
                        (this.#scrollerScroll + this.#scrollerHeight)
                    ) / rangeNumber
                );
            }

            default: {
                return 0;
            }
        }
    }

    /**
     * Here the value is a number.
     *
     * - Align is a percentage of the screen measured from the bottom edge ( 0 = bottom, 100 = top ).
     * - Neutral position ( 0 ): the top edge of the element is at `align`% from the bottom of the screen.
     */
    #getIsANumberValue() {
        const align = Number(this.#align);
        const range = Number(this.#range);

        return (
            (this.#scrollerScroll +
                (this.#scrollerHeight / 100) * (100 - align) -
                this.#offset) /
            range
        );
    }

    /**
     * @param {number} value
     */
    #getSwitchAfterZeroValue(value) {
        return getValueOnSwitch({
            switchPropierties: this.#onSwitch,
            isReverse: this.#reverse,
            value,
        });
    }

    /**
     * @param {number} value
     */
    #updateStyle(value) {
        this.#lastValue = value;
        this.#firstTime = false;

        // @ts-ignore
        const el = this.#applyTo || this.#item;
        if (!el || this.#shouldTrackOnlyEvents) return;

        const force3DStyle = this.#force3D ? 'translate3D(0px, 0px, 0px)' : '';

        /**
         * If frame drop ia lot (2/5) activate 'will-change: transform;'
         */
        this.#willChangeIsActive = this.#useWillChange
            ? MobCore.mustMakeSomething()
            : false;
        const propiertiesToWillChange =
            this.#willChangeIsActive && this.#force3D ? 'transform' : '';

        /**
         * If frame drop a little (1/5) remove decimal. Used by transform ( not scale ).
         */
        const valueParsed = MobCore.shouldMakeSomething()
            ? Math.round(value)
            : value;

        switch (this.#propierties) {
            case MobScrollerConstant.PROP_VERTICAL: {
                el.style.transform = `${force3DStyle} translateY(${valueParsed}px)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_HORIZONTAL: {
                el.style.transform = `${force3DStyle} translateX(${valueParsed}px)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_ROTATE: {
                el.style.transform = `${force3DStyle} rotate(${valueParsed}deg)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_ROTATEY: {
                el.style.transform = `${force3DStyle} rotateY(${valueParsed}deg)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_ROTATEX: {
                el.style.transform = `${force3DStyle} rotateX(${valueParsed}deg)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_ROTATEZ: {
                el.style.transform = `${force3DStyle} rotateZ(${valueParsed}deg)`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_OPACITY: {
                el.style.opacity = String(value);
                break;
            }

            case MobScrollerConstant.PROP_SCALE: {
                const scaleVal =
                    this.#type === MobScrollerConstant.TYPE_SCROLLTRIGGER
                        ? value
                        : 1 + value / 1000;
                el.style.transform = `${force3DStyle} scale(${scaleVal})`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_SCALE_X: {
                const scaleVal =
                    this.#type === MobScrollerConstant.TYPE_SCROLLTRIGGER
                        ? value
                        : 1 + value / 1000;
                el.style.transform = `${force3DStyle} scaleX(${scaleVal})`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            case MobScrollerConstant.PROP_SCALE_Y: {
                const scaleVal =
                    this.#type === MobScrollerConstant.TYPE_SCROLLTRIGGER
                        ? value
                        : 1 + value / 1000;
                el.style.transform = `${force3DStyle} scaleY(${scaleVal})`;
                el.style.willChange = propiertiesToWillChange;
                break;
            }

            default: {
                // @ts-ignore
                el.style[this.#propierties.toLowerCase()] = `${value}px`;
                break;
            }
        }
    }

    /**
     * Reset sequencer/parallaxTween style
     *
     * @param {HTMLElement | null} item
     */
    #resetTweenStyle(item) {
        // @ts-ignore
        if (item && this.#tween) item.style = '';
    }

    /**
     * Reset default style
     */
    #getResetStyle() {
        if (this.#shouldTrackOnlyEvents) return;

        switch (this.#propierties) {
            case MobScrollerConstant.PROP_VERTICAL:
            case MobScrollerConstant.PROP_HORIZONTAL:
            case MobScrollerConstant.PROP_ROTATE:
            case MobScrollerConstant.PROP_ROTATEY:
            case MobScrollerConstant.PROP_ROTATEX:
            case MobScrollerConstant.PROP_ROTATEZ:
            case MobScrollerConstant.PROP_SCALE:
            case MobScrollerConstant.PROP_SCALE_X:
            case MobScrollerConstant.PROP_SCALE_Y: {
                return {
                    transform: ``,
                };
            }

            case MobScrollerConstant.PROP_OPACITY: {
                return { opacity: `` };
            }

            default: {
                return { [this.#propierties.toLowerCase()]: `` };
            }
        }
    }

    /**
     * Initialize instance
     */
    init() {
        if (this.#isInzialized) {
            console.warn(
                'Parallax/scrollTrigger: The init() method cannot be launched more than once. If you are passing the instance to components like horizontalScroller or smoothScroller via the children property, they will initialize the instance.'
            );
            return;
        }

        this.#isInzialized = true;
        this.#setMotion();
        this.#calcScreenPosition();
        this.#calcOffset();
        this.#calcHeight();
        this.#calcWidth();
        this.#getScreenHeight();
        this.setPerspective();

        if (this.#propierties === MobScrollerConstant.PROP_TWEEN) {
            this.#range = this.#tween?.getDuration
                ? this.#tween.getDuration()
                : 0;
            this.#dynamicRange = () => this.#range;
            this.#tween?.inzializeStagger?.();
        }

        if (this.#type == MobScrollerConstant.TYPE_SCROLLTRIGGER) {
            this.#limiterOff = true;
            this.#calcRangeAndUnitMiusure();
            this.#calcFixedLimit();
        }

        /**
         * If scroller is !== window the instance is controlled by another component Use move() methods to control
         * children
         */
        if (this.#ease) {
            /**
             * Force transform3D onscroll start
             */
            this.#unsubscribeScrollStart = MobCore.useScrollStart(() => {
                if (!this.#disableForce3D) this.#force3D = true;
            });

            /**
             * Avoid error with scroll module operation Clean render at the end of the scroll
             */
            this.#unsubscribeScrollEnd = MobCore.useScrollEnd(() => {
                MobCore.useFrame(() => {
                    MobCore.useNextTick(() => {
                        this.#easeRender();
                    });
                });
            });

            if (this.#scroller === globalThis) {
                this.#unsubscribeScroll = getScrollFunction({
                    pin: this.#pin,
                    ease: this.#ease,
                    useThrottle: this.#useThrottle,
                    callback: () => {
                        this.#easeRender();
                    },
                });
            }

            /**
             * First render
             */
            this.#easeRender();
        }

        if (!this.#ease) {
            if (this.#scroller === globalThis) {
                this.#unsubscribeScroll = getScrollFunction({
                    pin: this.#pin,
                    ease: this.#ease,
                    useThrottle: this.#useThrottle,
                    callback: () => {
                        this.#updateEndValue();
                        this.#noEasingRender();
                    },
                });
            }

            /**
             * First render
             */
            this.#updateEndValue();
            this.#noEasingRender();

            /**
             * Execute render on scrollEnd to remove 3Dtransform
             */
            this.#unsubscribeScrollEnd = MobCore.useScrollEnd(() => {
                /**
                 * Force draw no 3d on scroll end with no ease.
                 */
                this.#noEasingRender({ forceRender: true });
            });
        }

        /**
         * Initialize marker
         */
        if (this.#scroller !== globalThis && this.#marker) {
            this.#unsubscribeMarker = MobCore.useScroll(() => {
                // Refresh marker
                this.#calcFixedLimit();
            });
        }

        /**
         * Initialize refresh
         */
        this.#unsubscribeResize = MobCore.useResize(({ horizontalResize }) => {
            if (horizontalResize) this.refresh();
        });

        /**
         * Initialize pin
         */
        if (!this.#pin) {
            return;
        }

        this.#pinInstance = new MobScrollerPin();

        if (mq[this.#queryType](this.#breakpoint)) {
            MobCore.useNextTick(() => {
                this.#getScrollerOffset();
                this.#pinInstance?.init(this.#getPinParams());
                this.#pinInstance?.onScroll(this.#scrollerScroll);
            });
        }
    }

    /**
     * @param {HTMLElement | typeof globalThis} scroller
     */
    setScroller(scroller) {
        this.#scroller = domNodeIsValidAndReturnElOrWin(scroller, true);
    }

    /**
     * @param {HTMLElement | typeof globalThis} screen
     */
    setScreen(screen) {
        this.#screen = domNodeIsValidAndReturnElOrWin(screen, true);
    }

    /**
     * @param {string} direction
     */
    setDirection(direction) {
        this.#direction = directionIsValid(direction, 'Parallax/Scrolltrigger');
    }

    /**
     * @param {import('../../utils/type.js').MqValues} breakpoint
     */
    setBreakPoint(breakpoint) {
        this.#breakpoint = breakpointIsValid(
            breakpoint,
            'breakpoint',
            'Parallax/Scrolltrigger'
        );
    }

    /**
     * @param {import('../../utils/type.js').MqAction} queryType
     */
    setQueryType(queryType) {
        this.#queryType = breakpointTypeIsValid(
            queryType,
            'queryType',
            'Parallax/Scrolltrigger'
        );
    }

    /**
     * @private
     */
    setPerspective() {
        if (!(this.#perspective && this.#item && this.#item.parentNode)) {
            return;
        }

        const style = {
            perspective: `${this.#perspective}px`,
            'transform-style': 'preserve-3d',
        };
        const parent = this.#item.parentNode;
        // @ts-ignore
        Object.assign(parent.style, style);
    }

    /**
     * Recalculate positions and align all values
     */
    refresh() {
        if (this.#pin && this.#pinInstance) this.#pinInstance.destroy();

        this.#calcScreenPosition();
        this.#calcOffset();
        this.#calcHeight();
        this.#calcWidth();
        this.#getScreenHeight();

        if (this.#type == MobScrollerConstant.TYPE_SCROLLTRIGGER) {
            this.#calcFixedLimit();
            if (this.#dynamicRange) this.#calcRangeAndUnitMiusure();

            if (
                this.#pin &&
                this.#pinInstance &&
                mq[this.#queryType](this.#breakpoint)
            ) {
                this.#pinInstance?.init(this.#getPinParams());
            }
        }
        //
        // reset value to update animation after resize
        this.#lastValue = undefined;
        this.#firstTime = true;

        //
        if (mq[this.#queryType](this.#breakpoint)) {
            if (this.#ease) {
                this.#easeRender();
            } else {
                this.#updateEndValue();

                // Disable 3d transform at first render after refresh.
                this.#noEasingRender({ forceRender: true });
            }
        } else {
            if (this.#ease) this.#motion?.stop?.();

            // Reset Style
            // For tween is necessary reset inside tween callback
            MobCore.useFrameIndex(() => {
                if (this.#applyTo) {
                    this.#resetTweenStyle(this.#applyTo);
                    Object.assign(this.#applyTo.style, this.#getResetStyle());
                } else {
                    this.#resetTweenStyle(this.#item);
                    if (this.#item)
                        Object.assign(this.#item.style, this.#getResetStyle());
                }
            }, 3);
        }
    }

    /**
     * Permette di pilotare un'istanza MobScroller da un'altra istanza (parent), tipicamente utilizzato in scenari come
     * horizontal scrolling con parallax interni, smooth scroll virtuali che controllano animazioni interne, o timeline
     * sincronizzate.
     *
     * **Meccanismo Force3D e Ottimizzazione GPU**
     *
     * Quando un'istanza è controllata esternamente (iSControlledFromOutside = true), la gestione del force3D
     * (translateZ(0)) viene delegata al parent attraverso il parametro parentIsMoving:
     *
     * 1. ParentIsMoving = true + isInViewport = true:
     *
     *    - Attiva this.#force3D = true
     *    - Applica transform: translate3d(...) forzando il layer compositing GPU
     *    - Previene tearing e jitter durante lo scroll rapido
     * 2. ParentIsMoving = false (scroll fermo):
     *
     *    - Disattiva force3D (this.#force3D = false)
     *    - Il browser può liberare risorse GPU
     *    - Permette il repainting ottimizzato per interazioni statiche (hover, click)
     *
     * Questo meccanismo è essenziale perché in uno scenario con molti elementi animati (es. 50+ parallax in una
     * sezione), tenere force3D sempre attivo saturerebbe la GPU. Invece, lo attiviamo selettivamente solo quando il
     * parent segnala "sto scorrendo".
     *
     * **Flusso di rendering**
     *
     * - Se ease = true: il valore viene passato a #easeRender() che lo usa come target per MobLerp/MobSpring.
     *   L'interpolazione smooth garantisce fluidità anche a FPS variabili del parent. In questo caso parentIsMoving è
     *   ignorato perché il force3D viene gestito dal motore di interpolazione che mantiene force3D attivo durante tutta
     *   la transizione.
     * - Se ease = false: il valore viene processato immediatamente da #noEasingRender(). In questo caso force3D dipende
     *   esclusivamente da parentIsMoving, diversamente dalla modalità autonoma dove force3D si attiva su scroll nativo
     *   e si disattiva su scroll end rilevato dal DOM.
     *
     * **Vantaggi architetturali**
     *
     * 1. Single Source of Truth: solo il parent legge il DOM (scrollLeft/Top/getBoundingClientRect), i figli ricevono
     *    valori pre-calcolati eliminando layout thrashing.
     * 2. Sync perfetta: parent e figli aggiornano nello stesso frame RAF, eliminando il lag tipico di sistemi basati su
     *    eventi scroll separati.
     * 3. Risparmio computazionale: se il child è fuori viewport (isInViewport = false), move() ritorna immediatamente
     *    senza calcolare valori o applicare stili, anche se chiamato ad ogni frame dal parent.
     *
     * **Note tecniche**
     *
     * - Se l'istanza ha un breakpoint disattivato (mq check fallito), move() ritorna immediatamente senza elaborare il
     *   valore.
     * - Il refresh del parent non refresha automaticamente i figli: ogni istanza mantiene la propria geometria e deve
     *   essere refreshata separatamente su resize.
     * - Se l'istanza ha uno screen custom diverso da window, il valore passato dal parent viene automaticamente
     *   compensato aggiungendo #screenPosition.
     *
     * @example
     *     ```javascript
     *
     *
     *     Control the instance from another scrollTrigger:
     *
     *     const myScroller = mobbu.createScrollTrigger({
     *         ...
     *         onTick: ({ value, parentIsMoving }) => {
     *             myInstance.move({ value, parentIsMoving });
     *         },
     *         ...
     *     });
     *     ```;
     *
     * @param {import('./type.js').MobScrollerMove} obj
     */
    move({ value, parentIsMoving = false }) {
        /**
         * 0 is a valid value ( parent at start ): skip only missing value.
         */
        if (value === undefined || !mq[this.#queryType](this.#breakpoint))
            return;
        this.#iSControlledFromOutside = true;
        const scrollVal = this.#getScrollValueOnMove(value);

        if (this.#ease) {
            this.#easeRender(scrollVal);
        } else {
            this.#updateEndValue(scrollVal);
            const forceRender =
                this.#isInViewport || this.#firstTime || undefined;
            this.#noEasingRender({ forceRender, parentIsMoving });
        }
    }

    /**
     * Trigger scrollStart event Used by smoothScroll to activate 3D if child (this) have ease = true
     */
    triggerScrollStart() {
        if (!this.#ease) return;
        if (!this.#disableForce3D) this.#force3D = true;
    }

    /**
     * Trigger scrollEnd event Used by smoothScroll to deactivate 3D if child (this) have ease = false
     */
    triggerScrollEnd() {
        if (this.#ease) return;

        this.#noEasingRender({ forceRender: true });
    }

    /**
     * Stop lerp|spring tween.
     */
    stopMotion() {
        this.#motion?.stop?.();
    }

    /**
     * Destroy instance
     */
    destroy() {
        this.#motion?.stop?.();
        this.#unsubscribeScroll();
        this.#unsubscribeScrollStart();
        this.#unsubscribeScrollEnd();
        this.#unsubscribeResize();
        this.#unsubscribeMotion();
        this.#unsubscribeOnComplete();
        this.#unsubscribeMarker();
        this.#motion?.destroy?.();
        // @ts-ignore
        this.#motion = null;

        this.#dynamicRange = () => {};
        if (this.#dynamicStart?.value) this.#dynamicStart.value = () => 0;
        if (this.#dynamicEnd?.value) this.#dynamicEnd.value = () => 0;

        this.#onEnter = () => {};
        this.#onEnterBack = () => {};
        this.#onLeave = () => {};
        this.#onLeaveBack = () => {};
        this.#onTickCallback = () => {};
        if (this.#pin && this.#pinInstance) this.#pinInstance?.destroy?.();
        if (this.#startMarker) this.#startMarker?.remove?.();
        if (this.#endMarker) this.#endMarker?.remove?.();
        this.#startMarker = undefined;
        this.#endMarker = undefined;
        this.#pinInstance = undefined;
        this.#endValue = 0;

        /**
         * Remove only the style applied by the instance.
         *
         * - Built-in propierties: the propierty ( transform / opacity ) and will-change, other inline styles are kept.
         * - Tween: style is written by the tween subscribers, unknown here: remove all inline style ( as refresh() out of
         *   breakpoint ).
         */
        const el = this.#applyTo ?? this.#item;
        if (el && 'style' in el) {
            if (this.#propierties === MobScrollerConstant.PROP_TWEEN) {
                this.#resetTweenStyle(el);
            } else {
                Object.assign(el.style, this.#getResetStyle() ?? {});
                el.style.willChange = '';
            }
        }

        /**
         * Remove HTMLELement reference.
         */
        this.#item = null;
        this.#scroller = null;
        this.#screen = null;
        this.#trigger = null;
        this.#applyTo = null;
    }
}
