import { MobCore } from '../../../../mob-core/index.js';
import { springPresetConfig } from '../../spring/spring-config.js';

export const easeReference = {
    easeLinear: 'easeLinear',
    easeInQuad: 'easeInQuad',
    easeOutQuad: 'easeOutQuad',
    easeInOutQuad: 'easeInOutQuad',
    easeInCubic: 'easeInCubic',
    easeOutCubic: 'easeOutCubic',
    easeInOutCubic: 'easeInOutCubic',
    easeInQuart: 'easeInQuart',
    easeOutQuart: 'easeOutQuart',
    easeInOutQuart: 'easeInOutQuart',
    easeInQuint: 'easeInQuint',
    easeOutQuint: 'easeOutQuint',
    easeInOutQuint: 'easeInOutQuint',
    easeInSine: 'easeInSine',
    easeOutSine: 'easeOutSine',
    easeInOutSine: 'easeInOutSine',
    easeInExpo: 'easeInExpo',
    easeOutExpo: 'easeOutExpo',
    easeInOutExpo: 'easeInOutExpo',
    easeInCirc: 'easeInCirc',
    easeOutCirc: 'easeOutCirc',
    easeInOutCirc: 'easeInOutCirc',
    easeInElastic: 'easeInElastic',
    easeOutElastic: 'easeOutElastic',
    easeInOutElastic: 'easeInOutElastic',
    easeInBack: 'easeInBack',
    easeOutBack: 'easeOutBack',
    easeInOutBack: 'easeInOutBack',
    easeInBounce: 'easeInBounce',
    easeOutBounce: 'easeOutBounce',
    easeInOutBounce: 'easeInOutBounce',
};
export const MQ_MIN = 'min';
export const MQ_MAX = 'max';
export const defaultMqValueDefault = 'desktop';
export const easeDefault = 'easeLinear';
export const springConfigDefault = 'default';
export const mqDefault = {
    xSmall: 320,
    small: 360,
    medium: 600,
    tablet: 768,
    desktop: 992,
    large: 1200,
    xLarge: 1600,
    xxLarge: 1980,
};
export const sequencerDurationDefault = 10;
export const lerpConfigDefault = 0.06;
export const markerStartDefault = '#ff0000';
export const markerItemDefault = '#14df3b';
export const scrollerRangeDefault = 8;
export const scrollerTweenDurationDefault = 10;
export const tweenDurationDefault = 1000;
export const syncTimelineDurationDefault = 1000;
export const tweenRealtiveDefault = false;
export const springRealtiveDefault = false;
export const lerpRelativeDefault = false;
export const lerpPrecisionDefault = 0.01;
export const lerpVelocityDefault = 0.06;

/**
 * Invalid values fall back to `fallback` (the current setup), then to the library default.
 *
 * @param {import('./type.js').SetUpType} obj
 * @param {import('./type.js').SetUpType} [fallback]
 */
