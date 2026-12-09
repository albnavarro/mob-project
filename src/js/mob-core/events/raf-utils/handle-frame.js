import { handleVisibilityChange } from '../visibility-change/handle-visibility-change.js';
import { handleCache } from './handle-cache.js';
import { handleNextTick } from './handle-next-tick.js';
import { handleNextFrame } from './handle-next-frame.js';
import { handleFrameIndex } from './handle-frame-index.js';
import { catchAnimationReject } from '../error-handler/catch-animation-reject.js';
import { loadFps } from './load-fps.js';
import { eventStore } from '../event-store.js';
import { defaultTimestep, getTime } from './time.js';
import { useNextLoop } from '../../utils/next-tick.js';

/**
 * 10000 is maximum stagger frame delay
 */
const currentFrameLimit = 10_000_000;

/**
 * @type {number}
 */
const firstRunDuration = 2000;

/**
 * @type {boolean}
 */
let isFrameRuning = false;

/**
 * @type {import('./type.js').HandleFrameArray}
 */
let callback = [];

/**
 * @type {number}
 */
let time = getTime();

/**
 * Tempo del loop non arrotondato: somma dei delta tra i frame (vedi `render`). Parte da 0 al primo frame e non segue
 * l'orologio di sistema: il tempo perso nei lag e nelle pause non viene recuperato.
 *
 * @type {number}
 */
let loopTime = 0;

/**
 * Oltre questa durata (ms) un frame è considerato un lag (main thread bloccato, cambio di workspace, app in background
 * senza visibilitychange) e conta come un solo frame. Valore percettivo, costante a qualunque frame rate.
 */
const lagThreshold = 100;

/**
 * Timestamp dell'ultimo frame (tempo reale del browser), per calcolare la durata reale del frame.
 *
 * @type {number}
 */
let rawTime = getTime();

/**
 * @type {number}
 */
let timeElapsed = 0;

/**
 * ATTENZIONE: isStopped ha due significati:
 *
 * 1. Tab in background (da handleVisibilityChange)
 * 2. Loop fermo per mancanza di lavoro (da nextTickFn)
 *
 * Vale true anche prima del primo frame: il primo avvio è trattato come una ripartenza (il tempo dall'import non
 * conta).
 *
 * @type {boolean}
 */
let isStopped = true;

/**
 * Stable fps
 *
 * @type {number}
 */
let fps = 60;

/**
 * @type {number}
 */
let maxFps = fps;

/**
 * @type {number}
 */
let frames = 0;

/**
 * @type {number}
 */
let fpsPrevTime = 0;

/**
 * @type {number}
 */
let currentFrame = 0;

/**
 * @type {boolean}
 */
let requiresMakeSomethingState = false;

/**
 * @type {boolean}
 */
let shouldMakeSomethingState = false;

/**
 * Real fps (rilevazione cali di performance).
 *
 * - `fps` é una media su 1s calcolata sul tempo compensato: stabile, ma lenta e cieca ai freeze.
 * - `realFps` é la media mobile delle durate reali (timestamp rAF grezzo) degli ultimi N frame.
 * - Media delle durate e non degli fps: la media degli fps sovrastima i frame veloci e nasconde i cali.
 * - Ogni durata é limitata a 100ms (stessa soglia percettiva della compensazione lag) cosí un singolo freeze non domina
 *   la finestra.
 * - Usato solo per should/mustMakeSomething, `fps` e `maxFps` restano invariati.
 */

/**
 * Numero di frame nella finestra di misura.
 *
 * @type {number}
 */
const realFpsSamples = 10;

/**
 * @type {number}
 */
const realFpsMaxFrameDuration = 100;

/**
 * @type {number[]}
 */
const frameDurations = Array.from({ length: realFpsSamples }, () => 0);

/**
 * @type {number}
 */
let frameDurationsCursor = 0;

/**
 * @type {number}
 */
let frameDurationsCount = 0;

