import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { shareText } from '../../data/share';
import { deleteRide, update, useStore } from '../../data/store';
import { useRideData } from '../../data/useRideData';
import { toCsv, toGpx, toKml } from '../../domain/export';
import {
  distanceUnit, distanceValue, fmtAccel, fmtAngle, fmtDate, fmtDistance, fmtDuration, fmtLap, fmtSpeed, speedUnit, speedValue,
} from '../../domain/format';
import { bestLap, detectLaps, idealLapMs } from '../../domain/laps';
import { applyZones, trim } from '../../domain/privacy';
import { buildSeries } from '../../domain/telemetry';
import type { Point, Ride, Sample } from '../../domain/types';
import { Chart, nearestIndex } from '../../ui/Chart';
import { Button, Card, Choice, Confirm, Dialog, Empty, Item, Notice, Row, Screen, Stat, T } from '../../ui/components';
import { Form, numberOrNull } from '../../ui/form';
import { RAMP, TrackMap } from '../../ui/TrackMap';
import { chart } from '../../ui/theme';

const QUALITY = { GOOD: 'Buena', FAIR: 'Aceptable', POOR: 'Baja', INVALID: 'No válida' };

const patch = (id: string, change: Partial<Ride>) =>
  update((d) => ({ ...d, rides: d.rides.map((r) => (r.id === id ? { ...r, ...change } : r)) }));

function ExportDialog({ ride, samples, onClose }: { ride: Ride; samples: Sample[]; onClose: () => void }) {
  const { zones } = useStore();
  const [format, setFormat] = useState<'gpx' | 'kml' | 'csv'>('gpx');
  const [hide, setHide] = useState(true);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <Dialog visible title="Exportar recorrido" onClose={onClose}>
      <Choice label="Formato" value={format} onChange={setFormat} options={[{ value: 'gpx', label: 'GPX' }, { value: 'kml', label: 'KML' }, { value: 'csv', label: 'CSV' }]} />
      {zones.length ? (
        <Choice label="Zonas de privacidad" value={hide ? 1 : 0} onChange={(v) => setHide(v === 1)} options={[{ value: 1, label: 'Ocultarlas' }, { value: 0, label: 'Incluir todo' }]} />
      ) : (
        <T muted small>No tienes zonas de privacidad. Puedes crearlas en Ajustes.</T>
      )}
      {status ? <Notice kind={status.ok ? 'success' : 'danger'}>{status.text}</Notice> : null}
      <T muted small>Segundos que se recortan del inicio y del final (el original no cambia):</T>
      <Form
        fields={[
          { key: 'start', label: 'Recortar al inicio (s)', type: 'number' },
          { key: 'end', label: 'Recortar al final (s)', type: 'number' },
        ]}
        initial={{ start: '0', end: '0' }}
        submit="Exportar"
        onCancel={onClose}
        onSubmit={(v) => {
          let out = trim(samples, numberOrNull(v.start) ?? 0, numberOrNull(v.end) ?? 0);
          if (hide) out = applyZones(out, zones);
          if (out.length < 2) return 'Con ese recorte y esas zonas no queda trazado que exportar.';
          const name = `trazada-${new Date(ride.startedAt).toISOString().slice(0, 10)}.${format}`;
          const content =
            format === 'gpx' ? toGpx(ride.title, out) : format === 'kml' ? toKml(ride.title, out) : toCsv(buildSeries(out, out[0].t));
          const type = { gpx: 'application/gpx+xml', kml: 'application/vnd.google-earth.kml+xml', csv: 'text/csv' }[format];
          setStatus(null);
          shareText(name, content, type)
            .then(() => setStatus({ ok: true, text: `Archivo ${name} generado.` }))
            .catch((e) => setStatus({ ok: false, text: `No se pudo exportar: ${e instanceof Error ? e.message : e}` }));
        }}
      />
    </Dialog>
  );
}

