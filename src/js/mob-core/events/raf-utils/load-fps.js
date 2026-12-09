import { eventStore } from '../event-store';

/**
@type {boolean}
*/
let isFpsReady = false;

/**
@type {Promise<import('./type').LoadFps> | null}
*/
let pendingPromise = null;

/**
 * Debug temporaneo: logga i delta grezzi e le statistiche della misura.
 *
 * @type {boolean}
 */
const SHOULD_DEBUG_FPS = false;

/**
 * Primi frame scartati (warm-up).
 *
 * - Al caricamento il main thread è occupato (parsing, layout, font, shader).
 * - I primi frame sono spesso lunghi e seguiti da frame di recupero molto brevi.
 *
 * @type {number}
 */
const WARMUP_FRAMES = 10;

/**
 * Durata minima della misura (ms), warm-up escluso.
 *
 * - L'errore dovuto alla precisione del timer (~1ms in Firefox) vale circa 1ms / durata: con 400ms circa ±0.25% a
 *   qualsiasi refresh rate. Ai refresh alti si raccolgono automaticamente più campioni.
 *
 * @type {number}
 */
const MEASURE_TIME = 400;

/**
 * Numero minimo assoluto di delta misurati, anche se `duration` è molto basso.
 *
 * @type {number}
 */
const MIN_MEASURED_FRAMES = 10;

/**
 * Tolleranza relativa rispetto alla mediana per considerare un delta valido.
 *
 * - Esclude frame persi (~2x), jank e frame di recupero (molto brevi).
 * - Abbastanza larga da includere il jitter dovuto alla precisione ridotta del timer (es. Firefox ~1ms).
 *
 * @type {number}
 */
const OUTLIER_TOLERANCE = 0.25;

/**
 * Valore minimo accettato, applicato solo al risultato finale.
 *
 * @type {number}
 */
const MIN_FPS = 60;

/**
 * Stima gli fps dai delta tra frame.
 *
 * 1. La mediana dei delta individua il periodo reale (robusta fino a metà dei frame sporchi).
 * 2. Si tengono solo i delta entro OUTLIER_TOLERANCE dalla mediana.
 * 3. Fps = delta validi / somma dei delta validi: l'errore di quantizzazione del timer si compensa nella media.
 *
 * @param {number[]} deltas - Delta in millisecondi.
 * @returns {{ fps: number, median: number, inliers: number }}
 */
const computeFps = (deltas) => {
    const sorted = deltas.toSorted((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    const inliers = deltas.filter(
        (dt) => Math.abs(dt - median) / median <= OUTLIER_TOLERANCE
    );

    /**
     * Troppo rumore: fallback sulla mediana.
     */
    if (inliers.length < deltas.length / 2) {
        return { fps: 1000 / median, median, inliers: inliers.length };
    }

    const sum = inliers.reduce((acc, dt) => acc + dt, 0);

    return {
        fps: (inliers.length * 1000) / sum,
        median,
        inliers: inliers.length,
    };
};

/**
 * - Runs a request animation frame loop to detect the frame rate of the monitor. After the method will be resolved the
 *   first time, subsequent calls will be resolved immediately returning the previously calculated value. The method is
 *   launched the first time automatically at the first loading.
 * - The first warm-up frames are discarded, then frame deltas are collected for at least MEASURE_TIME ms and at least
 *   `duration` samples. Fps is estimated from the deltas filtered around their median (dropped frames, jank and
 *   catch-up frames are excluded).
 *
 * @param {object} params
 * @param {boolean} [params.force]
 * @param {number} [params.duration] - Minimum number of measured frame deltas, warm-up excluded.
 * @returns {Promise<import('./type').LoadFps>} The promise launched after the loop
 */
export const loadFps = ({ force = false, duration = 20 } = {}) => {
    if (isFpsReady && !force) {
        const { instantFps } = eventStore.get();
        return Promise.resolve({ averageFPS: instantFps });
    }

    /**
     * Concurrency.
     *
     * - Return always first primise generated.
     */
    if (pendingPromise) {
        return pendingPromise;
    }

    /**
     * @type {number}
     */
    const measuredFrames = Math.max(duration, MIN_MEASURED_FRAMES);

    pendingPromise = new Promise((resolve) => {
        /**
         * Delta tra frame consecutivi (ms), dopo il warm-up.
         *
         * @type {number[]}
         */
        const deltas = [];

        /**
         * Frame ricevuti finora.
         *
         * @type {number}
         */
        let frameCounter = 0;

        /**
         * Timestamp del frame precedente.
         *
         * @type {number}
         */
        let then = 0;

        /**
         * Timestamp di inizio misura (fine warm-up).
         *
         * @type {number}
         */
        let startTime = 0;

        /**
         * @param {number} now
         */
        const render = (now) => {
            frameCounter++;

            /**
             * Warm-up: l'ultimo frame del warm-up diventa il punto di partenza della misura.
             */
            if (frameCounter <= WARMUP_FRAMES) {
                then = now;
                startTime = now;
                requestAnimationFrame(render);
                return;
            }

            const deltaTime = now - then;
            then = now;

            /**
             * Delta nullo o negativo (timestamp ripetuto): non misurabile, si scarta.
             */
            if (Number.isFinite(deltaTime) && deltaTime > 0) {
                deltas.push(deltaTime);
            }

            const elapsed = now - startTime;

            if (deltas.length < measuredFrames || elapsed < MEASURE_TIME) {
                requestAnimationFrame(render);
                return;
            }

            const { fps, median, inliers } = computeFps(deltas);

            const averageFPS = Number.isFinite(fps)
                ? Math.max(Math.round(fps), MIN_FPS)
                : MIN_FPS;

            if (SHOULD_DEBUG_FPS) {
                console.debug('[loadFps]', {
                    averageFPS,
                    rawFps: fps,
                    median,
                    elapsed,
                    inliers: `${inliers}/${deltas.length}`,
                    deltas: deltas.map((dt) => Number(dt.toFixed(2))),
                });
            }

            eventStore.quickSetProp('instantFps', averageFPS);
            isFpsReady = true;
            pendingPromise = null;
            resolve({ averageFPS });
        };

        requestAnimationFrame(render);
    });

    return pendingPromise;
};
