import { getUnivoqueId } from '../../utils';
import { eventStore } from '../event-store';

/**
 * Increment and decrement when we add or fire a item. hadleFrame use that to check if the requestAnimationFrame have to
 * go on. Indeicate fi there is frame to render.
 *
 * @type {number}
 */
let cacheCoutner = 0;

/**
 * Segnalibro: ultimo frame già eseguito da `fire`, -1 quando il contatore dei frame riparte da 0.
 *
 * Problema che risolve:
 *
 * - Le entry di ogni subscriber sono in una mappa con chiave = frame (`currentFrame + frame`).
 * - Ordine di `render` (frame N): loop useFrame → handleFrameIndex.fire(N) → handleCache.fire(N) → currentFrame++.
 * - Durante `fire(N)` `currentFrame` vale ancora N: un `update({ frame: 0 })` chiamato da un callback eseguito qui
 *   calcolerebbe la chiave N, già eseguita. Nessuno la raggiungerebbe più (`currentFrame` va solo avanti),
 *   `cacheCoutner` non tornerebbe mai a 0 e `nextTickFn` richiederebbe un rAF dopo l'altro, all'infinito.
 *
 * Come funziona:
 *
 * - `fire` scrive il segnalibro, anche quando non ha niente da eseguire.
 * - `update` confronta: `currentFrame === firedFrame` significa "per la cache il frame corrente è già stato eseguito".
 *   Succede solo tra `handleCache.fire(N)` e `currentFrame++`; in quel caso il frame minimo diventa 1 (frame N+1).
 * - In ogni altro momento (loop useFrame, handleFrameIndex.fire, next tick sincrono o in setTimeout, codice fuori dal
 *   loop) `currentFrame` è diverso dal segnalibro: il frame 0 resta 0. I frame maggiori di 0 non cambiano mai.
 *
 * Segnalibro separato da quello di handleFrameIndex: le due code vengono eseguite in momenti diversi dello stesso frame.
 * Un `update({ frame: 0 })` chiamato durante `handleFrameIndex.fire(N)` trova la cache non ancora eseguita per N: resta
 * su N e gira poco dopo, nello stesso frame. Un unico flag "siamo in fase di fire" non distinguerebbe i due casi.
 *
 * Esempio:
 *
 *     frame 41  handleCache.fire(41)   firedFrame = 41
 *               └─ un callback chiama update({ frame: 0 })
 *                  currentFrame 41 === 41 → chiave 42 (prima: 41, mai più raggiunta)
 *               currentFrame++ → 42
 *     frame 42  handleCache.fire(42)   → eseguito, cacheCoutner a 0, il loop si può fermare
 *
 * Costo: un confronto tra due numeri per ogni `update`, nessuna allocazione.
 *
 * @type {number}
 */
let firedFrame = -1;

/**
 * Azzera il segnalibro quando il contatore dei frame riparte da 0, altrimenti il confronto di `update` darebbe falsi
 * positivi:
 *
 * - Loop fermo (`nextTickFn` in handle-frame.js, `currentFrame = 0`): se l'ultimo frame eseguito fosse stato proprio 0
 *   (un loop durato un solo frame), un `update({ frame: 0 })` a loop fermo troverebbe `0 === 0` e slitterebbe al frame 1
 *   senza motivo.
 * - Limite dei frame raggiunto (`updateFrameId`): tutte le chiavi vengono spostate indietro, il segnalibro non vale più.
 *
 * @returns {void}
 */
const resetFiredFrame = () => {
    firedFrame = -1;
};

/**
 * @type {import('./type').HandleCacheSubscriberMap}
 */
const subscriberMap = new Map();

/**
 * Add new item to cache.
 *
 * @param {(arg0: any) => void} fn
 * @returns {{ id: string; unsubscribe: () => void }}
 */
const add = (fn = () => {}) => {
    const id = getUnivoqueId();

    subscriberMap.set(id, {
        fn,
        data: new Map(),
        freeze: {
            active: false,
            atFrame: 0,
        },
    });

    return {
        id,
        unsubscribe: () => {
            if (!subscriberMap.has(id)) {
                return;
            }

            /*
             * When we remove some items before fired we have to update the
             * cachecounter so handleFrame can stop
             */
            const item = subscriberMap.get(id);
            if (!item) return;

            const frameToSubstract = item.data.size;
            subscriberMap.delete(id);
            if (!frameToSubstract) return;

            cacheCoutner -= frameToSubstract;
        },
    };
};

/**
 * Add new data on existing id in a specific frame.
 *
 * @param {Object} obj
 * @param {string} obj.id
 * @param {Record<string, number>} obj.callbackObject
 * @param {number} obj.frame
 * @returns {void}
 */
const update = ({ id, callbackObject, frame }) => {
    if (!subscriberMap.has(id)) return;

    const { currentFrame } = eventStore.get();

    /**
     * Frame must be positive.
     *
     * `currentFrame === firedFrame`: update chiamato da un callback eseguito da `fire` in questo stesso frame, la chiave
     * corrente è già stata eseguita. Minimo 1: l'entry va al frame successivo invece di restare su una chiave che non
     * verrà più raggiunta (vedi `firedFrame`).
     */
    const frameSanitized = Math.max(frame, currentFrame === firedFrame ? 1 : 0);

    const item = subscriberMap.get(id);

    if (!item?.data) return;
    const { data } = item;

    /**
     * If frame is overridden the counter is not synchronized with real number of callback. So skip.
     */
    if (data.has(frameSanitized + currentFrame)) return;

    data.set(frameSanitized + currentFrame, callbackObject);
    cacheCoutner++;
};

