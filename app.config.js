// Menambahkan API key Google Maps (Android) dari env tanpa menyimpannya di repo.
// Lokal: GOOGLE_MAPS_API_KEY di .env. EAS: `eas env:create --name GOOGLE_MAPS_API_KEY ...`.
export default ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      "react-native-maps",
      { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY },
    ],
  ],
});
