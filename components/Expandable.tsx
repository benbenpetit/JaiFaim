import { PropsWithChildren } from 'react'
import Animated, {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  Easing,
  type SharedValue,
  EasingFunctionFactory,
  EasingFunction
} from 'react-native-reanimated'
import { scheduleOnUI } from 'react-native-worklets'

const DEFAULT_DURATION = 400

interface ExpandableProps {
  expanded: boolean
  renderWhenCollapsed?: boolean
  easing?: EasingFunction | EasingFunctionFactory
  duration?: number
  expandDuration?: number
  collapseDuration?: number
  collapsedHeight?: number
  style?: any
}

const setMeasuredHeight = (
  measuredHeight: SharedValue<number>,
  height: number
) => {
  'worklet'
  measuredHeight.value = height
}

export const Expandable = ({
  expanded = false,
  duration = DEFAULT_DURATION,
  expandDuration,
  collapseDuration,
  collapsedHeight = 0,
  renderWhenCollapsed = true,
  easing,
  style,
  children
}: PropsWithChildren<ExpandableProps>) => {
  const contentRef = useAnimatedRef<Animated.View>()
  const measuredHeight = useSharedValue(0)
  const expandedValue = useDerivedValue(() => (expanded ? 1 : 0), [expanded])

  const measureContent = () => {
    'worklet'
    const measured = measure(contentRef)
    if (
      measured &&
      measured.height > 0 &&
      measured.height !== measuredHeight.value
    ) {
      setMeasuredHeight(measuredHeight, measured.height)
    }
  }

  useAnimatedReaction(
    () => expandedValue.value,
    (current, previous) => {
      if (current === 1 && previous !== 1) {
        measureContent()
      }
    },
    []
  )

  const isCollapsed = useSharedValue(!expanded)

  useAnimatedReaction(
    () => expandedValue.value,
    (current, previous) => {
      if (current === 0) {
        isCollapsed.value = true
      } else {
        isCollapsed.value = false
      }
    }
  )

  const prevCollapsedHeight = useSharedValue(collapsedHeight)

  const animatedStyle = useAnimatedStyle(() => {
    const isExpanding = expandedValue.value === 1
    const targetHeight = isExpanding ? measuredHeight.value : collapsedHeight
    const animDuration = isExpanding
      ? (expandDuration ?? duration)
      : (collapseDuration ?? duration)
    const animEasing = easing ?? Easing.out(Easing.cubic)

    const instantaneous =
      isCollapsed.value &&
      prevCollapsedHeight.value > 0 &&
      collapsedHeight === 0

    prevCollapsedHeight.value = collapsedHeight

    return {
      height: withTiming(targetHeight, {
        duration: instantaneous ? 0 : animDuration,
        easing: animEasing
      }),
      opacity: withTiming(isExpanding ? 1 : collapsedHeight > 0 ? 1 : 0, {
        duration: instantaneous ? 0 : animDuration,
        easing: animEasing
      }),
      overflow: 'hidden'
    }
  }, [duration, expandDuration, collapseDuration, easing, collapsedHeight])

  return (
    <Animated.View style={{ ...animatedStyle }}>
      <Animated.View
        ref={contentRef}
        onLayout={() => {
          scheduleOnUI(measureContent)
        }}
        style={{ position: 'absolute', width: '100%', ...style }}
      >
        {(expanded || renderWhenCollapsed || collapsedHeight > 0) && children}
      </Animated.View>
    </Animated.View>
  )
}
