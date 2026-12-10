export type OnlyStringKey<T> = Extract<keyof T, string>;
export type NotValue<T, K> = T extends K ? never : T;

export type StoreMap = Map<string, StoreMapValue>;

export type MobStoreValidateState = boolean | Record<string, boolean>;

export interface WatcherCallback {
    fn: (
        current: any,
        previous: any,
        validate: MobStoreValidateState
    ) => void | Promise<void>;
    wait: boolean;
}

export interface StoreMapValue {
    /**
     * Main record, store every callback by prop for O(1) access.
     *
     * - First key: prop
     * - Inner key: unsubscribeId
     */
    watcherByProp: Map<string, Map<string, WatcherCallback>>;

    /**
     * Support map, for fast unsubscribe.
     *
     * Get prop for unsubscribeId so we havbe direct access to watcherByProp.
     *
     * - Key: unsubscribeId;
     * - Value: prop
     */
    watcherMetadata: Map<string, string>; // id -> propName
    callbackComputed: Set<{
        prop: string;
        fn: (arg0: Record<string, any>) => void;
        keys: string[];
    }>;
    computedPropsQueque: Set<string>;
    computedByProp: Map<string, Set<string>>;
    validationStatusObject: Record<string, any>;
    dataDepth: number;
    computedRunning: boolean;
    store: Record<string, any>;
    type: Record<string, any>;
    fnTransformation: Record<string, any>;
    fnValidate: Record<string, any>;
    strict: Record<string, any>;
    skipEqual: Record<string, any>;
    proxiObject?: Record<string, any> | null | undefined;
    selfProxiObject?: Record<string, any> | null | undefined;
    boundedProxiObject?: Record<string, any> | null | undefined;
    bindInstance: string[];
    bindInstanceBy: string[];
    unsubscribeBindInstance: (() => void)[];
    proxiReadOnlyProp: Set<string>;
    frozenProp: Set<string>;
}

/**
 * Main component.
 */
type StoreDefaultMap = Record<string, any>;

export type MobStore = <T>(arg0: MobStoreParams<T>) => MobStoreReturnType<T>;

export interface MobStoreReturnType<T extends StoreDefaultMap> {
    getId: MobStoregetId;
    bindStore: BindStore;
    get: MobStoreGet<T>;
    getProp: MobStoregetProp<T>;
    set: MobStoreSet<T>;
    update: MobStoreUpdate<T>;
    quickSetProp: MobStorequickSetProp<T>;
    watch: MobStoreWatch<T>;
    computed: MobStoreComputed<T>;
    emit: MobStoreEmit<T>;
    emitAsync: MobStoreEmitAsync<T>;
    getProxi: MobStoreStoreProxi<T>;
    getSelfProxi: MobStoreStoreProxiSelf<T>;
    getBoundedProxi: MobStoreStoreProxiBounded<T>;
    setProxiReadOnlyProp: MobStoreProxiReadOnly;
    freezeProp: MobStoreFreezeProp;
    unFreezeProp: MobStoreFreezeProp;
    getValidation: () => object | undefined;
    debug: () => void;
    debugStore: () => void;
    debugValidate: () => void;
    destroy: () => void;
}

export type BindStoreValueType =
    MobStoreReturnType<any> | MobStoreReturnType<any>[];

export type BindStore = (value: BindStoreValueType) => void;

export type MobStoreGet<T> = () => T;

export type MobStoregetId = () => string;

export type MobStoregetProp<T> = <K extends keyof T>(
    arg0: Extract<K, string>
) => T[K];

interface MobStoreSet<T> {
    <K extends keyof T>(
        prop: Extract<K, string>,
        value: Partial<T[K]>,
        options?: {
            emit?: boolean;
            usePropAsString?: boolean;
        }
    ): void;
    <K extends T[keyof T]>(
        prop: () => K,
        value: NoInfer<Partial<K>>,
        options?: {
            emit?: boolean;
            usePropAsString?: boolean;
        }
    ): void;
}

interface MobStoreUpdate<T> {
    <K extends keyof T>(
        prop: Extract<K, string>,
        value: (arg0: Partial<T[K]>) => Partial<T[K]>,
        options?: {
            emit?: boolean;
            clone?: boolean;
            usePropAsString?: boolean;
        }
    ): void;
    <K extends T[keyof T]>(
        prop: () => K,
        value: (arg0: K) => NoInfer<Partial<K>>,
        options?: {
            emit?: boolean;
            clone?: boolean;
            usePropAsString?: boolean;
        }
    ): void;
}

export type MobStorequickSetProp<T> = <K extends keyof T>(
    prop: Extract<K, string>,
    value: T[K],
    options?: {
        fireComputed?: boolean;
        emit?: boolean;
    }
) => void;