/**
 * @type {number}
 */
let realFps = fps;

/**
 * Svuota la finestra.
 *
 * - Ripresa dopo loop fermo / tab in background: la durata del frame contiene il tempo di inattivitá.
 * - Finché la finestra non é piena non viene rilevato nessun calo.
 *
 * @returns {void}
 */
const resetRealFps = () => {
    frameDurationsCursor = 0;
    frameDurationsCount = 0;
};

/**
 * Calcola il valore reale degli fps correnti basandosi su un sample degli ultimi `realFpsSamples` frame. Aggiorna
 * `realFps` solo a finestra piena.
 *
 * @param {number} duration - Durata reale del frame in ms.
 * @returns {void}
 */
const updateRealFps = (duration) => {
    /**
     * Limita la durata del frame a un massimo di 100ms anche se il freeze dura di piu, questo per avere una media coerente.
     * Qui salviamo la durata del singolo frame, il valore in fps verrá calcolato in seguito.
     */
    frameDurations[frameDurationsCursor] = Math.min(
        Math.max(duration, 0),
        realFpsMaxFrameDuration
    );

    /**
     * Buffer circolare: il cursore ( indice usato da frameDurations ) passa alla posizione successiva.
     * Il modulo lo riporta a 0 dopo l'ultima posizione ( realFpsSamples - 1 ), quindi il prossimo frame sovrascrive il
     * piú vecchio.
     */
    frameDurationsCursor = (frameDurationsCursor + 1) % realFpsSamples;

    /**
     * Campioni validi nella finestra, massimo realFpsSamples.
     * L'array non viene mai svuotato: i vecchi valori restano e vengono sovrascritti uno alla volta ( buffer circolare
     * per performance ). `resetRealFps()` azzera cursore e count, quindi finché count < realFpsSamples i vecchi valori
     * non vengono letti.
     *
     * Il valore sale da 0 a realFpsSamples e poi resta fisso.
     * Torna a 0 solo con `resetRealFps()` ( primi 2s, tab in background, loop fermo ), poi risale una volta fino a
     * realFpsSamples.
     */
    frameDurationsCount = Math.min(frameDurationsCount + 1, realFpsSamples);

    /**
     * Se non raggiungiamo la finestra di 10 frame non facciamo nulla.
     */
    if (frameDurationsCount < realFpsSamples) return;

    /**
     * Somma ricalcolata ad ogni frame (10 elementi): nessun drift da somma incrementale in float.
     */
    let sum = 0;
    for (const value of frameDurations) sum += value;
    if (sum > 0) realFps = (1000 * realFpsSamples) / sum;
};

/**
 * @returns {boolean}
 */
const isRealFpsReady = () => frameDurationsCount >= realFpsSamples;

/**
 * Check if frame dropped a lot.
 *
 * @returns {boolean}
 */
const requiresMakeSomethingInstant = () =>
    isRealFpsReady() && realFps < (maxFps / 5) * 3;

/**
 * @returns {boolean} Check
 *
 *   If frame dropped medium.
 */
const shouldMakeSomethingInstant = () =>
    isRealFpsReady() && realFps < (maxFps / 5) * 4;

/**
 * If frame dropper for X seconds mustMakeSomethingIsActive = true
 *
 * @returns {void}
 */
const startRequiresMakeSomething = () => {
    if (requiresMakeSomethingState || !requiresMakeSomethingInstant()) return;

    requiresMakeSomethingState = true;
    setTimeout(() => {
        requiresMakeSomethingState = false;
    }, 4000);
};

/**
 * If frame dropper for X seconds shouldMakeSomethingIsActive = true
 *
 * @returns {void}
 */
const startShouldMakeSomething = () => {
    if (shouldMakeSomethingState || !shouldMakeSomethingInstant()) return;

    shouldMakeSomethingState = true;
    setTimeout(() => {
        shouldMakeSomethingState = false;
    }, 4000);
};

