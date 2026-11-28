import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { signOut } from '../data/api';
import { newId } from '../data/id';
import { location } from '../data/location';
import { discard } from '../data/recorder';
import { readSamples } from '../data/samples';
import { shareText } from '../data/share';
import { deleteEverything, update, useStore, type Settings } from '../data/store';
import { resetSync } from '../data/sync';
import type { Coordinate } from '../domain/types';
import { Button, Card, Choice, Confirm, Dialog, Item, Notice, Screen, T } from '../ui/components';
import { Form, numberOrNull } from '../ui/form';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function SettingsScreen() {
  const data = useStore();
  const { settings } = data;
  const [zoneAt, setZoneAt] = useState<Coordinate | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const change = (next: Partial<Settings>) => void update((d) => ({ ...d, settings: { ...d.settings, ...next } }));
  const yesNo = [
    { value: 1, label: 'Sí' },
    { value: 0, label: 'No' },
  ];

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setStatus(null);
    try {
      await task();
    } catch (e) {
      setStatus(message(e));
    } finally {
      setBusy(false);
    }
  };

  const here = () =>
    run(async () => {
      const permission = await location.requestPermission();
      if (!permission.ok) throw new Error(permission.reason);
      const fix = await location.probe();
      setZoneAt({ lat: fix.lat, lon: fix.lon });
    });

  const exportAll = () =>
    run(async () => {
      const rides = await Promise.all(data.rides.map(async (r) => ({ ...r, samples: await readSamples(r.id) })));
      await shareText('trazada-mis-datos.json', JSON.stringify({ ...data, rides }), 'application/json');
      setStatus('Copia de tus datos generada.');
    });

  return (
    <Screen title="Ajustes">
      {status ? <Notice>{status}</Notice> : null}
      <Card title="Preferencias">
        <Choice label="Unidades" value={settings.units} onChange={(units) => change({ units })} options={[{ value: 'METRIC', label: 'km, km/h' }, { value: 'IMPERIAL', label: 'mi, mph' }]} />
        <Choice label="Cuenta atrás predeterminada" value={settings.countdownS} onChange={(countdownS) => change({ countdownS })} options={[0, 5, 10, 30].map((v) => ({ value: v, label: `${v} s` }))} />
        <Choice label="Ocultar cifras en movimiento" value={settings.hideDriving ? 1 : 0} onChange={(v) => change({ hideDriving: v === 1 })} options={yesNo} />
        <Choice label="Mapa de fondo (OpenStreetMap)" value={settings.showMapTiles ? 1 : 0} onChange={(v) => change({ showMapTiles: v === 1 })} options={yesNo} />
      </Card>

      <Card title="Zonas de privacidad">
        <T muted>Las posiciones dentro de estas zonas se pueden ocultar al exportar.</T>
        {data.zones.map((z) => (
          <Item
            key={z.id}
            title={z.name}
            subtitle={`Radio ${z.radiusM} m`}
            right={<Button kind="ghost" label="Eliminar" onPress={() => void update((d) => ({ ...d, zones: d.zones.filter((x) => x.id !== z.id) }))} />}
          />
        ))}
        <Button label={busy ? 'Espera…' : 'Crear zona en mi ubicación actual'} disabled={busy} onPress={() => void here()} />
      </Card>

      <Card title="Cuenta">
        <T muted>Opcional: sirve para sincronizar entre dispositivos.</T>
        <Button label="Cuenta y sincronización" onPress={() => router.push('/account')} />
      </Card>

      <Card title="Tus datos">
        <T>
          Se guardan en {Platform.OS === 'web' ? 'este navegador' : 'este teléfono'} y, solo si inicias sesión, también en
          tu cuenta.
        </T>
        <Button label="Descargar una copia (JSON)" disabled={busy} onPress={() => void exportAll()} />
        <Button kind="danger" label="Borrar todos mis datos" disabled={busy} onPress={() => setConfirm(true)} />
      </Card>

      <Card title="Acerca de las mediciones">
        <T muted>
          Velocidad, distancia y altitud proceden del GPS del dispositivo. La aceleración y la inclinación se estiman a
          partir de la trayectoria y no se han validado con instrumentos: no son mediciones profesionales ni sirven para
          decidir cómo conducir. Los tiempos de vuelta muestran su incertidumbre.
        </T>
        <T muted>Trazada es un proyecto independiente, versión 1.0.0 en desarrollo.</T>
      </Card>

      <Dialog visible={zoneAt !== null} title="Nueva zona de privacidad" onClose={() => setZoneAt(null)}>
        <Form
          fields={[
            { key: 'name', label: 'Nombre', required: true },
            { key: 'radius', label: 'Radio (m)', type: 'number', required: true, min: 100, max: 2000 },
          ]}
          initial={{ name: '', radius: '300' }}
          submit="Guardar zona"
          onCancel={() => setZoneAt(null)}
          onSubmit={(v) => {
            if (!zoneAt) return;
            const zone = { id: newId(), name: v.name, radiusM: numberOrNull(v.radius) as number, ...zoneAt };
            void update((d) => ({ ...d, zones: [...d.zones, zone] }));
            setZoneAt(null);
          }}
        />
      </Dialog>
      <Confirm
        visible={confirm}
        title="Borrar todos mis datos"
        message="Se eliminarán recorridos, garaje, circuitos, zonas y ajustes de este dispositivo y se cerrará la sesión. Lo ya sincronizado sigue en tu cuenta. No se puede deshacer."
        action="Borrar todo"
        onConfirm={() =>
          void run(async () => {
            await discard();
            // Cierra la sesión para que lo borrado no se vuelva a descargar. La cuenta no se elimina.
            await signOut();
            await resetSync();
            await deleteEverything();
          })
        }
        onClose={() => setConfirm(false)}
      />
    </Screen>
  );
}
