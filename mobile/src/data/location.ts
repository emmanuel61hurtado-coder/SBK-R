// Android e iOS: actualizaciones con servicio en primer plano (sigue con la pantalla apagada).
// Requiere una compilación propia; en Expo Go no hay grabación en segundo plano.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { PermissionsAndroid, Platform } from 'react-native';

import type { Fix, LocationSource, Sink } from './location.types';

const TASK = 'trazada-location';
let sink: Sink = () => {};
let fail: (message: string) => void = () => {};

const toFix = (l: Location.LocationObject): Fix => ({
  t: l.timestamp,
  lat: l.coords.latitude,
  lon: l.coords.longitude,
  alt: l.coords.altitude,
  acc: l.coords.accuracy,
  speed: l.coords.speed !== null && l.coords.speed >= 0 ? l.coords.speed : null,
  heading: l.coords.heading !== null && l.coords.heading >= 0 ? l.coords.heading : null,
  mock: l.mocked === true,
});

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error) fail(error.message);
  else if (data?.locations) await sink(data.locations.map(toFix));
});

export const location: LocationSource = {
  background: true,
  setSink(next, onError) {
    sink = next;
    fail = onError;
  },
  async requestPermission() {
    if (!(await Location.hasServicesEnabledAsync())) {
      return { ok: false, reason: 'La ubicación del teléfono está apagada. Actívala en los ajustes.' };
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return { ok: false, reason: 'Sin permiso de ubicación no se puede grabar. Concédelo en los ajustes de la app.' };
    }
    // Desde Android 13 hace falta permiso para ver el aviso de grabación. Sin él se graba igualmente.
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    }
    return { ok: true };
  },
  async probe() {
    return toFix(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation }));
  },
  async start() {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      activityType: Location.ActivityType.AutomotiveNavigation,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Trazada está grabando',
        notificationBody: 'Toca para volver al recorrido.',
        notificationColor: '#C6F432',
        killServiceOnDestroy: false,
      },
    });
  },
  async stop() {
    if (await this.isRunning()) await Location.stopLocationUpdatesAsync(TASK);
  },
  isRunning: () => Location.hasStartedLocationUpdatesAsync(TASK),
};
