import { createElement } from "react";

type Coordinates = {
  latitude: number;
  longitude: number;
};

export function LocationMapPreview({
  coordinates,
}: {
  coordinates: Coordinates;
}) {
  const mapSpan = 0.005;
  const bounds = [
    coordinates.longitude - mapSpan,
    coordinates.latitude - mapSpan,
    coordinates.longitude + mapSpan,
    coordinates.latitude + mapSpan,
  ]
    .map((coordinate) => coordinate.toFixed(6))
    .join(",");
  const url = `https://www.openstreetmap.org/export/embed.html?bbox=${bounds}&layer=mapnik&marker=${coordinates.latitude.toFixed(6)},${coordinates.longitude.toFixed(6)}`;

  return createElement("iframe", {
    src: url,
    title: "Peta lokasi laporan",
    loading: "lazy",
    style: {
      display: "block",
      width: "100%",
      height: 220,
      border: 0,
      borderRadius: 12,
      backgroundColor: "#E2E8F0",
    },
  });
}