function Laps({ ride, points }: { ride: Ride; points: Point[] }) {
  const { circuits } = useStore();
  const circuit = circuits.find((c) => c.id === ride.circuitId);
  const excluded = ride.excludedLaps ?? [];
  const laps = circuit
    ? detectLaps(points, circuit.finishLine, circuit.sectors).map((l) =>
        excluded.includes(l.number) ? { ...l, valid: false, invalidReason: 'Descartada por ti' } : l,
      )
    : [];
  const best = bestLap(laps);
  const ideal = idealLapMs(laps);

  return (
    <Card title="Vueltas">
      {circuits.length ? (
        <Choice
          label="Circuito"
          value={ride.circuitId}
          onChange={(circuitId) => void patch(ride.id, { circuitId, excludedLaps: [] })}
          options={[{ value: null, label: 'Ninguno' }, ...circuits.map((c) => ({ value: c.id as string | null, label: c.name }))]}
        />
      ) : null}
      <Button label="Crear circuito desde este recorrido" onPress={() => router.push(`/circuit/new?ride=${ride.id}`)} />
      {circuit && !laps.length ? <T muted>No se detectaron vueltas completas con la línea de meta de este circuito.</T> : null}
      {best ? (
        <Row>
          <Stat label="Mejor vuelta" value={fmtLap(best.durationMs)} note={`± ${(best.uncertaintyMs / 1000).toFixed(1)} s`} />
          {ideal !== null ? <Stat label="Vuelta ideal" value={fmtLap(ideal)} note="Teórica" /> : null}
        </Row>
      ) : null}
      {laps.map((l) => (
        <Item
          key={l.number}
          title={`Vuelta ${l.number} · ${fmtLap(l.durationMs)}${l.number === best?.number ? ' · Mejor' : ''}`}
          subtitle={[
            `± ${(l.uncertaintyMs / 1000).toFixed(1)} s`,
            l.sectorMs.length ? `Parciales ${l.sectorMs.map(fmtLap).join(' / ')}` : '',
            l.invalidReason ?? '',
          ].filter(Boolean).join(' · ')}
          right={
            l.valid ? (
              <Button kind="ghost" label="Descartar" onPress={() => void patch(ride.id, { excludedLaps: [...excluded, l.number] })} />
            ) : excluded.includes(l.number) ? (
              <Button kind="ghost" label="Restaurar" onPress={() => void patch(ride.id, { excludedLaps: excluded.filter((n) => n !== l.number) })} />
            ) : undefined
          }
        />
      ))}
    </Card>
  );
}

