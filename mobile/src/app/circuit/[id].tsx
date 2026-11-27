import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { newId } from '../../data/id';
import { readSamples } from '../../data/samples';
import { update, upsert, useStore } from '../../data/store';
import { useRideData } from '../../data/useRideData';
import { fmtDate, fmtLap } from '../../domain/format';
import { bestLap, detectLaps, idealLapMs, lineAt } from '../../domain/laps';
import { analyze } from '../../domain/telemetry';
import type { Circuit, Lap, Line } from '../../domain/types';
import { Chart } from '../../ui/Chart';
import { Button, Card, Confirm, Empty, Item, Notice, Row, Screen, Stat, T } from '../../ui/components';
import { Form } from '../../ui/form';
import { TrackMap } from '../../ui/TrackMap';
import { chart } from '../../ui/theme';

/** Crea un circuito sobre un recorrido, o cambia las líneas de uno existente. */
function Editor({ circuit, rideId, onDone }: { circuit?: Circuit; rideId: string; onDone: (id: string) => void }) {
  const data = useStore();
  const ride = data.rides.find((r) => r.id === rideId);
  const loaded = useRideData(ride);
  const [index, setIndex] = useState(0);
  const [finish, setFinish] = useState<Line | null>(circuit?.finishLine ?? null);
  const [sectors, setSectors] = useState<Line[]>(circuit?.sectors ?? []);
  const [error, setError] = useState<string | null>(null);

  if (loaded.status !== 'ready') {
    return <Notice>{loaded.status === 'error' ? loaded.message : 'Cargando el trazado…'}</Notice>;
  }
  const points = loaded.points;
  if (points.length < 3) return <Notice>Este recorrido no tiene trazado suficiente para crear un circuito.</Notice>;

  const move = (by: number) => setIndex((i) => Math.max(0, Math.min(points.length - 1, i + by)));
  const place = (kind: 'finish' | 'sector') => {
    const line = lineAt(points, index);
    if (!line) return setError('En ese punto no se puede determinar la dirección. Elige otro.');
    setError(null);
    if (kind === 'finish') setFinish(line);
    else setSectors((s) => [...s, line]);
  };
  const laps = finish ? detectLaps(points, finish, sectors) : [];

  return (
    <>
      <Card title="Líneas">
        <T muted>
          Toca el mapa o usa los botones para elegir el punto. Los parciales se añaden en el orden en que se recorren.
        </T>
        <TrackMap points={points} tiles={data.settings.showMapTiles} cursor={index} lines={finish ? [finish, ...sectors] : sectors} onPick={setIndex} height={320} />
        <Row>
          <Button label="◀ 10" onPress={() => move(-10)} />
          <Button label="◀ 1" onPress={() => move(-1)} />
          <Button label="1 ▶" onPress={() => move(1)} />
          <Button label="10 ▶" onPress={() => move(10)} />
        </Row>
        <T muted small>
          Punto {index + 1} de {points.length}
        </T>
        <Row>
          <Button kind="primary" label="Poner meta aquí" onPress={() => place('finish')} />
          <Button label="Añadir parcial aquí" disabled={sectors.length >= 20} onPress={() => place('sector')} />
          <Button label="Quitar parciales" disabled={!sectors.length} onPress={() => setSectors([])} />
        </Row>
        {error ? <Notice kind="danger">{error}</Notice> : null}
        {finish ? <Notice kind={laps.length ? 'success' : 'warning'}>Vueltas detectadas en este recorrido: {laps.length}</Notice> : null}
      </Card>
      <Card title="Guardar">
        <Form
          fields={[{ key: 'name', label: 'Nombre del circuito', required: true }]}
          initial={{ name: circuit?.name ?? '' }}
          submit="Guardar circuito"
          onCancel={() => (router.canGoBack() ? router.back() : router.replace('/circuits'))}
          onSubmit={(v) => {
            if (!finish) return 'Coloca primero la línea de meta.';
            const next: Circuit = { id: circuit?.id ?? newId(), name: v.name, finishLine: finish, sectors };
            void update((d) => ({
              ...d,
              circuits: upsert(d.circuits, next),
              rides: d.rides.map((r) => (r.id === rideId ? { ...r, circuitId: next.id, excludedLaps: [] } : r)),
            })).then(() => onDone(next.id));
          }}
        />
      </Card>
    </>
  );
}

type Session = { id: string; startedAt: number; laps: Lap[] };

