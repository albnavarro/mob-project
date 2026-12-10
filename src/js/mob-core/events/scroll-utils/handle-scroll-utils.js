import { handleScrollImmediate } from './handle-scroll-immediate.js';
import { debounceFuncion } from '../debounce.js';
import { handleFrame } from '../raf-utils/handle-frame.js';
import { handleNextTick } from '../raf-utils/handle-next-tick.js';
import { getUnivoqueId } from '../../utils/index.js';

/**
 * @param {'START' | 'END'} type
 */
function handleScrollUtils(type) {
    /**
     * @type {() => void}
     */
    // eslint-disable-next-line unicorn/consistent-function-scoping
    let unsubscribeScrollStart = () => {};

    /**
     * @type {() => void}
     */
    // eslint-disable-next-line unicorn/consistent-function-scoping
    let unsubscribeScrollEnd = () => {};

    /**
     * @type {any}
     */
    // eslint-disable-next-line unicorn/consistent-function-scoping
    let debouceFunctionReference = () => {};

    /**
     * @type {boolean}
     */
    let isInitialized = false;

    /**
     * @type {Map<string, import('./type.js').HandleScrollCallback<import('./type.js').HandleScrollUtils>>}
     */
    const callbacks = new Map();

    /**
     * @type {boolean}
     */
    let isScrolling = false;

    /**
     * Current session (from init until it closes with no callbacks left). A scroll end already queued (frame/nextTick)
     * does not reach the callbacks of a later session.
     *
     * @type {number}
     */
    let session = 0;

    /**
     * @returns {void}
     */
    function handler() {
        isScrolling = false;

        /**
         * If - if there is no subscritor remove handler
         */
        if (callbacks.size === 0) {
            unsubscribeScrollEnd();

            /**
             * Drop the pending debounce: it would fire on the callbacks of the next session (INCOERENZA 20,
             * test/docs/INCOERENZE.md).
             */
            debouceFunctionReference.cancel?.();

            /**
             * Unsubscribe from scroll callback
             */
            if (type === 'START') {
                unsubscribeScrollStart();
            }

            isInitialized = false;
            return;
        }

        const currentSession = session;

        handleFrame.add(() => {
            handleNextTick.add(() => {
                if (currentSession !== session) return;

                /**
                 * Prepare data to callback
                 */
                const scrollData = {
                    scrollY: globalThis.scrollY,
                };

                /**
                 * Fire end of scroll
                 */
                if (type === 'END') {
                    for (const value of callbacks.values()) {
                        value(scrollData);
                    }
                }
            }, 0);
        });
    }

    /**
     * Init - if listener is not inizializad remove it
     *
     * @returns {void}
     */
    function init() {
        if (isInitialized) return;
        isInitialized = true;
        session++;

        /**
         * Add debunce function to detect scroll end
         *
         * - Necessary in scrollStart to update isScrolling value.
         */
        debouceFunctionReference = debounceFuncion(() => handler());
        unsubscribeScrollEnd = handleScrollImmediate(debouceFunctionReference);

        /**
         * Use normal scroll event ( no debuonce ) to detect if page is scrolling
         */
        if (type === 'START') {
            unsubscribeScrollStart = handleScrollImmediate(({ scrollY }) => {
                /**
                 * - At first scroll isScrolling is false
                 * - Fire event ad set isScrolling to true
                 * - At debounce end isScrolling return to false to trigger next scroll
                 */
                if (isScrolling) {
                    return;
                }

                const scrollData = {
                    scrollY,
                };

                isScrolling = true;

                for (const value of callbacks.values()) {
                    value(scrollData);
                }
            });
        }
    }

    /**
     * @param {import('./type.js').HandleScrollCallback<import('./type.js').HandleScrollUtils>} cb - Callback function
     * @returns {() => void} Unsubscribe callback
     */
    const addCallback = (cb) => {
        if (globalThis.window === undefined) {
            return () => {};
        }

        const id = getUnivoqueId();
        callbacks.set(id, cb);
        init();

        return () => {
            callbacks.delete(id);

            /**
             * Triggera il cleanup in handler()
             */
            if (isInitialized && callbacks.size === 0) {
                handler();
            }
        };
    };

    return addCallback;
}

/**
 * Execute a callback at the beginning of the scroll
 *
 * @example
 *     ```javascript
 *     const unsubscribe = handleScrollStart(({ scrollY }) => {
 *         // code
 *     });
 *
 *     unsubscribe()
 *
 *     ```;
 */
export const handleScrollStart = handleScrollUtils('START');

/**
 * Execute a callback at the end of the scroll
 *
 * @example
 *     ```javascript
 *     const unsubscribe = handleScrollEnd(({ scrollY }) => {
 *         // code
 *     });
 *
 *     unsubscribe()
 *
 *     ```;
 */
export const handleScrollEnd = handleScrollUtils('END');
