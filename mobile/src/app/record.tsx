import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { location } from '../data/location';
import { finish, pause, resume, start, useRecorder, type Active } from '../data/recorder';
import { readSamples } from '../data/samples';
import { useStore } from '../data/store';
import { syncIfSignedIn } from '../data/sync';
import { distanceUnit, distanceValue, fmtDuration, speedUnit, speedValue } from '../domain/format';
import type { RideMode, Sample } from '../domain/types';
import { Button, Card, Choice, Confirm, Notice, Row, Screen, Stat, T } from '../ui/components';
import { TrackMap } from '../ui/TrackMap';
import { color, size, space } from '../ui/theme';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function Setup() {
  const data = useStore();
  const [mode, setMode] = useState<RideMode>('ROAD');
  const [bike, setBike] = useState<string | null>(data.motorcycles[0]?.id ?? null);
  const [circuit, setCircuit] = useState<string | null>(null);
  const [delay, setDelay] = useState(data.settings.countdownS);
  const [count, setCount] = useState<number | null>(null);
  const [gps, setGps] = useState<{ acc: number | null } | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    setChecking(true);
    setError(null);
    try {
      const permission = await location.requestPermission();
      if (!permission.ok) return setError(permission.reason);
      setGps({ acc: (await location.probe()).acc });
    } catch (e) {
      setError(message(e));
    } finally {
      setChecking(false);
    }
  };

  const begin = async () => {
    setError(null);
    const permission = await location.requestPermission().catch((e) => ({ ok: false as const, reason: message(e) }));
    if (!permission.ok) return setError(permission.reason);
    setCount(delay);
  };

  useEffect(() => {
    if (count === null) return;
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 1000);
      return () => clearTimeout(timer);
    }
    start({ mode, motorcycleId: bike, circuitId: mode === 'TRACK' ? circuit : null }).catch((e) => {
      setCount(null);
      setError(`No se pudo iniciar la grabación: ${message(e)}`);
    });
  }, [count, mode, bike, circuit]);

  if (count !== null) {
    return (
      <View style={styles.full}>
        <T muted>Prepárate</T>
        <Text accessibilityLiveRegion="assertive" style={styles.huge}>
          {count}
        </Text>
        <Row>
          <Button big label="Cancelar" onPress={() => setCount(null)} />
        </Row>
      </View>
    );
  }

  return (
    <Screen title="Nuevo recorrido">
      <Card>
        <Choice label="Modo" value={mode} onChange={setMode} options={[{ value: 'ROAD', label: 'Carretera' }, { value: 'TRACK', label: 'Circuito' }]} />
        <Choice
          label="Moto"
          value={bike}
          onChange={setBike}
          options={[...data.motorcycles.map((m) => ({ value: m.id as string | null, label: m.nickname || `${m.brand} ${m.model}` })), { value: null, label: 'Sin moto' }]}
        />
        {mode === 'TRACK' ? (
          data.circuits.length ? (
            <Choice
              label="Circuito"
              value={circuit}
              onChange={setCircuit}
              options={[...data.circuits.map((c) => ({ value: c.id as string | null, label: c.name })), { value: null, label: 'Sin elegir' }]}
            />
          ) : (
            <T muted small>
              Aún no tienes circuitos. Graba una sesión y crea el circuito desde su detalle.
            </T>
          )
        ) : null}
        <Choice label="Cuenta atrás" value={delay} onChange={setDelay} options={[0, 5, 10, 30].map((v) => ({ value: v, label: `${v} s` }))} />
      </Card>

      <Card title="Señal GPS">
        {gps ? (
          gps.acc !== null && gps.acc <= 25 ? (
            <Notice kind="success">Precisión actual: {Math.round(gps.acc)} m.</Notice>
          ) : (
            <Notice>Precisión baja ({gps.acc === null ? 'desconocida' : `${Math.round(gps.acc)} m`}). Sal a cielo abierto y espera.</Notice>
          )
        ) : (
          <T muted>Comprueba la señal antes de salir.</T>
        )}
        <Button label={checking ? 'Buscando…' : 'Comprobar GPS'} disabled={checking} onPress={() => void check()} />
      </Card>

      {Platform.OS === 'web' ? (
        <Notice>Mantén esta página visible y la pantalla encendida: el navegador no graba en segundo plano.</Notice>
      ) : (
        <T muted small>
          La grabación sigue con la pantalla apagada. Algunos teléfonos la cortan por ahorro de batería: desactívalo para
          Trazada.
        </T>
      )}
      {error ? <Notice kind="danger">{error}</Notice> : null}
      <Button big kind="primary" label="Iniciar" onPress={() => void begin()} />
    </Screen>
  );
}