/**
 * Remove item from cache.
 *
 * @memberof module:handleCache
 * @param {string} id
 * @returns {void}
 */
const remove = (id) => {
    const item = subscriberMap.get(id);
    if (!item) return;

    /**
     * Same of unsubscribe: frames not fired yet must leave the counter, or handleFrame never stops.
     */
    cacheCoutner -= item.data.size;
    subscriberMap.delete(id);
};

/**
 * Freeze item.
 *
 * @memberof module:handleCache
 * @param {string} id
 * @returns {void}
 */
const freeze = (id) => {
    const item = subscriberMap.get(id);
    if (!item || item.freeze.active) return;

    const { currentFrame } = eventStore.get();

    item.freeze = {
        active: true,
        atFrame: currentFrame,
    };
};

/**
 * UnFreeze item: pending entries are shifted forward by the frames spent frozen, so each one keeps the distance it
 * had from the current frame when it was frozen.
 *
 * Shifting is always on: without it an entry whose frame passed during the freeze would never fire, the cache counter
 * would never go back to 0 and handleFrame would request frames forever (former option `update: false`, removed).
 *
 * @memberof module:handleCache
 * @param {object} params
 * @param {string} params.id
 * @returns {void}
 */
const unFreeze = ({ id }) => {
    const item = subscriberMap.get(id);
    if (!item || !item.freeze.active) return;

    const { currentFrame } = eventStore.get();
    const { atFrame } = item.freeze;

    /**
     * Temp map. Store new item updated here.
     */
    const newEntries = [];

    /**
     * Get item with updated frame, and clear old freezed.
     */
    for (const [frame, value] of item.data) {
        const delta = frame + currentFrame - atFrame;
        item.data.delete(frame);

        newEntries.push({ frame: delta, value });
    }

    /**
     * Add item updated.
     */
    for (const { frame, value } of newEntries) {
        item.data.set(frame, value);
    }

    /**
     * Clear temp map
     */
    newEntries.length = 0;

    item.freeze = {
        active: false,
        atFrame: 0,
    };
};

/**
 * Reset item data
 *
 * @param {string} id
 * @returns {void}
 */
const clean = (id) => {
    const item = subscriberMap.get(id);
    if (!item) return;

    /*
     * When we remove some items before fired we have to update the
     * cachecounter so handleFrame can stop
     */
    const frameToSubstract = item.data.size;
    cacheCoutner -= frameToSubstract;
    item.data.clear();
};

/**
 * Get item object
 *
 * @memberof module:handleCache
 * @param {string} id
 * @returns {import('./type').HandleCacheSubscriberValue | {}}
 */
const get = (id) => {
    return subscriberMap.get(id) ?? {};
};

/**
 * Render obj on specific frame and delete rendered object.
 *
 * @param {number} frameCounter - Frame to render.
 * @returns {void}
 */
const fire = (frameCounter) => {
    /**
     * Segnalibro scritto prima di eseguire e anche senza entry da eseguire: da qui fino a `currentFrame++` ogni
     * `update({ frame: 0 })` va al frame successivo (vedi `firedFrame`).
     */
    firedFrame = frameCounter;

    for (const value of subscriberMap.values()) {
        const { data, fn, freeze } = value;

        const callbackObject = data.get(frameCounter);

        if (!callbackObject || freeze.active) {
            continue;
        }

        fn(callbackObject);

        data.delete(frameCounter);
        cacheCoutner--;
    }
};

/**
 * Render immediately obj using existing id/function
 *
 * @param {Object} obj
 * @param {string} obj.id
 * @param {Record<string, number>} obj.obj
 * @returns {void}
 */
const fireObject = ({ id, obj = {} }) => {
    if (!subscriberMap.has(id)) return;

    const item = subscriberMap.get(id);
    if (!item) return;

    const { fn, freeze } = item;
    if (freeze.active) return;

    fn(obj);
};

/**
 * Get current number of frame to render.
 *
 * @returns {number}
 */
const getCacheCounter = () => cacheCoutner;

/**
 * When frameCounter become too big reset and recalculate all the frame values.
 *
 * @param {number} maxFramecounter
 */
const updateFrameId = (maxFramecounter) => {
    for (const [key, value] of subscriberMap) {
        const { data, fn, freeze } = value;

        const newMap = new Map();
        for (const [frame, object] of data) {
            newMap.set(frame - maxFramecounter, object);
            data.delete(frame);
        }

        subscriberMap.set(key, {
            data: newMap,
            fn,
            freeze: freeze.active
                ? { ...freeze, atFrame: freeze.atFrame - maxFramecounter }
                : freeze,
        });
    }

    resetFiredFrame();
};

/**
 * @module handleCache
 */
export const handleCache = (() => {
    return {
        add,
        get,
        update,
        remove,
        clean,
        fire,
        fireObject,
        getCacheCounter,
        updateFrameId,
        freeze,
        unFreeze,
        resetFiredFrame,
    };
})();
