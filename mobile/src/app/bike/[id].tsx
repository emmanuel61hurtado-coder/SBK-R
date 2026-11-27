import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { newId } from '../../data/id';
import { deleteMotorcycle, update, upsert, useStore, type Data } from '../../data/store';
import { distanceUnit, distanceValue, fmtDate, fmtDistance, today, toMeters } from '../../domain/format';
import { completeReminder, odometerM, reminderStatus } from '../../domain/garage';
import type { Maintenance, Reminder, Tire } from '../../domain/types';
import { BikeForm } from '../../ui/BikeForm';
import { Button, Card, Confirm, Dialog, Empty, Item, Row, Screen, Stat, T } from '../../ui/components';
import { Form, numberOrNull, type Field, type Values } from '../../ui/form';

type Kind = 'maintenance' | 'tires' | 'reminders';
type Editing = { kind: Kind; id: string | null } | null;

const STATUS = { DONE: 'Hecho', OVERDUE: 'Vencido', SOON: 'Próximo', OK: 'Al día' };

export default function Bike() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useStore();
  const bike = data.motorcycles.find((m) => m.id === id);
  const [editBike, setEditBike] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<{ kind: Kind | 'bike'; id: string; name: string } | null>(null);

  if (!bike) {
    return (
      <Screen title="Moto">
        <Empty title="No encontrada" text="Esta moto no existe o fue eliminada.">
          <Button label="Ir al garaje" onPress={() => router.replace('/garage')} />
        </Empty>
      </Screen>
    );
  }

  const { units } = data.settings;
  const odometer = odometerM(bike, data.rides, data.maintenance);
  const mine = <V extends { motorcycleId: string }>(list: V[]) => list.filter((x) => x.motorcycleId === bike.id);
  const services = mine(data.maintenance).sort((a, b) => b.date.localeCompare(a.date));
  const tires = mine(data.tires).sort((a, b) => b.mountedOn.localeCompare(a.mountedOn));
  const reminders = mine(data.reminders);
  const rides = data.rides.filter((r) => r.motorcycleId === bike.id).sort((a, b) => b.startedAt - a.startedAt);
  const distance = (m: number | null) => (m === null ? '' : String(Math.round(distanceValue(m, units))));
  const meters = (v: string) => {
    const n = numberOrNull(v);
    return n === null ? null : toMeters(n, units);
  };

  const save = <K extends Kind>(kind: K, item: Data[K][number]) => {
    void update((d) => ({ ...d, [kind]: upsert<{ id: string }>(d[kind], item) }));
    setEditing(null);
  };

  const forms: Record<Kind, { title: string; fields: Field[]; initial: (id: string | null) => Values; submit: (v: Values, id: string) => string | void }> = {
    maintenance: {
      title: 'Mantenimiento',
      fields: [
        { key: 'date', label: 'Fecha', type: 'date', required: true },
        { key: 'type', label: 'Trabajo realizado', required: true },
        { key: 'odometer', label: `Odómetro (${distanceUnit(units)})`, type: 'number' },
        { key: 'cost', label: 'Coste (COP)', type: 'number' },
        { key: 'parts', label: 'Repuestos usados y referencias', multiline: true },
        { key: 'notes', label: 'Notas', multiline: true },
      ],
      initial: (key) => {
        const m = services.find((x) => x.id === key);
        return { date: m?.date ?? today(), type: m?.type ?? '', odometer: m ? distance(m.odometerM) : '', cost: m?.cost?.toString() ?? '', parts: m?.parts ?? '', notes: m?.notes ?? '' };
      },
      submit: (v, key) => {
        const item: Maintenance = { id: key, motorcycleId: bike.id, date: v.date, type: v.type, odometerM: meters(v.odometer), cost: numberOrNull(v.cost), parts: v.parts, notes: v.notes };
        save('maintenance', item);
      },
    },
    tires: {
      title: 'Neumáticos',
      fields: [
        { key: 'brand', label: 'Marca', required: true },
        { key: 'model', label: 'Modelo', required: true },
        { key: 'mounted', label: 'Montados el', type: 'date', required: true },
        { key: 'front', label: 'Presión delantera en frío (kPa)', type: 'number', min: 50, max: 500 },
        { key: 'rear', label: 'Presión trasera en frío (kPa)', type: 'number', min: 50, max: 500 },
        { key: 'removed', label: 'Retirados el', type: 'date' },
      ],
      initial: (key) => {
        const t = tires.find((x) => x.id === key);
        return { brand: t?.brand ?? '', model: t?.model ?? '', mounted: t?.mountedOn ?? today(), front: t?.frontKpa?.toString() ?? '', rear: t?.rearKpa?.toString() ?? '', removed: t?.removedOn ?? '' };
      },
      submit: (v, key) => {
        if (v.removed && v.removed < v.mounted) return 'La retirada no puede ser anterior al montaje.';
        const item: Tire = { id: key, motorcycleId: bike.id, brand: v.brand, model: v.model, mountedOn: v.mounted, frontKpa: numberOrNull(v.front), rearKpa: numberOrNull(v.rear), removedOn: v.removed || null };
        save('tires', item);
      },
    },
    reminders: {
      title: 'Recordatorio',
      fields: [
        { key: 'title', label: 'Qué recordar', required: true },
        { key: 'date', label: 'Fecha límite', type: 'date' },
        { key: 'odometer', label: `Al llegar a (${distanceUnit(units)})`, type: 'number' },
        { key: 'months', label: 'Repetir cada (meses)', type: 'number', min: 1 },
        { key: 'every', label: `Repetir cada (${distanceUnit(units)})`, type: 'number', min: 1 },
      ],
      initial: (key) => {
        const r = reminders.find((x) => x.id === key);
        return { title: r?.title ?? '', date: r?.dueDate ?? '', odometer: r ? distance(r.dueOdometerM) : '', months: r?.repeatMonths?.toString() ?? '', every: r ? distance(r.repeatM) : '' };
      },
      submit: (v, key) => {
        const months = numberOrNull(v.months);
        if (!v.date && !v.odometer) return 'Indica una fecha o un kilometraje.';
        if (months !== null && !Number.isInteger(months)) return 'Los meses deben ser un número entero.';
        const item: Reminder = { id: key, motorcycleId: bike.id, title: v.title, dueDate: v.date || null, dueOdometerM: meters(v.odometer), repeatMonths: months, repeatM: meters(v.every), done: false };
        save('reminders', item);
      },
    },
  };

  const actions = (kind: Kind, itemId: string, name: string) => (
    <>
      <Button kind="ghost" label="Editar" onPress={() => setEditing({ kind, id: itemId })} />
      <Button kind="ghost" label="Eliminar" onPress={() => setRemoving({ kind, id: itemId, name })} />
    </>
  );
  const add = (kind: Kind) => <Button label="Añadir" onPress={() => setEditing({ kind, id: null })} />;
  const form = editing ? forms[editing.kind] : null;

  return (
    <Screen title={bike.nickname || `${bike.brand} ${bike.model}`} right={<Button label="Garaje" onPress={() => router.navigate('/garage')} />}>
      <Row>
        <Stat label="Moto" value={`${bike.brand} ${bike.model}`} note={`${bike.year}${bike.displacementCc ? ` · ${bike.displacementCc} cc` : ''}`} />
        <Stat label="Odómetro" value={fmtDistance(odometer, units, 0)} note="Estimado" />
      </Row>
      {bike.notes ? <T>{bike.notes}</T> : null}
      <Row>
        <Button label="Editar moto" onPress={() => setEditBike(true)} />
        <Button kind="danger" label="Eliminar moto" onPress={() => setRemoving({ kind: 'bike', id: bike.id, name: `${bike.brand} ${bike.model}` })} />
      </Row>

      <Card title="Recordatorios">
        {reminders.map((r) => {
          const status = reminderStatus(r, today(), odometer);
          return (
            <Item
              key={r.id}
              title={`${r.title} · ${STATUS[status]}`}
              subtitle={[r.dueDate, r.dueOdometerM === null ? null : `a los ${fmtDistance(r.dueOdometerM, units, 0)}`].filter(Boolean).join(' · ')}
              right={
                <Row>
                  {r.done ? null : <Button kind="ghost" label="Hecho" onPress={() => save('reminders', completeReminder(r, today(), odometer))} />}
                  {actions('reminders', r.id, r.title)}
                </Row>
              }
            />
          );
        })}
        <T muted small>Los avisos se muestran dentro de la app; esta versión no envía notificaciones.</T>
        {add('reminders')}
      </Card>

      <Card title="Mantenimiento y repuestos">
        {services.map((m) => (
          <Item
            key={m.id}
            title={`${m.type} · ${m.date}`}
            subtitle={[
              m.odometerM === null ? null : fmtDistance(m.odometerM, units, 0),
              m.cost === null ? null : `$ ${m.cost.toLocaleString('es-CO')}`,
              m.parts ? `Repuestos: ${m.parts}` : null,
              m.notes || null,
            ].filter(Boolean).join(' · ')}
            right={<Row>{actions('maintenance', m.id, m.type)}</Row>}
          />
        ))}
        {!services.length ? <T muted>Sin registros.</T> : null}
        {add('maintenance')}
      </Card>

      <Card title="Neumáticos">
        {tires.map((t) => (
          <Item
            key={t.id}
            title={`${t.brand} ${t.model}${t.removedOn ? ' · Retirados' : ''}`}
            subtitle={`Montados ${t.mountedOn} · Presión ${t.frontKpa ?? '—'} / ${t.rearKpa ?? '—'} kPa`}
            right={<Row>{actions('tires', t.id, `${t.brand} ${t.model}`)}</Row>}
          />
        ))}
        {!tires.length ? <T muted>Sin registros.</T> : null}
        {add('tires')}
      </Card>

      <Card title="Recorridos con esta moto">
        {rides.slice(0, 20).map((r) => (
          <Item key={r.id} title={r.title} subtitle={`${fmtDate(r.startedAt)} · ${fmtDistance(r.summary.distanceM, units)}`} onPress={() => router.push(`/ride/${r.id}`)} />
        ))}
        {!rides.length ? <T muted>Aún ninguno.</T> : null}
      </Card>

      <Dialog visible={editBike} title="Editar moto" onClose={() => setEditBike(false)}>
        <BikeForm
          bike={bike}
          units={units}
          onCancel={() => setEditBike(false)}
          onSave={(m) => {
            void update((d) => ({ ...d, motorcycles: upsert(d.motorcycles, m) }));
            setEditBike(false);
          }}
        />
      </Dialog>
      <Dialog visible={form !== null} title={form?.title ?? ''} onClose={() => setEditing(null)}>
        {form && editing ? (
          <Form
            fields={form.fields}
            initial={form.initial(editing.id)}
            submit="Guardar"
            onCancel={() => setEditing(null)}
            onSubmit={(v) => form.submit(v, editing.id ?? newId())}
          />
        ) : null}
      </Dialog>
      <Confirm
        visible={removing !== null}
        title="Eliminar"
        message={
          removing?.kind === 'bike'
            ? `Se eliminarán ${removing.name} y su mantenimiento, neumáticos y recordatorios. Los recorridos se conservan.`
            : `Se eliminará «${removing?.name}». No se puede deshacer.`
        }
        action="Eliminar"
        onConfirm={() => {
          if (!removing) return;
          const { kind, id: target } = removing;
          if (kind === 'bike') void deleteMotorcycle(target).then(() => router.replace('/garage'));
          else void update((d) => ({ ...d, [kind]: d[kind].filter((x) => x.id !== target) }));
        }}
        onClose={() => setRemoving(null)}
      />
    </Screen>
  );
}
