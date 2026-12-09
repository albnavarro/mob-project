import { getDefaultStagger } from './get-default-stagger.js';
import { getRadialArray } from './get-radial-stagger.js';
import {
    DIRECTION_RADIAL,
    STAGGER_START,
    STAGGER_END,
    STAGGER_CENTER,
    STAGGER_EDGES,
    STAGGER_RANDOM,
} from './stagger-costant.js';
import { getEachByFps } from './stagger-utils.js';
import { staggerColRowWarning } from '../warning.js';
import { MobCore } from '../../../../mob-core/index.js';

/**
 * @type {import('./type.js').SetStagger}
 */
const getRadial = ({
    arrayDefault,
    arrayOnStop,
    stagger,
    slowlestStagger,
    fastestStagger,
}) => {
    /**
     * Check if from is an Object
     */
    if (!MobCore.checkType(Object, stagger?.from)) {
        // @ts-ignore
        stagger.from = {};
    }

    /**
     * Check x value if is not set use 0 as default
     */
    // @ts-ignore
    if (!MobCore.checkType(Number, stagger?.from?.x)) {
        // @ts-ignore
        stagger.from = { ...stagger.from, x: 0 };
    }

    /**
     * Check y value if is not set use 0 as default
     */
    // @ts-ignore
    if (!MobCore.checkType(Number, stagger?.from?.y)) {
        // @ts-ignore
        stagger.from = { ...stagger.from, y: 0 };
    }

    const { cleanArray: cleanCb } = getRadialArray(arrayDefault, stagger);

    // Get stagger index the minumn and the fastest and the slowest
    let counter = 0;
    for (const [i, chunk] of cleanCb.entries()) {
        for (const item of chunk) {
            /*
             * Get stagger each by fps
             */
            const eachByFps = getEachByFps(stagger.each);
            const frame = i * eachByFps;
            item.index = counter;
            item.frame = frame;

            if (frame >= slowlestStagger.frame)
                slowlestStagger = {
                    index: counter,
                    frame,
                };

            if (frame <= fastestStagger.frame)
                fastestStagger = {
                    index: counter,
                    frame,
                };

            counter++;
        }
    }

    // Get on Complete Callback
    const cleanEndCb = (() => {
        if (arrayOnStop.length > 0) {
            const { cleanArray } = getRadialArray(arrayOnStop, stagger);
            return cleanArray.flat();
        }

        return [];
    })();

    const staggerArray = cleanCb.flat();
    const endstaggerArray = cleanEndCb.flat();

    // Update onComplete cb with right stagger
    for (const [i, item] of staggerArray.entries()) {
        // If there an OnCompelte callback
        if (endstaggerArray.length === 0) {
            continue;
        }

        endstaggerArray[i].index = item.index;
        endstaggerArray[i].frame = item.frame;
    }

    return {
        staggerArray,
        staggerArrayOnComplete: endstaggerArray,
        fastestStagger,
        slowlestStagger,
    };
};

/**
 * @type {import('./type.js').SetStagger}
 */
const getDefault = ({
    arrayDefault,
    arrayOnStop,
    stagger,
    slowlestStagger,
    fastestStagger,
}) => {
    /**
     * Check if from is a valid parameters If not set default start value *
     */
    const fromList = [
        STAGGER_START,
        STAGGER_END,
        STAGGER_CENTER,
        STAGGER_EDGES,
        STAGGER_RANDOM,
    ];

    if (
        (!MobCore.checkType(String, stagger?.from) &&
            !MobCore.checkType(Number, stagger?.from)) ||
        (MobCore.checkType(String, stagger?.from) &&
            // @ts-ignore
            !fromList.includes(stagger?.from))
    ) {
        staggerColRowWarning();
        stagger.from = STAGGER_START;
    }

    /**
     * DEFAULT STAGGER
     */
    return getDefaultStagger({
        arrayDefault,
        arrayOnStop,
        stagger,
        slowlestStagger,
        fastestStagger,
    });
};

/**
 * @type {import('./type.js').SetStagger}
 */
export const setStagger = ({
    arrayDefault,
    arrayOnStop,
    stagger,
    slowlestStagger,
    fastestStagger,
}) => {
    /**
     * OnComplete callbacks are per element (paired by index with subscribers) only when there is one for each
     * subscriber. Otherwise they are not paired: they all fire at the end of the animation, as without stagger.
     */
    const isOnCompletePerElement = arrayOnStop.length === arrayDefault.length;

    const result =
        stagger?.grid?.direction === DIRECTION_RADIAL
            ? getRadial({
                  arrayDefault,
                  arrayOnStop: isOnCompletePerElement ? arrayOnStop : [],
                  stagger,
                  slowlestStagger,
                  fastestStagger,
              })
            : getDefault({
                  arrayDefault,
                  arrayOnStop: isOnCompletePerElement ? arrayOnStop : [],
                  stagger,
                  slowlestStagger,
                  fastestStagger,
              });

    const staggerArray = result.staggerArray;
    const fastestStaggerUpdated = result.fastestStagger;
    const slowlestStaggerUpdated = result.slowlestStagger;

    /**
     * Not paired: every callback takes the frame where the animation is considered completed (the Promise
     * resolves): the slowest element with waitComplete, the fastest otherwise. They fire one frame later, as without
     * stagger.
     */
    const staggerArrayOnComplete = isOnCompletePerElement
        ? result.staggerArrayOnComplete
        : arrayOnStop.map((item) => {
              const { index, frame } = stagger.waitComplete
                  ? slowlestStaggerUpdated
                  : fastestStaggerUpdated;

              item.index = index;
              item.frame = frame;
              return item;
          });

    return {
        staggerArray,
        staggerArrayOnComplete,
        fastestStagger: fastestStaggerUpdated,
        slowlestStagger: slowlestStaggerUpdated,
    };
};
