import T from '@/constants/theme'
import { X } from 'lucide-react-native'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface TagSuggestionsProps {
  search: string
  tags: string[]
  activeTags: string[]
  onSelect: (tag: string) => void
}

export const TagSuggestions = ({
  search,
  tags,
  activeTags,
  onSelect
}: TagSuggestionsProps) => {
  const filtered = tags
    .filter((t) => {
      const matchSearch = t.toLowerCase().includes(search.toLowerCase())
      const notActive = !activeTags.includes(t)
      return matchSearch && notActive
    })
    .slice(0, 3)

  if (filtered.length === 0) {
    return null
  }

  return (
    <View style={styles.container}>
      {filtered?.map((tag, index) => (
        <>
          <TouchableOpacity
            key={tag}
            style={styles.tag}
            onPress={() => onSelect(tag)}
            activeOpacity={1}
          >
            <Text style={styles.tagText} numberOfLines={1}>
              {tag}
            </Text>
            {activeTags.includes(tag) && (
              <View style={styles.tagDelete}>
                <X size={16} color={T.colors.darkChill} />
              </View>
            )}
          </TouchableOpacity>
          {index < filtered.length - 1 && <View style={styles.tagDivider} />}
        </>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    zIndex: 5,
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    display: 'flex',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: T.colors.greyGreen,
    overflow: 'hidden',
    boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.12)'
  },
  tag: {
    backgroundColor: T.colors.whiteChill,
    height: 48,
    paddingHorizontal: 14,
    display: 'flex',
    justifyContent: 'center'
  },
  tagText: {
    ...T.typos.p,
    color: T.colors.darkChill,
    textTransform: 'capitalize'
  },
  tagDelete: {
    position: 'absolute',
    right: 14,
    top: '50%',
    transform: [{ translateY: -8 }]
  },
  tagDivider: {
    height: 1,
    backgroundColor: T.colors.greyGreen
  }
})
