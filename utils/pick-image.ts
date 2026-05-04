import * as ImagePicker from 'expo-image-picker'
import { Alert, Image } from 'react-native'

export const pickImage = async () => {
  const permissionResult =
    await ImagePicker.requestMediaLibraryPermissionsAsync()

  if (!permissionResult.granted) {
    Alert.alert(
      'Permission required',
      'Permission to access the media library is required.'
    )
    return
  }

  let result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    aspect: [1, 1],
    quality: 1
  })

  return result
}

export const getImageSize = (
  uri: string
): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    Image.getSize(uri, (width, height) => resolve({ width, height }), reject)
  })
