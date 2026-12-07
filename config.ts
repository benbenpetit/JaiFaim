const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  geminiApiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY,
  geminiModel: process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-1.5-pro',
  geminiFallbackModel: process.env.EXPO_PUBLIC_GEMINI_FALLBACK_MODEL || 'gemini-1.5-turbo'
}

export default config
