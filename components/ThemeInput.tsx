import React from 'react'
import {
  StyleSheet,
  StyleProp,
  TextInput,
  TextStyle,
  ViewStyle
} from 'react-native'
import T from '@/constants/theme'
import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'

interface InputProps {
  placeholder?: string
  value?: string
  onChangeText?: (text: string) => void
  dashed?: boolean
  disabled?: boolean
  errorText?: string
  showError?: boolean
  lines?: number
  style?: StyleProp<TextStyle>
  containerStyle?: StyleProp<ViewStyle>
}

export const ThemeInput = ({
  placeholder,
  value,
  onChangeText,
  dashed,
  disabled,
  errorText,
  showError,
  lines,
  style
}: InputProps) => {
  return (
    <FlexContainer rowGap='xs' style={{ flexShrink: 1 }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor={'#668D77'}
        multiline={!!lines}
        numberOfLines={lines}
        style={[
          styles.base,
          disabled && styles.disabled,
          dashed && styles.dashed,
          style
        ]}
      />
      {showError && errorText && (
        <ThemeText color='red' typo='pp' style={{ alignSelf: 'flex-start' }}>
          {errorText}
        </ThemeText>
      )}
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 40,
    color: T.colors.greenPrimary,
    borderWidth: 1,
    borderColor: T.colors.greyGreen,
    backgroundColor: 'transparent',
    ...T.typos.p
  },
  dashed: {
    borderStyle: 'dashed'
  },
  disabled: {
    backgroundColor: T.colors.greySoft
  }
})
