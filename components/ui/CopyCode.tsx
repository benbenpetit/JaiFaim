import { useState } from 'react'
import { StyleProp, ViewStyle, StyleSheet } from 'react-native'
import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Button } from '@/components/ui/Button'
import { Copy } from 'lucide-react-native'
import * as Clipboard from 'expo-clipboard'

interface CopyCodeProps {
  code: string
  style?: StyleProp<ViewStyle>
}

export const CopyCode = ({ code, style }: CopyCodeProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    setCopied(true)
    Clipboard.setStringAsync(code)

    setTimeout(() => {
      setCopied(false)
    }, 2000)
  }

  return (
    <FlexContainer dir='row' columnGap='xs' center style={[style]}>
      <ThemeText
        color='greenPrimary'
        typo='h4'
        align='center'
        style={styles.text}
      >
        {copied ? 'Copié ✅' : `Code : ${code}`}
      </ThemeText>
      <Button icon={Copy} onPress={handleCopy} size='xl' />
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  text: {
    lineHeight: 24,
    textAlign: 'left'
  },
  dashed: {
    borderStyle: 'dashed'
  }
})