/**
 * Reset frame counter.
 *
 * - CurrentFrame > frame limit
 */
const performFrameCounterReset = () => {
    currentFrame = 0;
    eventStore.quickSetProp('currentFrame', currentFrame);
    handleFrameIndex.updateKeys(currentFrameLimit);
    handleCache.updateFrameId(currentFrameLimit);
};

/**
 * Next tick function
 *
 * @returns {void}
 */
const nextTickFn = () => {
    /*
     * If currentFrame reach currentFrameLimit back to zero to avoid big numbers
     * executte the operation outside requestAnimationFrame if deferredNextTick is active
     */
    if (currentFrame >= currentFrameLimit) {
        performFrameCounterReset();
    }

    /*
        Fire next tick
        */
    handleNextTick.fire({ time, fps });

    /**
     * Get next callback
     */
    const nextFrames = handleNextFrame.get();
    for (const nextFrame of nextFrames) {
        callback.push(nextFrame);
    }

    /**
     * Next frame condition
     */

    /**
     * RequestAnimationFrame is ended, ready for another
     */
    isFrameRuning = false;

    if (
        callback.length > 0 ||
        handleFrameIndex.getAmountOfFrameToFire() > 0 ||
        handleCache.getCacheCounter() > 0 ||
        time < firstRunDuration
    ) {
        /**
         * Call Next animationFrame
         */
        initFrame();
    } else {
        isStopped = true;

        /**
         * - Non ci sono piu frame futuri.
         * - PerformReset non é necessario ( non abbiamo callback in coda da riallineare ) ).
         * - Avendo una cosa vuota basta resettare currentFrame per poter partire da un counter 0.
         */
        currentFrame = 0;
        eventStore.quickSetProp('currentFrame', currentFrame);
        handleFrameIndex.resetFiredFrame();
        handleCache.resetFiredFrame();
    }
};

/**
 * @param {number} timestamp
 * @returns {void}
 */
const render = (timestamp) => {
    /**
     * Tempo del loop: somma dei delta reali, con due eccezioni.
     *
     * - IsStopped (ripartenza del loop o tab tornata visibile): il tempo trascorso non conta.
     * - Lag oltre `lagThreshold` (main thread bloccato, cambio di workspace del Mac, app in background senza
     *   visibilitychange): conta come un solo frame. Il tempo perso è assorbito e non recuperato: dal frame successivo
     *   il tempo torna a scorrere come quello reale, senza accelerazioni né salti successivi.
     *
     * Versione precedente: forzava il tempo a `tempo precedente + round(1000 / fps)` finché lo scarto superava 100ms, con velocità
     * falsata per tutta la sessione del loop (x2 al primo avvio a 120Hz). INCOERENZE §8 in src/js/todo/test-concept.
     */
    timeElapsed = timestamp - rawTime;
    rawTime = timestamp;
    const frameDuration = Math.round(1000 / fps);
    let delta = timeElapsed;
    if (isStopped) {
        delta = 0;
    } else if (timeElapsed > lagThreshold) {
        delta = frameDuration;
    }
    loopTime += delta;
    time = Math.round(loopTime);

    /**
     * Update frame counter for fps or reset id tab change.
     */
    if (isStopped) {
        fpsPrevTime = time;
        frames = 0;
        fps = eventStore.getProp('instantFps');
    } else {
        frames++;
    }

    /**
     * Real fps:
     *
     * - TimeElapsed é la durata reale del frame (non arrotondata, non compensata).
     * - Primi 2s esclusi (caricamento pagina), come per `fps`.
     */
    if (isStopped || time <= firstRunDuration) {
        resetRealFps();
    } else {
        updateRealFps(timeElapsed);
    }

    /**
     * - Calcolo FPS ogni secondo.
     * - Condizione time > fpsPrevTime + 1000 garantisce timeDelta > 1000,
     * - Quindi divisione sempre sicura.
     */
    if (!isStopped && time > fpsPrevTime + 1000) {
        /**
         * Calc fps Set fps when stable after 2 seconds otherwise use instantFps
         */
        fps =
            time > firstRunDuration
                ? Math.round((frames * 1000) / (time - fpsPrevTime))
                : eventStore.getProp('instantFps');
        fpsPrevTime = time;
        frames = 0;
    }

    /**
     * Update max fps
     */
    if (fps > maxFps) maxFps = fps;

    /**
     * Start frame check for mustMakeSomething methods.
     */
    startRequiresMakeSomething();

    /**
     * Start frame check for shouldMakeSomething methods.
     */
    startShouldMakeSomething();

    /**
     * Fire callbnack
     */
    for (const item of callback) item({ time, fps });

    /**
     * Reset callback list right after its loop:
     *
     * - Callbacks added during the loop above are run by the loop itself (same frame).
     * - Callbacks added by handleFrameIndex / handleCache callbacks below (e.g. a tween started from a staggered
     *   subscriber) are kept for the next frame: clearing the list at the end of render would drop them.
     */
    callback.length = 0;

    /*
     * Fire callback related to specific index frame
     */
    handleFrameIndex.fire({ currentFrame, time, fps });

    /**
     * Fire handleCache callback
     */
    handleCache.fire(currentFrame);

    /**
     * Update currentFrame
     */
    currentFrame++;
    eventStore.quickSetProp('currentFrame', currentFrame);

    /**
     * Reset props
     */
    isStopped = false;

    const deferredNextTick = eventStore.getProp('deferredNextTick');

    if (deferredNextTick) {
        useNextLoop(() => nextTickFn());
    } else {
        nextTickFn();
    }
};