export default function CircuitDetail() {
  const params = useLocalSearchParams<{ id: string; ride?: string }>();
  const data = useStore();
  const circuit = data.circuits.find((c) => c.id === params.id);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const rides = data.rides.filter((r) => r.circuitId === circuit?.id).sort((a, b) => a.startedAt - b.startedAt);

  useEffect(() => {
    if (!circuit) return;
    let current = true;
    Promise.all(
      rides.map(async (r) => {
        const { points } = analyze(await readSamples(r.id), r);
        const laps = detectLaps(points, circuit.finishLine, circuit.sectors).map((l) =>
          r.excludedLaps?.includes(l.number) ? { ...l, valid: false } : l,
        );
        return { id: r.id, startedAt: r.startedAt, laps };
      }),
    ).then((s) => current && setSessions(s));
    return () => {
      current = false;
    };
  }, [circuit, data.rides]);

  if (params.id === 'new') {
    return (
      <Screen title="Nuevo circuito">
        <Editor rideId={params.ride ?? ''} onDone={(id) => router.replace(`/circuit/${id}`)} />
      </Screen>
    );
  }
  if (!circuit) {
    return (
      <Screen title="Circuito">
        <Empty title="No encontrado" text="Este circuito no existe o fue eliminado.">
          <Button label="Ir a circuitos" onPress={() => router.replace('/circuits')} />
        </Empty>
      </Screen>
    );
  }

  const all = (sessions ?? []).flatMap((s) => s.laps);
  const best = bestLap(all);
  const ideal = idealLapMs(all);
  const timed = (sessions ?? []).flatMap((s, i) => {
    const b = bestLap(s.laps);
    return b ? [{ n: i + 1, seconds: b.durationMs / 1000 }] : [];
  });

  return (
    <Screen title={circuit.name} right={<Button label="Circuitos" onPress={() => router.navigate('/circuits')} />}>
      {editing && rides.length ? (
        <Editor circuit={circuit} rideId={rides[rides.length - 1].id} onDone={() => setEditing(false)} />
      ) : (
        <>
          <Row>
            <Stat label="Mejor vuelta" value={best ? fmtLap(best.durationMs) : '—'} note={best ? `± ${(best.uncertaintyMs / 1000).toFixed(1)} s` : undefined} />
            <Stat label="Vuelta ideal" value={ideal === null ? '—' : fmtLap(ideal)} note="Teórica" />
            <Stat label="Vueltas válidas" value={String(all.filter((l) => l.valid).length)} />
          </Row>
          {timed.length > 1 ? (
            <Card title="Evolución">
              <Chart
                title="Mejor vuelta por sesión (s)"
                series={[{ name: 'Mejor', color: chart.primary, x: timed.map((t) => t.n), y: timed.map((t) => t.seconds) }]}
                format={(v) => fmtLap(v * 1000)}
                formatX={(v) => `Sesión ${Math.round(v)}`}
                cursor={cursor}
                onCursor={setCursor}
              />
            </Card>
          ) : null}
          <Card title="Sesiones">
            {sessions === null ? <T muted>Calculando…</T> : null}
            {sessions && !sessions.length ? <T muted>Ningún recorrido está asignado a este circuito.</T> : null}
            {[...(sessions ?? [])].reverse().map((s) => {
              const b = bestLap(s.laps);
              return (
                <Item key={s.id} title={fmtDate(s.startedAt)} subtitle={`${s.laps.length} vueltas · Mejor ${b ? fmtLap(b.durationMs) : '—'}`} onPress={() => router.push(`/ride/${s.id}`)} />
              );
            })}
          </Card>
          <Row>
            <Button label="Cambiar líneas o nombre" disabled={!rides.length} onPress={() => setEditing(true)} />
            <Button kind="danger" label="Eliminar circuito" onPress={() => setConfirm(true)} />
          </Row>
        </>
      )}
      <Confirm
        visible={confirm}
        title="Eliminar circuito"
        message="Los recorridos se conservan, pero dejan de estar asignados."
        action="Eliminar"
        onConfirm={() =>
          void update((d) => ({
            ...d,
            circuits: d.circuits.filter((c) => c.id !== circuit.id),
            rides: d.rides.map((r) => (r.circuitId === circuit.id ? { ...r, circuitId: null } : r)),
          })).then(() => router.replace('/circuits'))
        }
        onClose={() => setConfirm(false)}
      />
    </Screen>
  );
}
