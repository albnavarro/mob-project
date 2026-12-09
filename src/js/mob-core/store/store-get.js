import { getLogStyle } from './log-style';
import { getStateFromMainMap, storeMap } from './store-map';
import { storeGetPropWarning } from './store-warining';

/**
 * @param {string} instanceId
 * @returns {{ [key: string]: any | { [key: string]: any } }}
 */
const storeGet = (instanceId) => {
    const state = getStateFromMainMap(instanceId);
    if (!state) return {};

    const { store } = state;
    return store ?? {};
};

/**
 * @param {string} instanceId
 * @returns {{ [key: string]: any | { [key: string]: any } }}
 */
export const storeGetEntryPoint = (instanceId) => {
    const state = getStateFromMainMap(instanceId);
    if (!state) return {};

    const { bindInstance } = state;

    return !bindInstance || bindInstance.length === 0
        ? storeGet(instanceId)
        : Object.fromEntries(
              [...bindInstance, instanceId].flatMap((id) =>
                  Object.entries(storeGet(id))
              )
          );
};

/**
 * @param {Object} param
 * @param {string} param.instanceId
 * @param {string} param.prop
 * @returns {any}
 */
const storeGetProp = ({ instanceId, prop }) => {
    const state = getStateFromMainMap(instanceId);
    if (!state) return;

    const store = state?.store;

    if (store && Object.hasOwn(store, prop)) {
        return store[prop];
    }

    storeGetPropWarning(prop, getLogStyle());
    return;
};

/**
 * @param {Object} param
 * @param {string} param.instanceId
 * @param {string} param.prop
 * @returns {any}
 */
export const storeGetPropEntryPoint = ({ instanceId, prop }) => {
    const state = getStateFromMainMap(instanceId);
    if (!state) return;

    const { bindInstance } = state;

    if (!bindInstance || bindInstance.length === 0) {
        return storeGetProp({ instanceId, prop });
    }

    const currentBindId =
        [instanceId, ...bindInstance].find((id) => {
            const store = storeMap.get(id)?.store;
            return store && Object.hasOwn(store, prop);
        }) ?? '';

    /**
     * Prop non presente né nello store né negli store collegati.
     */
    if (!currentBindId) {
        storeGetPropWarning(prop, getLogStyle());
        return;
    }

    return storeGetProp({ instanceId: currentBindId, prop });
};
