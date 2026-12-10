/* eslint-disable unicorn/no-this-outside-of-class */

/**
 * Debounce: `fn` runs `time` ms after the last call. The returned function has `cancel()`, which drops the pending
 * call (if any).
 *
 * @example
 *     ```javascript
 *     const onResize = MobCore.useDebounce(() => {
 *         // code
 *     }, 200);
 *
 *     window.addEventListener('resize', onResize);
 *
 *     // Teardown: remove the listener and drop the pending call.
 *     window.removeEventListener('resize', onResize);
 *     onResize.cancel();
 *     ```;
 *
 * @template T
 * @param {T} fn
 * @param {number} [time]
 * @returns {T & { cancel: () => void }}
 */
export const debounceFuncion = function debounce(fn, time = 200) {
    /**
    @type {ReturnType<typeof setTimeout> | undefined}
    */
    let timeout;

    const debounced = function () {
        // @ts-ignore
        const functionCall = () => Reflect.apply(fn, this, arguments);

        clearTimeout(timeout);
        timeout = setTimeout(functionCall, time);
    };

    debounced.cancel = () => {
        clearTimeout(timeout);
        timeout = undefined;
    };

    // @ts-ignore
    return debounced;
};
