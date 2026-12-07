import { Linking } from 'react-native';

import type { InspectionJob } from '@/src/lib/types';
import type { GeoPoint } from '@/src/lib/travel';

type MapPoint = { latitude: number; longitude: number };

function coord(point: MapPoint) {
  return `${point.latitude},${point.longitude}`;
}

function destinationToken(job: InspectionJob): string {
  if (job.latitude != null && job.longitude != null) {
    return `${job.latitude},${job.longitude}`;
  }
  return encodeURIComponent(job.propertyAddress);
}

function appleDirectionsUrl(job: InspectionJob, origin?: MapPoint | null) {
  const destination = destinationToken(job);
  const start = origin ? `&saddr=${coord(origin)}` : '';
  return `http://maps.apple.com/?daddr=${destination}${start}&dirflg=d`;
}

function appleSearchUrl(point: GeoPoint | null) {
  if (!point) return 'http://maps.apple.com/';
  const label = encodeURIComponent(`${point.latitude},${point.longitude}`);
  return `http://maps.apple.com/?ll=${coord(point)}&q=${label}`;
}

/** Opens the Apple Maps app. Review rejects a choice between Apple Maps and Google Maps. */
export function promptJobDirections(job: InspectionJob, origin?: MapPoint | null) {
  void Linking.openURL(appleDirectionsUrl(job, origin));
}

export function promptMapSearch(point: GeoPoint | null) {
  void Linking.openURL(appleSearchUrl(point));
}