export default function RideDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useStore();
  const ride = data.rides.find((r) => r.id === id);
  const loaded = useRideData(ride);
  const [cursor, setCursor] = useState<number | null>(null);
  const [axis, setAxis] = useState<'t' | 'distance'>('t');
  const [paint, setPaint] = useState<'none' | 'speed' | 'lean'>('speed');
  const [zoom, setZoom] = useState({ level: 1, start: 0 });
  const [dialog, setDialog] = useState<'edit' | 'export' | 'delete' | null>(null);
  const [bike, setBike] = useState<string | null>(null);

  if (!ride) {
    return (
      <Screen title="Recorrido">
        <Empty title="No encontrado" text="Este recorrido no existe o fue eliminado.">
          <Button label="Ir al historial" onPress={() => router.replace('/history')} />
        </Empty>
      </Screen>
    );
  }

  const { units, showMapTiles } = data.settings;
  const s = ride.summary;
  const points = loaded.status === 'ready' ? loaded.points : [];
  const x = points.map((p) => (axis === 't' ? p.t : distanceValue(p.distance, units)));
  const max = x.length ? x[x.length - 1] : 0;
  const span = max / zoom.level;
  const from = Math.min(zoom.start * max, Math.max(0, max - span));
  const range: [number, number] = [from, from + span];
  const index = cursor !== null && x.length ? nearestIndex(x, cursor) : null;
  const formatX = (v: number) => (axis === 't' ? fmtDuration(v) : `${v.toFixed(2)} ${distanceUnit(units)}`);
  const zoomTo = (level: number, start = zoom.start) =>
    setZoom({ level, start: Math.max(0, Math.min(start, 1 - 1 / level)) });

  const charts = [
    { title: `Velocidad (${speedUnit(units)})`, y: points.map((p) => (p.speed === null ? null : speedValue(p.speed, units))), color: chart.primary, format: (v: number) => `${v.toFixed(0)} ${speedUnit(units)}` },
    { title: 'Altitud (m)', y: points.map((p) => p.alt), color: chart.tertiary, format: (v: number) => `${v.toFixed(0)} m` },
    { title: 'Aceleración y frenada, estimadas (m/s²)', y: points.map((p) => p.accel), color: chart.secondary, format: (v: number) => `${v.toFixed(1)} m/s²` },
    { title: 'Inclinación estimada por trayectoria (°, + derecha)', y: points.map((p) => p.lean), color: chart.primary, format: (v: number) => `${Math.abs(v).toFixed(0)}° ${v < 0 ? 'izq.' : 'der.'}` },
  ];

  return (
    <Screen title={ride.title} right={<Button label="Historial" onPress={() => router.navigate('/history')} />}>
      <T muted>
        {fmtDate(ride.startedAt)} · {ride.mode === 'TRACK' ? 'Circuito' : 'Carretera'}
        {ride.motorcycleId ? ` · ${data.motorcycles.find((m) => m.id === ride.motorcycleId)?.model ?? ''}` : ''}
      </T>
      {ride.notes ? <T>{ride.notes}</T> : null}
      <Notice kind={s.quality === 'GOOD' ? 'success' : s.quality === 'FAIR' ? 'warning' : 'danger'}>
        Calidad de la señal: {QUALITY[s.quality]}
        {s.qualityReasons.length ? `. ${s.qualityReasons.join('. ')}.` : '.'}
      </Notice>
      <Row>
        <Stat label="Distancia" value={fmtDistance(s.distanceM, units, 2)} />
        <Stat label="Duración" value={fmtDuration(s.durationS)} />
        <Stat label="En movimiento" value={fmtDuration(s.movingS)} />
        <Stat label="Velocidad media" value={fmtSpeed(s.avgSpeedMps, units)} note="En movimiento" />
        <Stat label="Velocidad máxima" value={fmtSpeed(s.maxSpeedMps, units)} note="Según GPS" />
        <Stat label="Desnivel positivo" value={s.ascentM === null ? '—' : `${Math.round(s.ascentM)} m`} />
        <Stat label="Inclinación izq." value={fmtAngle(s.maxLeanLeftDeg)} note="Estimada" />
        <Stat label="Inclinación der." value={fmtAngle(s.maxLeanRightDeg)} note="Estimada" />
        <Stat label="Aceleración máx." value={fmtAccel(s.maxAccelMps2)} note="Estimada" />
        <Stat label="Frenada máx." value={fmtAccel(s.maxBrakeMps2)} note="Estimada" />
      </Row>
      <Row>
        <Button label={ride.favorite ? '★ Favorito' : '☆ Favorito'} onPress={() => void patch(ride.id, { favorite: !ride.favorite })} />
        <Button label="Editar" onPress={() => { setBike(ride.motorcycleId); setDialog('edit'); }} />
        <Button label="Exportar" disabled={loaded.status !== 'ready'} onPress={() => setDialog('export')} />
        <Button label="Comparar" disabled={data.rides.length < 2} onPress={() => router.push(`/compare?a=${ride.id}`)} />
        <Button kind="danger" label="Eliminar" onPress={() => setDialog('delete')} />
      </Row>

      {loaded.status === 'loading' ? <ActivityIndicator accessibilityLabel="Cargando recorrido" /> : null}
      {loaded.status === 'error' ? <Notice kind="danger">No se pudo leer el trazado: {loaded.message}</Notice> : null}
      {loaded.status === 'ready' && points.length < 2 ? <Notice>No hay suficientes posiciones válidas para dibujar el recorrido.</Notice> : null}

      {points.length >= 2 ? (
        <>
          <Card title="Mapa">
            <Choice label="Colorear por" value={paint} onChange={setPaint} options={[{ value: 'speed', label: 'Velocidad' }, { value: 'lean', label: 'Inclinación' }, { value: 'none', label: 'Sin color' }]} />
            <TrackMap
              points={points}
              tiles={showMapTiles}
              cursor={index}
              values={paint === 'none' ? undefined : points.map((p) => (paint === 'speed' ? p.speed : p.lean === null ? null : Math.abs(p.lean)))}
              onPick={(i) => setCursor(x[i])}
            />
            {paint !== 'none' ? (
              <T muted small style={{ color: RAMP[2] }}>
                Más claro = {paint === 'speed' ? 'más velocidad' : 'más inclinación estimada'}. Gris: sin dato.
              </T>
            ) : null}
          </Card>
          <Card title="Gráficas">
            <Choice label="Eje horizontal" value={axis} onChange={(a) => { setAxis(a); setCursor(null); }} options={[{ value: 't', label: 'Tiempo' }, { value: 'distance', label: 'Distancia' }]} />
            <Row>
              <Button label="Acercar" disabled={zoom.level >= 16} onPress={() => zoomTo(zoom.level * 2)} />
              <Button label="Alejar" disabled={zoom.level <= 1} onPress={() => zoomTo(zoom.level / 2)} />
              <Button label="◀ Antes" disabled={zoom.level <= 1} onPress={() => zoomTo(zoom.level, zoom.start - 0.5 / zoom.level)} />
              <Button label="Después ▶" disabled={zoom.level <= 1} onPress={() => zoomTo(zoom.level, zoom.start + 0.5 / zoom.level)} />
            </Row>
            {charts.map((c) => (
              <Chart key={c.title} title={c.title} series={[{ name: c.title, color: c.color, x, y: c.y }]} format={c.format} formatX={formatX} cursor={cursor} onCursor={setCursor} window={range} />
            ))}
          </Card>
          <Laps ride={ride} points={points} />
        </>
      ) : null}

      <Dialog visible={dialog === 'edit'} title="Editar recorrido" onClose={() => setDialog(null)}>
        {data.motorcycles.length ? (
          <Choice label="Moto" value={bike} onChange={setBike} options={[...data.motorcycles.map((m) => ({ value: m.id as string | null, label: m.nickname || m.model })), { value: null, label: 'Sin moto' }]} />
        ) : null}
        <Form
          fields={[{ key: 'title', label: 'Título', required: true }, { key: 'notes', label: 'Notas', multiline: true }]}
          initial={{ title: ride.title, notes: ride.notes }}
          submit="Guardar"
          onCancel={() => setDialog(null)}
          onSubmit={(v) => {
            void patch(ride.id, { title: v.title, notes: v.notes, motorcycleId: bike });
            setDialog(null);
          }}
        />
      </Dialog>
      {dialog === 'export' && loaded.status === 'ready' ? <ExportDialog ride={ride} samples={loaded.samples} onClose={() => setDialog(null)} /> : null}
      <Confirm
        visible={dialog === 'delete'}
        title="Eliminar recorrido"
        message="Se eliminará de este dispositivo. No se puede deshacer."
        action="Eliminar"
        onConfirm={() => void deleteRide(ride.id).then(() => router.replace('/history'))}
        onClose={() => setDialog(null)}
      />
    </Screen>
  );
}
