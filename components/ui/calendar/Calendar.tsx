import T from '@/constants/theme'
import { toDateKey, isSameDay, WEEK_DAYS } from '@/utils/date'
import { ChevronDown } from 'lucide-react-native'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useAnimatedRef,
  useAnimatedReaction,
  scrollTo
} from 'react-native-reanimated'

const WEEK_HEIGHT = 44 + 4
const VISIBLE_WEEKS_EXPANDED = 4

const getMondayOf = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

const getWeekDays = (monday: Date): Date[] => {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

const getWeekIndex = (date: Date, allWeeks: Date[][]): number => {
  return allWeeks.findIndex((week) => week.some((d) => isSameDay(d, date)))
}

export interface DayIndicators {
  midi?: string
  soir?: string
}

interface CalendarProps {
  isExpanded: boolean
  setIsExpanded: (expanded: boolean) => void
  selectedDate: Date
  onDateSelect: (date: Date) => void
  indicators?: Record<string, DayIndicators>
}

export const Calendar = ({
  isExpanded,
  setIsExpanded,
  selectedDate,
  onDateSelect,
  indicators = {}
}: CalendarProps) => {
  const PAST_WEEKS = 2
  const scrollRef = useAnimatedRef<Animated.ScrollView>()
  const currentWeekIndex = PAST_WEEKS
  const scrollOffset = useSharedValue(currentWeekIndex * WEEK_HEIGHT)
  const actualScrollY = useSharedValue(currentWeekIndex * WEEK_HEIGHT)
  const heightAnim = useSharedValue(WEEK_HEIGHT)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const currentMonday = getMondayOf(today)

  const allWeeks: Date[][] = Array.from({ length: 7 }, (_, i) => {
    const monday = new Date(currentMonday)
    monday.setDate(currentMonday.getDate() + (i - PAST_WEEKS) * 7)
    return getWeekDays(monday)
  })

  const ANIM_DURATION = 400
  const EASING = T.easings.speedy

  const scrollToDate = (date: Date) => {
    const index = getWeekIndex(date, allWeeks)
    if (index === -1) return
    const targetY = index * WEEK_HEIGHT
    scrollOffset.value = actualScrollY.value
    scrollOffset.value = withTiming(targetY, {
      duration: actualScrollY.value === targetY ? 0 : ANIM_DURATION,
      easing: EASING
    })
  }

  const handleToggle = () => {
    const nextExpanded = !isExpanded
    setIsExpanded(nextExpanded)
    if (!nextExpanded) scrollToDate(selectedDate)
    heightAnim.value = withTiming(
      nextExpanded ? WEEK_HEIGHT * VISIBLE_WEEKS_EXPANDED : WEEK_HEIGHT,
      { duration: ANIM_DURATION, easing: EASING }
    )
  }

  useAnimatedReaction(
    () => scrollOffset.value,
    (value) => scrollTo(scrollRef, 0, value, false)
  )

  const animatedStyle = useAnimatedStyle(() => ({
    height: heightAnim.value,
    overflow: 'hidden'
  }))

  return (
    <View style={styles.container}>
      <View style={styles.weekRow}>
        {WEEK_DAYS.map((day) => (
          <Text key={day} style={styles.weekDay}>
            {day.slice(0, 1)}
          </Text>
        ))}
      </View>
      <Animated.View style={animatedStyle}>
        <Animated.ScrollView
          ref={scrollRef}
          scrollEnabled={isExpanded}
          showsVerticalScrollIndicator={false}
          snapToInterval={WEEK_HEIGHT}
          decelerationRate='fast'
          overScrollMode='never'
          onScroll={(e) => {
            actualScrollY.value = e.nativeEvent.contentOffset.y
          }}
          scrollEventThrottle={16}
        >
          {allWeeks.map((week, i) => (
            <View key={i} style={styles.weekRow}>
              {week.map((date) => {
                const key = toDateKey(date)
                const isToday = isSameDay(date, today)
                const isSelected = isSameDay(date, selectedDate)
                const isPast = date < today && !isToday

                const indicator = indicators[key]
                const getIndicatorColor = (moment: 'midi' | 'soir') => {
                  if (!indicator) return undefined
                  const status = indicator[moment]
                  if (status === 'confirmed')
                    return isSelected ? T.colors.white : T.colors.greenPrimary
                  if (status === 'proposed' || status === 'open')
                    return T.colors.pink
                }
                const indicatorMidi = getIndicatorColor('midi')
                const indicatorSoir = getIndicatorColor('soir')

                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.date,
                      isSelected && {
                        backgroundColor: T.colors.greenPrimary
                      }
                    ]}
                    onPress={() => onDateSelect(date)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.dateText,
                        {
                          color: isSelected
                            ? T.colors.white
                            : T.colors.greenPrimary,
                          opacity: isPast && !isSelected ? 0.3 : 1
                        }
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                    {!!indicatorMidi && (
                      <View
                        style={[
                          styles.indicator,
                          { top: 6, backgroundColor: indicatorMidi }
                        ]}
                      />
                    )}
                    {!!indicatorSoir && (
                      <View
                        style={[
                          styles.indicator,
                          { bottom: 6, backgroundColor: indicatorSoir }
                        ]}
                      />
                    )}
                  </TouchableOpacity>
                )
              })}
            </View>
          ))}
        </Animated.ScrollView>
      </Animated.View>
      <TouchableOpacity
        style={styles.toggleBtn}
        onPress={handleToggle}
        activeOpacity={0.8}
      >
        <ChevronDown
          color={T.colors.greenPrimary}
          opacity={0.7}
          strokeWidth={1.75}
          style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
        />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: T.spacings.lg,
    gap: T.spacings.xxs
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  weekDay: {
    flex: 1,
    maxWidth: 44,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
    color: T.colors.greenPrimary,
    opacity: 0.7,
    textTransform: 'uppercase'
  },
  date: {
    flex: 1,
    maxWidth: 44,
    aspectRatio: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  dateText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    lineHeight: 16
  },
  indicator: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2
  },
  toggleBtn: {
    marginTop: -T.spacings.xs,
    alignItems: 'center',
    justifyContent: 'center',
    height: T.spacings['xl']
  },
  toggleHandle: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: T.colors.greenPrimary,
    opacity: 0.3
  }
})
