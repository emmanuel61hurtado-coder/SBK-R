import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useStore } from '../data/store';
import { useRideData } from '../data/useRideData';
import { distanceUnit, distanceValue, fmtAngle, fmtDate, fmtDistance, fmtDuration, fmtSpeed, speedUnit, speedValue } from '../domain/format';
import { distanceM } from '../domain/geo';
import { deltaByDistance } from '../domain/laps';
import type { Ride } from '../domain/types';
import { Chart } from '../ui/Chart';
import { Button, Card, Choice, Empty, Item, Notice, Screen } from '../ui/components';
import { chart } from '../ui/theme';

export default function Compare() {
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const data = useStore();
  const [a, setA] = useState<string | null>(params.a ?? null);
  const [b, setB] = useState<string | null>(params.b ?? null);
  const [cursor, setCursor] = useState<number | null>(null);
  const rideA = data.rides.find((r) => r.id === a);
  const rideB = data.rides.find((r) => r.id === b);
  const dataA = useRideData(rideA);
  const dataB = useRideData(rideB);
  const { units } = data.settings;

  if (data.rides.length < 2) {
    return (
      <Screen title="Comparar">
        <Empty title="Faltan recorridos" text="Necesitas al menos dos para comparar.">
          <Button label="Ir al historial" onPress={() => router.replace('/history')} />
        </Empty>
      </Screen>
    );
  }

  const label = (r: Ride) => `${r.title} · ${fmtDate(r.startedAt)}`;
  const options = [...data.rides].sort((x, y) => y.startedAt - x.startedAt).map((r) => ({ value: r.id as string | null, label: label(r) }));

  const ready = dataA.status === 'ready' && dataB.status === 'ready' ? { a: dataA.points, b: dataB.points } : null;
  const comparable =
    ready && ready.a.length > 1 && ready.b.length > 1 && distanceM(ready.a[0], ready.b[0]) <= 200 &&
    Math.abs(rideA!.summary.distanceM - rideB!.summary.distanceM) <= 0.2 * Math.max(rideA!.summary.distanceM, rideB!.summary.distanceM);
  const delta = ready && comparable ? deltaByDistance(ready.a, ready.b) : [];
  const formatX = (v: number) => `${v.toFixed(2)} ${distanceUnit(units)}`;

  const rows: [string, (r: Ride) => string][] = [
    ['Distancia', (r) => fmtDistance(r.summary.distanceM, units, 2)],
    ['Duración', (r) => fmtDuration(r.summary.durationS)],
    ['Velocidad media', (r) => fmtSpeed(r.summary.avgSpeedMps, units)],
    ['Velocidad máxima', (r) => fmtSpeed(r.summary.maxSpeedMps, units)],
    ['Inclinación izq. (estimada)', (r) => fmtAngle(r.summary.maxLeanLeftDeg)],
    ['Inclinación der. (estimada)', (r) => fmtAngle(r.summary.maxLeanRightDeg)],
  ];

  return (
    <Screen title="Comparar">
      <Card>
        <Choice label="Recorrido A" value={a} onChange={setA} options={options} />
        <Choice label="Recorrido B" value={b} onChange={setB} options={options} />
      </Card>
      {rideA && rideB ? (
        <>
          <Card title="Resumen (A frente a B)">
            {rows.map(([name, value]) => (
              <Item key={name} title={name} subtitle={`A: ${value(rideA)}   ·   B: ${value(rideB)}`} />
            ))}
          </Card>
          {!ready ? (
            <ActivityIndicator accessibilityLabel="Cargando" />
          ) : !comparable ? (
            <Notice>No parecen la misma ruta (inicio o distancia muy distintos): solo se comparan los resúmenes.</Notice>
          ) : (
            <Card title="Por distancia">
              <Chart
                title={`Velocidad (${speedUnit(units)})`}
                series={[
                  { name: 'A', color: chart.primary, x: ready.a.map((p) => distanceValue(p.distance, units)), y: ready.a.map((p) => (p.speed === null ? null : speedValue(p.speed, units))) },
                  { name: 'B', color: chart.secondary, x: ready.b.map((p) => distanceValue(p.distance, units)), y: ready.b.map((p) => (p.speed === null ? null : speedValue(p.speed, units))) },
                ]}
                format={(v) => `${v.toFixed(0)} ${speedUnit(units)}`}
                formatX={formatX}
                cursor={cursor}
                onCursor={setCursor}
              />
              <Chart
                title="Diferencia de tiempo B − A (s, positivo: B va detrás)"
                series={[{ name: 'Diferencia', color: chart.tertiary, x: delta.map((d) => distanceValue(d.distance, units)), y: delta.map((d) => d.delta) }]}
                format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} s`}
                formatX={formatX}
                cursor={cursor}
                onCursor={setCursor}
              />
            </Card>
          )}
        </>
      ) : (
        <Notice>Elige dos recorridos.</Notice>
      )}
    </Screen>
  );
}