interface MobStoreWatch<T> {
    <K extends keyof T>(
        prop: Extract<K, string>,
        callback: (
            current: T[K],
            previous: T[K],
            validate: MobStoreValidateState
        ) => void,
        options?: { wait?: boolean; immediate?: boolean }
    ): () => void;
    <K extends T[keyof T]>(
        prop: () => K,
        callback: (
            current: K,
            previous: K,
            validate: MobStoreValidateState
        ) => void,
        options?: { wait?: boolean; immediate?: boolean }
    ): () => void;
}

interface MobStoreComputed<T> {
    <K extends keyof T>(
        prop: K,
        callback: (arg0: T) => T[K],
        keys?: (Extract<keyof T, string> | (() => T[keyof T]))[],
        options?: {
            usePropAsString?: boolean;
        }
    ): void;
    <K extends T[keyof T]>(
        prop: () => K,
        callback: (arg0: T) => NoInfer<K>,
        keys?: (Extract<keyof T, string> | (() => T[keyof T]))[],
        options?: {
            usePropAsString?: boolean;
        }
    ): void;
}

interface MobStoreEmit<T> {
    <K extends keyof T>(props: Extract<K, string>): void;
    <K extends T[keyof T]>(props: () => K): void;
}

interface MobStoreEmitAsync<T> {
    <K extends keyof T>(
        props: Extract<K, string>
    ): Promise<{ success: boolean }>;
    <K extends T[keyof T]>(props: () => K): Promise<{ success: boolean }>;
}

export type MobStoreStoreProxi<T> = () => T;
export type MobStoreStoreProxiSelf<T> = () => T;
export type MobStoreStoreProxiBounded<T> = () => T;

export type MobStoreProxiReadOnly = (values: string[]) => void;

export type MobStoreFreezeProp = (prop: string) => void;

export type MobStoreAlias =
    | 'String'
    | 'Number'
    | 'Object'
    | 'Function'
    | 'Array'
    | 'Boolean'
    | 'Element'
    | 'Map'
    | 'Set'
    | 'NodeList'
    | 'Any';

export type MobStoreNative =
    | string
    | number
    | object
    | (() => void)
    | any[]
    | boolean
    | Element
    | Map<any, any>
    | Set<any>
    | NodeList;

export interface MobStoreSetEntryPoint {
    instanceId: string;
    prop: string;
    value: any | ((arg0: any) => any);
    fireCallback?: boolean;
    clone?: boolean;
    action: 'SET' | 'UPDATE';
}

export interface storeSetAction {
    prop: string;
    value: any | ((arg0: any) => any);
    fireCallback?: boolean;
    clone?: boolean;
    instanceId: string;
    useStrict?: boolean;
    action: 'SET' | 'UPDATE';
    initalizeStep?: boolean;
}

export interface MobStoreQuickSetEntryPoint {
    instanceId: string;
    prop: string;
    value: any | ((arg0: any) => any);
    fireComputed: boolean;
    fireCallback: boolean;
}

export interface MobStoreWatchAction {
    prop: string;
    callback: (
        current: any,
        previous: any,
        validate: MobStoreValidateState
    ) => void;
    wait: boolean;
    state: StoreMapValue;
}

export interface MobStoreWatchReturnObject {
    state: StoreMapValue | undefined;
    unsubscribeId: string;
}

export interface MobStoreComputedAction {
    prop: string;
    keys: string[];
    fn: (arg0: Record<string, any>) => void;
    instanceId: string;
}

export interface MobStoreCallbackQueue {
    watcherByProp: Map<string, Map<string, WatcherCallback>>;
    prop: string;
    newValue: any;
    oldValue: any;
    validationValue: boolean | Record<string, boolean>;
    instanceId?: string;
}

export interface MobStoreComplexObject<T, K> {
    /**
     * Initial value
     */
    __value: T[K];

    /**
     * Supported types: `String|Number|Object|Function|Array|Boolean|Element|HTMLElement|Map|Set|NodeList|"Any"`. The
     * property will not be updated if it doesn't match, you will have a warning. For custom Object use 'Any'. Support
     * Constructor || String. Es: type: Number || type: 'Number'
     */
    __type?: any;

    /**
     * Function to transform value. This function will have the current value and old value as input parameter.
     */
    __transform?: (value: T[K], previousValue: T[K]) => T[K];

    /**
     * Validation function to parse value. This function will have the current value and old value as input parameter
     * and will return a boolean value. The validation status of each property will be displayed in the watchers and
     * will be retrievable using the getValidation() method.
     */
    __validate?: (value: T[K], previousValue: T[K]) => boolean;

    /**
     * If set to true, the validation function will become blocking and the property will be updated only if the
     * validation function is successful. THe default value is `false`.
     */
    __strict?: boolean;

    /**
     * If the value is equal to the previous one, the property will not be updated. The watches will not be executed and
     * the property will have no effect on the computed related to it. The default value is `true`.
     */
    __skipEqual?: boolean;
}

type MobStoreState<T> = {
    [K in keyof T]: MobStoreComplexObject<T, K> | T[K] | MobStoreState<T[K]>;
};

export type MobStoreParams<T = any> = Partial<MobStoreState<T>>;

export type MobStoreWatchWaintList = Map<string, Map<string, any>>;
