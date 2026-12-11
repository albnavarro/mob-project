import { MobCore } from '../../../mob-core/index.js';
import MobTimeTween from '../../animation/tween/mob-time-tween.js';
import {
    easeTweenIsValid,
    valueIsBooleanAndReturnDefault,
    valueIsNumberAndReturnDefault,
} from '../../animation/utils/tween-action/tween-validation.js';
import { offset, isNode } from '../../../mob-core/utils/index.js';
import {
    FreezeMobPageScroll,
    UnFreezeAndUPdateMobPageScroll,
    UpdateMobPageScroll,
} from '../page-scroll/page-scroller.js';

/**
@type {import('../../animation/tween/type.js').EaseTypes}
*/
const defaultPreset = 'easeOutQuad';
const defaultDuration = 500;

/**
@type {MobTimeTween}
*/
const tween = new MobTimeTween({ ease: defaultPreset, data: { val: 0 } });

/**
@type {boolean}
*/
let isRunning = false;

/**
@type {boolean}
*/
let shouldUseOverflow = false;

/**
@type{() => void}
*/
const onComplete = () => {
    if (shouldUseOverflow) document.body.style.overflow = '';
    tween?.updateEase?.(defaultPreset);
    UnFreezeAndUPdateMobPageScroll();
};

/**
@type{() => void}
*/
const stopTween = () => {
    if (!isRunning) return;
    tween.stop();
};

/**
 * Scroll body to values or element.
 */
export const MobBodyScroll = (() => {
    /**
     * Init tween
     */
    tween.subscribe(({ val }) => {
        window.scrollTo({
            top: val,
            left: 0,
            behavior: 'auto',
        });

        UpdateMobPageScroll();
    });

    /**
     * Stop scrolling on mouseWheel, MouseDown, TouchStart.
     */
    MobCore.useMouseWheel(() => {
        stopTween();
    });

    MobCore.useMouseDown(() => {
        stopTween();
    });

    MobCore.useTouchStart(() => {
        stopTween();
    });

    /**
     * @example
     *     ```javascript
     *            bodyScroll.to(0, {
     *                duration: 1000,
     *                overflow: true,
     *                ease: 'easeInExpo',
     *            });
     *
     *            bodyScroll.to(myDomElement, {
     *                duration: 1000,
     *                overflow: true,
     *                ease: 'easeInExpo',
     *            });
     *
     *     ```;
     *
     * @param {Number | Element} target
     * @param {import('./type.js').MobBodyScroll} [data]
     */
    const to = async (target, data) => {
        if (typeof globalThis === 'undefined') return;

        const targetParsed = (() => {
            if (!target) return 0;

            // @ts-ignore
            const isValid = isNode(target) || MobCore.checkType(Number, target);

            if (!isValid) {
                console.warn(
                    `bodyScroll ${target} is not valid target, must be a node or a number`
                );
                return 0;
            }

            return isNode(target)
                ? offset(/** @type {HTMLElement} */ (target)).top
                : /** @type {number} */ (target);
        })();

        /**
         * Props
         */
        const durationParsed = valueIsNumberAndReturnDefault(
            data?.duration,
            'bodyScroll: duration',
            defaultDuration
        );

        /**
         * 0 is valid (immediate scroll). A negative value would be refused by the tween, that falls back to the global
         * tween duration: use the module default instead.
         */
        if (durationParsed < 0)
            console.warn(
                `bodyScroll: duration: '${durationParsed}' is not valid, must be a Number greater than or equal to 0`
            );

        const duration = durationParsed >= 0 ? durationParsed : defaultDuration;

        shouldUseOverflow = valueIsBooleanAndReturnDefault(
            data?.overflow,
            'bodyScroll: overflow',
            false
        );

        /**
         * Without ease (or with an invalid one, warning) use the module preset, not the global tween default:
         * easeTweenIsValid returns the global default when ease is missing or invalid.
         */
        const ease =
            data?.ease && easeTweenIsValid(data.ease) === data.ease
                ? data.ease
                : defaultPreset;

        tween?.updateEase?.(ease);

        if (shouldUseOverflow) document.body.style.overflow = 'hidden';

        isRunning = true;
        FreezeMobPageScroll();

        try {
            await tween.goFromTo(
                { val: window.scrollY },
                { val: targetParsed },
                { duration }
            );

            /**
             * The tween promise resolves one frame before the last value reaches the subscriber (window.scrollTo):
             * wait for it, so page scroll restarts from the target and callers find the window already there.
             */
            await /** @type {Promise<void>} */ (
                new Promise((resolve) => MobCore.useNextFrame(() => resolve()))
            );
        } catch (error) {
            console.log(error);
        } finally {
            onComplete();
            isRunning = false;
        }
    };

    return {
        to,
    };
})();
