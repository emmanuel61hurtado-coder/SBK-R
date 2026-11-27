import { router } from 'expo-router';

import { useStore } from '../data/store';
import { Button, Card, Empty, Item, Screen } from '../ui/components';

export default function Circuits() {
  const { circuits, rides } = useStore();
  return (
    <Screen title="Circuitos">
      {circuits.length ? (
        <Card>
          {circuits.map((c) => {
            const sessions = rides.filter((r) => r.circuitId === c.id).length;
            return (
              <Item
                key={c.id}
                title={c.name}
                subtitle={`${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'} · ${c.sectors.length} líneas de parcial`}
                onPress={() => router.push(`/circuit/${c.id}`)}
              />
            );
          })}
        </Card>
      ) : (
        <Empty
          title="Aún no hay circuitos"
          text="Un circuito se crea sobre un recorrido grabado: abre su detalle y elige «Crear circuito». Usa la app solo en circuitos cerrados y autorizados.">
          <Button kind="primary" label={rides.length ? 'Elegir un recorrido' : 'Grabar recorrido'} onPress={() => router.navigate(rides.length ? '/history' : '/record')} />
        </Empty>
      )}
    </Screen>
  );
}
