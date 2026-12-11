export interface GoToParamsType {
    prop: string;
    toValue: number;
    toFn: () => number;
    toIsFn: boolean;
    settled: boolean;
}

export interface GoFromType {
    prop: string;
    fromValue: number;
    currentValue: number;
    fromFn: () => number;
    fromIsFn: boolean;
    settled: boolean;
}

export interface GoFromToType {
    prop: string;
    fromValue: number;
    fromFn: () => number;
    fromIsFn: boolean;
    toValue: number;
    toFn: () => number;
    toIsFn: boolean;
    currentValue: number;
    settled: boolean;
}

export type AllActionType = GoToParamsType | GoFromType | GoFromToType;

export interface TweenParam {
    currentValue: number;
    fromFn: () => number;
    fromIsFn: boolean;
    fromValue: number;
    prop: string;
    settled: boolean;
    shouldUpdate: boolean;
    toFn: number;
    toIsFn: () => number;
    toValProcessed: number;
    toValue: number;
    toValueOnPause: number;
}

/**
 * Merge tween data Mapped type. Merge Type with TargetType
 */
type MergetTweenReturnType<Type, TargetType> = {
    [Property in keyof Type]: TargetType[Property];
};

export type MergeTweenData = <T extends Record<'prop', any>[]>(
    newData: AllActionType[],
    data: T
) => MergetTweenReturnType<AllActionType[], T>;

/**
 * Relative values of a call, all tweens.
 */
interface RequiredCommonTweenField {
    fromValue: number;
    toValue: number;
    currentValue: number;
    settled: boolean;
    prop: string;
}

export type ApplyRelative = <P extends { prop: string }>(
    parsed: P[],
    arr: { prop: string; currentValue: number }[],
    isRelative: boolean
) => P[];

/**
 * Set toValProcessed, time tween.
 */
export interface RequiredTwenFileds {
    currentValue: number;
    fromValue: number;
    settled: boolean;
    shouldUpdate: boolean;
    toValProcessed: number;
    toValue: number;
}

export type SetToValProcessed = <T extends Record<string, any>>(
    arr: (RequiredTwenFileds & T)[]
) => (RequiredTwenFileds & T)[];

/**
 * Update tween value from another.
 */
export type UpdateTweenValue = <T extends Record<string, any>>(
    arr: (RequiredCommonTweenField & T)[]
) => (RequiredCommonTweenField & T)[];

/**
 * Reverse tween value: froValue => toValue & toValue => fromValue
 */
export interface SetReverseValueReuiredProps {
    fromValue: number;
    toValue: number;
}

export type SetReverseValues = <
    O extends Record<'prop', any>,
    T extends Record<string, any>,
>(
    obj: O,
    arr: (SetReverseValueReuiredProps & T)[]
) => (SetReverseValueReuiredProps & T)[];
