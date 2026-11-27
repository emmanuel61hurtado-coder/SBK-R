import { router } from 'expo-router';
import { Platform } from 'react-native';

import { location } from '../data/location';
import { useRecorder } from '../data/recorder';
import { update, useStore } from '../data/store';
import { distanceValue, distanceUnit, fmtDate, fmtDistance, fmtDuration, today } from '../domain/format';
import { odometerM, reminderStatus } from '../domain/garage';
import { Button, Card, Item, Notice, Row, Screen, Stat, T } from '../ui/components';

export default function Home() {
  const data = useStore();
  const { active } = useRecorder();
  const { units } = data.settings;

  if (!data.settings.acceptedNotice) {
    return (
      <Screen title="Bienvenido a Trazada">
        <Card title="Tu ubicación, bajo tu control">
          <T>La app usa tu ubicación solo mientras grabas un recorrido que tú inicias.</T>
          <T>
            En esta versión tus recorridos y tu garaje se guardan únicamente en este dispositivo. Si borras la app o los
            datos del navegador, se pierden: exporta una copia desde Ajustes.
          </T>
          <T>
            El mapa de fondo se descarga de OpenStreetMap, que recibe las zonas que consultas. Puedes desactivarlo en
            Ajustes.
          </T>
          <T>La velocidad, la aceleración y la inclinación son estimaciones del GPS, no mediciones profesionales.</T>
          <T>No manipules el dispositivo mientras conduces.</T>
          <Button
            kind="primary"
            label="Entendido"
            onPress={() => void update((d) => ({ ...d, settings: { ...d.settings, acceptedNotice: true } }))}
          />
        </Card>
      </Screen>
    );
  }

  const total = data.rides.reduce((sum, r) => sum + r.summary.distanceM, 0);
  const moving = data.rides.reduce((sum, r) => sum + r.summary.movingS, 0);
  const last = [...data.rides].sort((a, b) => b.startedAt - a.startedAt)[0];
  const due = data.reminders.flatMap((r) => {
    const bike = data.motorcycles.find((m) => m.id === r.motorcycleId);
    if (!bike) return [];
    const status = reminderStatus(r, today(), odometerM(bike, data.rides, data.maintenance));
    return status === 'OVERDUE' || status === 'SOON' ? [{ r, bike, status }] : [];
  });

  return (
    <Screen title="Inicio">
      {active ? (
        <Card title={active.status === 'INTERRUPTED' ? 'Grabación interrumpida' : 'Grabación en curso'}>
          <T muted>Iniciada el {fmtDate(active.startedAt)}.</T>
          <Button big kind="primary" label="Volver a la grabación" onPress={() => router.navigate('/record')} />
        </Card>
      ) : (
        <Button big kind="primary" label="Grabar recorrido" onPress={() => router.navigate('/record')} />
      )}
      {Platform.OS === 'web' && !location.background ? (
        <Notice>En el navegador la grabación se detiene si bloqueas la pantalla o cambias de aplicación.</Notice>
      ) : null}

      <Row>
        <Stat label="Recorridos" value={String(data.rides.length)} />
        <Stat label={`Distancia (${distanceUnit(units)})`} value={distanceValue(total, units).toFixed(0)} />
        <Stat label="Tiempo en movimiento" value={fmtDuration(moving)} />
      </Row>

      {last ? (
        <Card title="Último recorrido">
          <Item
            title={last.title}
            subtitle={`${fmtDate(last.startedAt)} · ${fmtDistance(last.summary.distanceM, units)} · ${fmtDuration(last.summary.durationS)}`}
            onPress={() => router.push(`/ride/${last.id}`)}
          />
        </Card>
      ) : (
        <Card title="Aún no hay recorridos">
          <T muted>Graba el primero para ver aquí tus estadísticas.</T>
        </Card>
      )}

      {due.length ? (
        <Card title="Mantenimiento pendiente">
          {due.map(({ r, bike, status }) => (
            <Item
              key={r.id}
              title={r.title}
              subtitle={`${bike.brand} ${bike.model} · ${status === 'OVERDUE' ? 'Vencido' : 'Próximo'}`}
              onPress={() => router.push(`/bike/${bike.id}`)}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
