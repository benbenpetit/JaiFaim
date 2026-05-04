import T from '@/constants/theme'
import Svg, { Rect } from 'react-native-svg'

interface DashedBorderProps {
  width: number
  height: number
  radius?: number
  color?: string
  strokeWidth?: number
}

export const DashedBorder = ({
  width,
  height,
  radius = 12,
  color = T.colors.greenPrimary,
  strokeWidth = 1
}: DashedBorderProps) => {
  return (
    <Svg
      width={width}
      height={height}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        right: 0,
        pointerEvents: 'none'
      }}
    >
      <Rect
        x={1}
        y={1}
        width={width - 2}
        height={height - 2}
        rx={radius}
        ry={radius}
        fill='none'
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray='6 3'
        strokeDashoffset={3}
      />
    </Svg>
  )
}
