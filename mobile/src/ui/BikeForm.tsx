import { newId } from '../data/id';
import { distanceUnit, distanceValue, toMeters, type Units } from '../domain/format';
import type { Motorcycle } from '../domain/types';
import { Form, numberOrNull, type Field } from './form';

export function BikeForm({ bike, units, onSave, onCancel }: { bike?: Motorcycle; units: Units; onSave: (m: Motorcycle) => void; onCancel: () => void }) {
  const fields: Field[] = [
    { key: 'brand', label: 'Marca', required: true },
    { key: 'model', label: 'Modelo', required: true },
    { key: 'year', label: 'Año', type: 'number', required: true, min: 1885, max: 2100 },
    { key: 'nickname', label: 'Apodo' },
    { key: 'cc', label: 'Cilindrada (cc)', type: 'number', min: 1 },
    { key: 'odometer', label: `Odómetro al registrarla (${distanceUnit(units)})`, type: 'number' },
    { key: 'notes', label: 'Características y notas', multiline: true },
  ];
  return (
    <Form
      fields={fields}
      initial={{
        brand: bike?.brand ?? '',
        model: bike?.model ?? '',
        year: bike ? String(bike.year) : '',
        nickname: bike?.nickname ?? '',
        cc: bike?.displacementCc?.toString() ?? '',
        odometer: bike ? String(Math.round(distanceValue(bike.initialOdometerM, units))) : '',
        notes: bike?.notes ?? '',
      }}
      submit="Guardar moto"
      onCancel={onCancel}
      onSubmit={(v) => {
        const year = numberOrNull(v.year) as number;
        if (!Number.isInteger(year)) return 'El año debe ser un número entero.';
        onSave({
          id: bike?.id ?? newId(),
          brand: v.brand,
          model: v.model,
          year,
          nickname: v.nickname,
          displacementCc: numberOrNull(v.cc),
          initialOdometerM: toMeters(numberOrNull(v.odometer) ?? 0, units),
          notes: v.notes,
        });
      }}
    />
  );
}