/**
 * Init new frame if is not running
 *
 * @returns {void}
 */
const initFrame = () => {
    if (isFrameRuning) return;

    if (typeof globalThis === 'undefined') {
        setTimeout(() => render(getTime()), defaultTimestep);
    } else {
        requestAnimationFrame(render);
    }

    isFrameRuning = true;
};

/**
 * Execute a callback within the first available request animation frame. Use this method to modify elements of the DOM
 */
export const handleFrame = (() => {
    /**
     * Calculate a precise fps
     */
    loadFps();

    /**
     * Stop timer when user change tab
     */
    handleVisibilityChange(({ visibilityState }) => {
        isStopped = visibilityState !== 'visible';
    });

    catchAnimationReject();

    // Call new requestAnimationFrame on event emit
    eventStore.watch('requestFrame', () => {
        initFrame();
    });

    /**
     * Get current fps
     *
     * @returns {number}
     */
    const getFps = () => fps;

    /**
     * Return the mustMakeSomethingIsActive status. If frame dropped the value is true for X seconds.
     *
     * @returns {boolean}
     */
    const mustMakeSomething = () => requiresMakeSomethingState; // eslint-disable-line unicorn/consistent-boolean-name -- public MobCore API name

    /**
     * Return the mustMakeSomethingIsActive status. If frame dropped the value is true for X seconds.
     *
     * @returns {boolean}
     */
    const shouldMakeSomething = () => shouldMakeSomethingState;

    /**
     * Add callback
     *
     * @example
     *     ```javascript
     *     handleFrame.add(({ fps, time }) => {
     *         // code ...
     *     });
     *
     *     ```;
     *
     * @param {import('./type.js').HandleFrameCallbak} cb - Callback function
     * @returns {void}
     */
    const add = (cb) => {
        callback.push(cb);
        initFrame();
    };

    /**
     * Add an array of callback
     *
     * @param {import('./type.js').HandleFrameArray} arr - Array of callback
     */
    const addMultiple = (arr = []) => {
        callback = [...callback, ...arr];
        initFrame();
    };

    return {
        add,
        addMultiple,
        getFps,
        mustMakeSomething,
        shouldMakeSomething,
    };
})();
