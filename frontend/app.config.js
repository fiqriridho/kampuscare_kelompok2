module.exports = ({ config }) => {
  const appEnv = process.env.EXPO_PUBLIC_APP_ENV;
  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
  if (['preview', 'production'].includes(appEnv) && !apiUrl.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_API_URL wajib HTTPS untuk build preview/production');
  }

  const mapsKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  return {
    ...config,
    plugins: mapsKey
      ? [...config.plugins, ['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]]
      : config.plugins,
    extra: { ...config.extra, googleMapsEnabled: Boolean(mapsKey) },
  };
};
