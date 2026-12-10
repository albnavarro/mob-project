// @ts-check

import { getStateFromMainMap, updateMainMap } from './store-map';

/**
 * Prop congelate: `set`, `update` e le scritture via proxi le saltano in silenzio (nessun warning, nessun watch).
 * Usato da MobJs per `freezeProp`/`unFreezeProp` del componente e durante il render di repeat/invalidate.
 *
 * @param {object} params
 * @param {string} params.instanceId
 * @param {string} params.prop
 * @param {boolean} params.frozen
 * @returns {void}
 */
export const setFrozenPropEntryPoint = ({ instanceId, prop, frozen }) => {
    const state = getStateFromMainMap(instanceId);
    if (!state) return;

    if (frozen) {
        state.frozenProp.add(prop);
    } else {
        state.frozenProp.delete(prop);
    }

    updateMainMap(instanceId, state);
};
