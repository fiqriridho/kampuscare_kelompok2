// types/location.ts
// Interface untuk response API https://api.nthusa.tw/locations

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Location {
  name: string;
  latitude: string;
  longitude: string;
}
