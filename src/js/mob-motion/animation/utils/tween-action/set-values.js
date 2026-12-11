/**
 * Set fromValue with currentValue
 *
 * @type {import('./type').UpdateTweenValue}
 */
export const setFromByCurrent = (arr) => {
    return arr.map((item) => {
        if (!item.settled) {
            item.fromValue = item.currentValue;
        }

        return item;
    });
};

/**
 * Set fromValue and currentValue with toValue
 *
 * @type {import('./type').UpdateTweenValue}
 */
export const setFromCurrentByTo = (arr) => {
    return arr.map((item) => {
        item.fromValue = item.toValue;
        item.currentValue = item.toValue;

        return item;
    });
};

/**
 * Set toValue and fromValue with currentValue
 *
 * @type {import('./type').UpdateTweenValue}
 */
export const setFromToByCurrent = (arr) => {
    return arr.map((item) => {
        item.toValue = item.currentValue;
        item.fromValue = item.currentValue;

        return item;
    });
};

/**
 * Revert fromValue and toValue
 *
 * @type {import('./type').SetReverseValues}
 */
export const setReverseValues = (obj, arr) => {
    const keysTorevert = Object.keys(obj);
    return arr.map((item) => {
        if (keysTorevert.includes(item['prop'])) {
            const fromValue = item.fromValue;
            const toValue = item.toValue;
            item.fromValue = toValue;
            item.toValue = fromValue;
        }
        return item;
    });
};

/**
 * Relative mode, used by time tween, spring and lerp: every value of the call is an offset from the current value at
 * the time of the call.
 *
 * Applied to the parsed values of the call before they are merged, so that:
 *
 * - Only the keys of the call move (the other keys keep their absolute values).
 * - `currentValue` is still the one before the call (`set`, `goFrom` and `goFromTo` overwrite it in the merge).
 * - `fromValue` / `toValue` stay absolute: `getFrom()` / `getTo()` return the real start and target.
 *
 * Es: current 10, `goTo({ x: 5 })` → to 15; `set({ x: 5 })` → 15; `goFrom({ x: 5 })` → from 15 to 10;
 * `goFromTo({ x: 5 }, { x: 20 })` → from 15 to 30.
 *
 * @type {import('./type').ApplyRelative}
 */
export const applyRelative = (parsed, arr, relative) => {
    if (!relative) return parsed;

    return parsed.map((item) => {
        const current =
            arr.find(({ prop }) => prop === item.prop)?.currentValue ?? 0;

        /**
         * Parsed items of every action share the same shape: missing keys are undefined.
         *
         * @type {Record<string, any>}
         */
        const shifted = { ...item };
        for (const key of ['fromValue', 'toValue', 'currentValue']) {
            if (typeof shifted[key] === 'number') shifted[key] += current;
        }

        return /** @type {typeof item} */ (shifted);
    });
};

/**
 * @type {number}
 */
const tweenSmallNumber = 0.00001;

/**
 * Set toValProcessed (distance to cover) used by classic tween. Relative values are already absolute here
 * (`applyRelative`).
 *
 * @type {import('./type').SetToValProcessed}
 */
export const setToValProcessed = (arr) => {
    return arr.map((item) => {
        if (item.shouldUpdate) {
            /*
                Prevent error on tween revert if is 0 some easeType can't run
                es: easeInElastic
                */
            item.toValProcessed =
                item.toValue - item.fromValue + tweenSmallNumber;
        }
        return item;
    });
};
