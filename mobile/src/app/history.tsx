import { router } from 'expo-router';
import { useState } from 'react';

import { deleteRide, update, useStore } from '../data/store';
import { fmtDate, fmtDistance, fmtDuration } from '../domain/format';
import type { RideMode } from '../domain/types';
import { Button, Card, Choice, Confirm, Empty, Item, Row, Screen } from '../ui/components';

export default function History() {
  const data = useStore();
  const [mode, setMode] = useState<RideMode | null>(null);
  const [bike, setBike] = useState<string | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  const rides = data.rides
    .filter((r) => (!mode || r.mode === mode) && (!bike || r.motorcycleId === bike) && (!onlyFavorites || r.favorite))
    .sort((a, b) => b.startedAt - a.startedAt);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const stop = () => {
    setSelecting(false);
    setSelected([]);
  };

  if (!data.rides.length) {
    return (
      <Screen title="Historial">
        <Empty title="Aún no hay recorridos" text="Los recorridos que grabes aparecerán aquí.">
          <Button kind="primary" label="Grabar recorrido" onPress={() => router.navigate('/record')} />
        </Empty>
      </Screen>
    );
  }

  return (
    <Screen title="Historial" right={<Button label={selecting ? 'Terminar' : 'Seleccionar'} onPress={() => (selecting ? stop() : setSelecting(true))} />}>
      <Card>
        <Choice label="Modo" value={mode} onChange={setMode} options={[{ value: null, label: 'Todos' }, { value: 'ROAD', label: 'Carretera' }, { value: 'TRACK', label: 'Circuito' }]} />
        {data.motorcycles.length ? (
          <Choice
            label="Moto"
            value={bike}
            onChange={setBike}
            options={[{ value: null, label: 'Todas' }, ...data.motorcycles.map((m) => ({ value: m.id as string | null, label: m.nickname || m.model }))]}
          />
        ) : null}
        <Choice label="Favoritos" value={onlyFavorites ? 1 : 0} onChange={(v) => setOnlyFavorites(v === 1)} options={[{ value: 0, label: 'Todos' }, { value: 1, label: 'Solo favoritos' }]} />
      </Card>

      {selecting ? (
        <Row>
          <Button label="Comparar 2" disabled={selected.length !== 2} onPress={() => router.push(`/compare?a=${selected[0]}&b=${selected[1]}`)} />
          <Button kind="danger" label={`Eliminar (${selected.length})`} disabled={!selected.length} onPress={() => setConfirm(true)} />
        </Row>
      ) : null}

      <Card>
        {rides.map((r) => (
          <Item
            key={r.id}
            title={`${selecting ? (selected.includes(r.id) ? '☑ ' : '☐ ') : ''}${r.title}`}
            subtitle={`${fmtDate(r.startedAt)} · ${fmtDistance(r.summary.distanceM, data.settings.units)} · ${fmtDuration(r.summary.durationS)} · ${r.mode === 'TRACK' ? 'Circuito' : 'Carretera'}`}
            onPress={() => (selecting ? toggle(r.id) : router.push(`/ride/${r.id}`))}
            right={
              <Button
                kind="ghost"
                label={r.favorite ? '★ Favorito' : '☆ Marcar'}
                onPress={() => void update((d) => ({ ...d, rides: d.rides.map((x) => (x.id === r.id ? { ...x, favorite: !x.favorite } : x)) }))}
              />
            }
          />
        ))}
        {!rides.length ? <Empty title="Sin resultados" text="Ningún recorrido coincide con los filtros." /> : null}
      </Card>

      <Confirm
        visible={confirm}
        title="Eliminar recorridos"
        message={`Se eliminarán ${selected.length} recorridos de este dispositivo. No se puede deshacer.`}
        action="Eliminar"
        onConfirm={() => {
          const ids = selected;
          stop();
          void (async () => {
            for (const id of ids) await deleteRide(id);
          })();
        }}
        onClose={() => setConfirm(false)}
      />
    </Screen>
  );
}