export const setupValidation = (obj, fallback) => {
    const deferredNextTick = checkSetUpType({
        prop: 'deferredNextTick',
        value: obj?.deferredNextTick,
        defaultValue: MobCore.store.getProp('deferredNextTick'),
        type: Boolean,
    });

    const usePassive = checkSetUpType({
        prop: 'usePassive',
        value: obj?.usePassive,
        defaultValue: MobCore.store.getProp('usePassive'),
        type: Boolean,
    });

    const throttle = checkSetUpType({
        prop: 'throttle',
        value: obj?.throttle,
        defaultValue: MobCore.store.getProp('throttle'),
        type: Number,
    });

    const mq = checkSetUpMq(obj?.mq ?? {}, fallback?.mq ?? mqDefault);

    const defaultMqValue = checkSetUpType({
        prop: 'defaultMq.value',
        value: obj?.defaultMq?.value,
        defaultValue: fallback?.defaultMq?.value ?? defaultMqValueDefault,
        type: String,
    });

    const defaultMqType = checkSetUpType({
        prop: 'defaultMq.type',
        value: obj?.defaultMq?.type,
        defaultValue: fallback?.defaultMq?.type ?? MQ_MIN,
        type: String,
    });

    const sequencerDuration = checkSetUpDuration({
        prop: 'sequencer.duration',
        value: obj?.sequencer?.duration,
        defaultValue: fallback?.sequencer?.duration ?? sequencerDurationDefault,
    });

    const sequencerEase = checkSetUpEase(
        obj?.sequencer?.ease,
        'sequencer',
        fallback?.sequencer?.ease
    );

    const syncTimelineDuration = checkSetUpDuration({
        prop: 'syncTimeline.duration',
        value: obj?.syncTimeline?.duration,
        defaultValue:
            fallback?.syncTimeline?.duration ?? syncTimelineDurationDefault,
    });

    const scrollTriggerSpringConfig = checkSetUpType({
        prop: 'scrolTrigger.springConfig',
        value: obj?.scrollTrigger?.springConfig,
        defaultValue:
            fallback?.scrollTrigger?.springConfig ?? springConfigDefault,
        type: String,
    });

    const scrollTriggerLerpConfig = checkSetUpType({
        prop: 'scrolTrigger.lerpConfig',
        value: obj?.scrollTrigger?.lerpConfig,
        defaultValue: fallback?.scrollTrigger?.lerpConfig ?? lerpConfigDefault,
        type: Number,
    });

    const scrollTriggerMarkerEnd = checkSetUpType({
        prop: 'scrolTrigger.markerColor.startEnd',
        value: obj?.scrollTrigger?.markerColor?.startEnd,
        defaultValue:
            fallback?.scrollTrigger?.markerColor?.startEnd ??
            markerStartDefault,
        type: String,
    });

    const scrollTriggerMarkerItem = checkSetUpType({
        prop: 'scrolTrigger.markerColor.item',
        value: obj?.scrollTrigger?.markerColor?.item,
        defaultValue:
            fallback?.scrollTrigger?.markerColor?.item ?? markerItemDefault,
        type: String,
    });

    const scrollerRange = checkSetUpType({
        prop: 'parallax.defaultRange',
        value: obj?.parallax?.defaultRange,
        defaultValue: fallback?.parallax?.defaultRange ?? scrollerRangeDefault,
        type: Number,
    });

    const scrollerSpringConfig = checkSetUpType({
        prop: 'parallax.springConfig',
        value: obj?.parallax?.springConfig,
        defaultValue: fallback?.parallax?.springConfig ?? springConfigDefault,
        type: String,
    });

    const scrollerLerpConfig = checkSetUpType({
        prop: 'parallax.lerpConfig',
        value: obj?.parallax?.lerpConfig,
        defaultValue: fallback?.parallax?.lerpConfig ?? lerpConfigDefault,
        type: Number,
    });

    const scrollerTweenDuration = checkSetUpDuration({
        prop: 'parallaxTween.duration',
        value: obj?.parallaxTween?.duration,
        defaultValue:
            fallback?.parallaxTween?.duration ?? scrollerTweenDurationDefault,
    });

    const scrollerTweenEase = checkSetUpEase(
        obj?.parallaxTween?.ease,
        'parallaxTween',
        fallback?.parallaxTween?.ease
    );

    const tweenDuration = checkSetUpDuration({
        prop: 'tween.duration',
        value: obj?.tween?.duration,
        defaultValue: fallback?.tween?.duration ?? tweenDurationDefault,
        allowZero: true,
    });

    const tweenEase = checkSetUpEase(
        obj?.tween?.ease,
        'tween',
        fallback?.tween?.ease
    );

    const tweenRelative = checkSetUpType({
        prop: 'tween.relative',
        value: obj?.tween?.relative,
        defaultValue: fallback?.tween?.relative ?? tweenRealtiveDefault,
        type: Boolean,
    });

    const springRelative = checkSetUpType({
        prop: 'spring.relative',
        value: obj?.spring?.relative,
        defaultValue: fallback?.spring?.relative ?? springRealtiveDefault,
        type: Boolean,
    });

    const lerpRelative = checkSetUpType({
        prop: 'lerp.relative',
        value: obj?.lerp?.relative,
        defaultValue: fallback?.lerp?.relative ?? lerpRelativeDefault,
        type: Boolean,
    });

    const lerpPrecision = checkSetUpType({
        prop: 'lerp.precision',
        value: obj?.lerp?.precision,
        defaultValue: fallback?.lerp?.precision ?? lerpPrecisionDefault,
        type: Number,
    });

    const lerpVelocity = checkSetUpType({
        prop: 'lerp.velocity',
        value: obj?.lerp?.velocity,
        defaultValue: fallback?.lerp?.velocity ?? lerpVelocityDefault,
        type: Number,
    });

    /**
     * @constant
     * @type {import('./type.js').SetUpType}
     */
    const result = {
        deferredNextTick,
        throttle,
        usePassive,
        mq,
        defaultMq: {
            value: defaultMqValue,
            type: defaultMqType,
        },
        sequencer: {
            duration: sequencerDuration,
            // @ts-ignore
            ease: sequencerEase,
        },
        syncTimeline: {
            duration: syncTimelineDuration,
        },
        scrollTrigger: {
            springConfig: scrollTriggerSpringConfig,
            lerpConfig: scrollTriggerLerpConfig,
            markerColor: {
                startEnd: scrollTriggerMarkerEnd,
                item: scrollTriggerMarkerItem,
            },
        },
        parallax: {
            defaultRange: scrollerRange,
            springConfig: scrollerSpringConfig,
            lerpConfig: scrollerLerpConfig,
        },
        parallaxTween: {
            duration: scrollerTweenDuration,
            // @ts-ignore
            ease: scrollerTweenEase,
        },
        tween: {
            duration: tweenDuration,
            // @ts-ignore
            ease: tweenEase,
            relative: tweenRelative,
        },
        spring: {
            relative: springRelative,
            config: obj?.spring?.config
                ? { ...springPresetConfig, ...obj.spring.config }
                : springPresetConfig,
        },
        lerp: {
            relative: lerpRelative,
            precision: lerpPrecision,
            velocity: lerpVelocity,
        },
    };

    return result;
};

