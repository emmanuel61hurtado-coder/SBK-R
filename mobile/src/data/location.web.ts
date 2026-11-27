// Navegador: solo graba con la página visible y la pantalla encendida.
import type { Fix, LocationSource, Permission, Sink } from './location.types';

let sink: Sink = () => {};
let fail: (message: string) => void = () => {};
let watch: number | null = null;

const toFix = (p: GeolocationPosition): Fix => ({
  t: p.timestamp,
  lat: p.coords.latitude,
  lon: p.coords.longitude,
  alt: p.coords.altitude,
  acc: p.coords.accuracy,
  speed: p.coords.speed !== null && p.coords.speed >= 0 ? p.coords.speed : null,
  heading: p.coords.heading !== null && !Number.isNaN(p.coords.heading) ? p.coords.heading : null,
  mock: false,
});

const message = (e: GeolocationPositionError) =>
  e.code === e.PERMISSION_DENIED
    ? 'El navegador bloqueó la ubicación. Permítela en los ajustes del sitio.'
    : e.code === e.TIMEOUT
      ? 'La ubicación está tardando demasiado. Comprueba la señal.'
      : 'Este dispositivo no puede determinar la ubicación ahora.';

const current = () =>
  new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 20_000,
    }),
  );

export const location: LocationSource = {
  background: false,
  setSink(next, onError) {
    sink = next;
    fail = onError;
  },
  async requestPermission(): Promise<Permission> {
    if (!globalThis.isSecureContext) {
      return { ok: false, reason: 'El navegador solo permite la ubicación en páginas HTTPS o en localhost.' };
    }
    if (!navigator.geolocation) return { ok: false, reason: 'Este navegador no ofrece ubicación.' };
    try {
      await current();
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: message(e as GeolocationPositionError) };
    }
  },
  async probe() {
    try {
      return toFix(await current());
    } catch (e) {
      throw new Error(message(e as GeolocationPositionError));
    }
  },
  async start() {
    await this.stop();
    watch = navigator.geolocation.watchPosition(
      (p) => void sink([toFix(p)]),
      (e) => fail(message(e)),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 },
    );
  },
  async stop() {
    if (watch !== null) navigator.geolocation.clearWatch(watch);
    watch = null;
  },
  async isRunning() {
    return watch !== null;
  },
};
