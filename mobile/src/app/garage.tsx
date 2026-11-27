import { router } from 'expo-router';
import { useState } from 'react';

import { update, useStore } from '../data/store';
import { fmtDistance } from '../domain/format';
import { odometerM } from '../domain/garage';
import { BikeForm } from '../ui/BikeForm';
import { Button, Card, Dialog, Empty, Item, Row, Screen } from '../ui/components';

export default function Garage() {
  const data = useStore();
  const [adding, setAdding] = useState(false);
  const { units } = data.settings;

  const move = (index: number, by: number) =>
    void update((d) => {
      const list = [...d.motorcycles];
      const [bike] = list.splice(index, 1);
      list.splice(index + by, 0, bike);
      return { ...d, motorcycles: list };
    });

  return (
    <Screen title="Garaje" right={<Button kind="primary" label="Añadir moto" onPress={() => setAdding(true)} />}>
      {data.motorcycles.length ? (
        <Card>
          {data.motorcycles.map((m, i) => (
            <Item
              key={m.id}
              title={`${m.nickname ? `${m.nickname} · ` : ''}${m.brand} ${m.model}`}
              subtitle={`${m.year} · ${fmtDistance(odometerM(m, data.rides, data.maintenance), units, 0)}${i === 0 ? ' · Predeterminada' : ''}`}
              onPress={() => router.push(`/bike/${m.id}`)}
              right={
                data.motorcycles.length > 1 ? (
                  <Row>
                    <Button kind="ghost" label="Subir" disabled={i === 0} onPress={() => move(i, -1)} />
                    <Button kind="ghost" label="Bajar" disabled={i === data.motorcycles.length - 1} onPress={() => move(i, 1)} />
                  </Row>
                ) : undefined
              }
            />
          ))}
        </Card>
      ) : (
        <Empty title="Tu garaje está vacío" text="Añade tu moto para asociarle recorridos y mantenimiento." />
      )}
      <Dialog visible={adding} title="Nueva moto" onClose={() => setAdding(false)}>
        <BikeForm
          units={units}
          onCancel={() => setAdding(false)}
          onSave={(m) => {
            void update((d) => ({ ...d, motorcycles: [...d.motorcycles, m] }));
            setAdding(false);
          }}
        />
      </Dialog>
    </Screen>
  );
}