function Recording({ active }: { active: Active }) {
  const data = useStore();
  const { error } = useRecorder();
  const now = useNow();
  const { units, hideDriving, showMapTiles } = data.settings;
  const [reveal, setReveal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [track, setTrack] = useState<Sample[]>([]);

  const recording = active.status === 'RECORDING';
  const moving = recording && (active.speedMps ?? 0) > 2;
  const showControls = !moving || reveal;
  const stale = recording && now - (active.last?.t ?? active.startedAt) > 10_000;

  useEffect(() => {
    if (!recording) return;
    // En algunos navegadores no está disponible; la grabación no depende de ello.
    activateKeepAwakeAsync('recording').catch(() => {});
    return () => {
      deactivateKeepAwake('recording')?.catch(() => {});
    };
  }, [recording]);

  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(() => setReveal(false), 10_000);
    return () => clearTimeout(timer);
  }, [reveal]);

  // El mapa solo se actualiza estando detenido.
  useEffect(() => {
    if (!moving) readSamples(active.rideId).then(setTrack).catch(() => {});
  }, [moving, active.rideId, active.count]);

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setFailure(null);
    try {
      await task();
    } catch (e) {
      setFailure(message(e));
    } finally {
      setBusy(false);
    }
  };

  const end = () =>
    run(async () => {
      const ride = await finish();
      void syncIfSignedIn();
      router.replace(ride ? `/ride/${ride.id}` : '/');
    });

  const end_ = active.pausedAt ?? (active.status === 'INTERRUPTED' ? (active.last?.t ?? active.startedAt) : now);
  const elapsed = (end_ - active.startedAt - active.pausedMs) / 1000;
  const status = active.status === 'INTERRUPTED' ? 'INTERRUMPIDA' : active.status === 'PAUSED' ? 'EN PAUSA' : stale ? 'SIN SEÑAL' : 'GRABANDO';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.driving}>
      <Pressable onLongPress={() => setReveal(true)} delayLongPress={700} style={styles.panel} accessibilityHint="Mantén pulsado para ver los controles">
        <Text accessibilityLiveRegion="polite" style={[styles.status, (stale || !recording) && { color: color.warning }]}>
          ● {status}
        </Text>
        {hideDriving && moving ? null : (
          <>
            <Text style={styles.huge}>{active.speedMps === null || stale ? '—' : Math.round(speedValue(active.speedMps, units))}</Text>
            <T muted>{speedUnit(units)} · GPS</T>
            <Row>
              <Stat label="Tiempo" value={fmtDuration(elapsed)} />
              <Stat label={distanceUnit(units)} value={distanceValue(active.distanceM, units).toFixed(2)} />
              <Stat label="Precisión" value={active.last?.acc != null ? `${Math.round(active.last.acc)} m` : '—'} />
            </Row>
          </>
        )}
      </Pressable>

      {active.status === 'INTERRUPTED' ? (
        <Notice>La app se cerró durante la grabación. Los datos hasta ese momento están guardados.</Notice>
      ) : null}
      {error ? <Notice kind="danger">{error}</Notice> : null}
      {failure ? <Notice kind="danger">{failure}</Notice> : null}

      {showControls ? (
        <Row>
          {recording ? (
            <Button big label="Pausar" disabled={busy} onPress={() => void run(pause)} />
          ) : (
            <Button big kind="primary" label="Reanudar" disabled={busy} onPress={() => void run(resume)} />
          )}
          <Button big kind="danger" label="Finalizar" disabled={busy} onPress={() => setConfirm(true)} />
        </Row>
      ) : (
        <T muted style={{ textAlign: 'center' }}>
          Detente para ver los controles. En caso necesario, mantén pulsado el panel.
        </T>
      )}

      {!moving && track.length > 1 ? <TrackMap points={track} tiles={showMapTiles} height={240} /> : null}

      <Confirm
        visible={confirm}
        title="Finalizar recorrido"
        message={active.count < 2 ? 'Todavía no hay posiciones suficientes: la sesión se descartará.' : 'Se guardará el recorrido y no podrás reanudarlo.'}
        action="Finalizar"
        onConfirm={() => void end()}
        onClose={() => setConfirm(false)}
      />
    </ScrollView>
  );
}

export default function Record() {
  const { active } = useRecorder();
  return active ? <Recording active={active} /> : <Setup />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  full: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.l, padding: space.l },
  driving: { flexGrow: 1, width: '100%', maxWidth: 720, alignSelf: 'center', padding: space.m, gap: space.m, justifyContent: 'center' },
  panel: { alignItems: 'center', gap: space.s },
  status: { color: color.accent, fontSize: size.l, fontWeight: '800', letterSpacing: 1 },
  huge: { color: color.text, fontSize: size.driving, fontWeight: '900', fontStyle: 'italic', fontVariant: ['tabular-nums'] },
});