/**
 * Check if prop valid
 *
 * @param {Object} obj
 * @param {any} obj.prop
 * @param {any} obj.value
 * @param {any} obj.defaultValue
 * @param {any} obj.type
 * @returns Any
 */
const checkSetUpType = ({ prop, value, defaultValue, type }) => {
    const isValid = MobCore.checkType(type, value);
    if (!isValid)
        console.warn(
            `handleSetUp error: ${prop}: ${value}, is not valid must be a ${MobCore.getTypeName(
                type
            )}`
        );

    return isValid ? value : defaultValue;
};

/**
 * Duration of sequencer / syncTimeline / parallaxTween: a number greater than 0 (the modules use it as a divisor).
 * Tween: a number greater than or equal to 0 (0 = immediate tween).
 *
 * @param {Object} obj
 * @param {string} obj.prop
 * @param {any} obj.value
 * @param {number} obj.defaultValue
 * @param {boolean} [obj.allowZero]
 * @returns {number}
 */
const checkSetUpDuration = ({
    prop,
    value,
    defaultValue,
    allowZero = false,
}) => {
    const isValid =
        MobCore.checkType(Number, value) &&
        (allowZero ? value >= 0 : value > 0);
    if (!isValid)
        console.warn(
            `handleSetUp error: ${prop}: ${value}, is not valid must be a Number greater than ${allowZero ? 'or equal to ' : ''}0`
        );

    return isValid ? value : defaultValue;
};

/**
 * @param {Record<string, any>} obj
 * @param {Record<string, number>} [defaultValue]
 * @returns Any
 */
const checkSetUpMq = (obj, defaultValue = mqDefault) => {
    const isValid =
        MobCore.checkType(Object, obj) &&
        Object.values(obj).every((value) => {
            return MobCore.checkType(Number, value);
        });

    if (!isValid)
        console.warn(
            `handleSetUp error: mq must be an object as { ..., String: Number }`
        );

    return isValid ? obj : defaultValue;
};

/**
 * @param {string | undefined} value
 * @param {string} label
 * @param {string} [defaultValue]
 * @returns String
 */
export const checkSetUpEase = (value, label, defaultValue = easeDefault) => {
    // @ts-ignore
    const isValid = Object.keys(easeReference).includes(value);
    if (!isValid && value !== undefined && value !== null)
        console.warn(
            `handleSetUp error: ${label}.ease properties is not valid`
        );

    return isValid ? value : defaultValue;
};
