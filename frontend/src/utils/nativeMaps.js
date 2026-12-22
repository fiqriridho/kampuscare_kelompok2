import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';

// react-native-maps crash di APK Android tanpa Google Maps API key.
// app.config.js menyetel extra.googleMapsEnabled hanya bila GOOGLE_MAPS_API_KEY tersedia saat build.
// Di Expo Go peta tersedia lewat key bawaan Expo Go.
const isMapsAvailable =
  Platform.OS === 'ios' ||
  (Platform.OS === 'android' &&
    (Constants.expoConfig?.extra?.googleMapsEnabled === true || isRunningInExpoGo()));

let MapView = null;
let Marker = null;
let Circle = null;

if (isMapsAvailable) {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
  Circle = Maps.Circle;
}

export { MapView, Marker, Circle };
