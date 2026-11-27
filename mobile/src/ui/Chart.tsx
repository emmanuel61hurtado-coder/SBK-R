import { useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';

import { color, chart, size, space } from './theme';

export type Series = { name: string; color: string; x: number[]; y: (number | null)[] };

const HEIGHT = 160;
const LEFT = 44;
const MAX_POINTS = 600;

/** Índice del valor de `x` (ordenado) más cercano a `target`. */
export function nearestIndex(x: number[], target: number): number {
  let low = 0;
  let high = x.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (x[mid] < target) low = mid + 1;
    else high = mid;
  }
  return low > 0 && target - x[low - 1] < x[low] - target ? low - 1 : low;
}

export function Chart({
  title,
  series,
  format,
  formatX,
  cursor,
  onCursor,
  window,
}: {
  title: string;
  series: Series[];
  format: (v: number) => string;
  formatX: (v: number) => string;
  /** Posición del cursor en unidades de x. */
  cursor: number | null;
  onCursor: (x: number) => void;
  window?: [number, number];
}) {
  const [width, setWidth] = useState(0);
  const all = series.flatMap((s) => s.x);
  const [from, to] = window ?? [Math.min(...all), Math.max(...all)];
  const inside = series.map((s) => s.y.filter((v, i): v is number => v !== null && s.x[i] >= from && s.x[i] <= to));
  const values = inside.flat();

  if (!values.length || !(to > from)) {
    return (
      <View style={styles.box}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.muted}>Sin datos suficientes en este tramo.</Text>
      </View>
    );
  }

  const low = Math.min(0, ...values);
  const high = Math.max(...values, low + 1);
  const px = (x: number) => LEFT + ((x - from) / (to - from)) * Math.max(1, width - LEFT - 4);
  const py = (y: number) => 8 + (1 - (y - low) / (high - low)) * (HEIGHT - 28);

  const path = (s: Series) => {
    const step = Math.max(1, Math.floor(s.x.length / MAX_POINTS));
    let d = '';
    let drawing = false;
    for (let i = 0; i < s.x.length; i += step) {
      const y = s.y[i];
      // Un dato ausente deja un hueco: nunca se dibuja como cero.
      if (y === null || s.x[i] < from || s.x[i] > to) {
        drawing = false;
        continue;
      }
      d += `${drawing ? 'L' : 'M'}${px(s.x[i]).toFixed(1)} ${py(y).toFixed(1)}`;
      drawing = true;
    }
    return d;
  };

  const move = (x: number) => {
    if (width > LEFT) onCursor(from + (Math.min(1, Math.max(0, (x - LEFT) / (width - LEFT - 4)))) * (to - from));
  };
  const touch = (e: GestureResponderEvent) => move(e.nativeEvent.locationX);

  const readout =
    cursor === null
      ? `Máx. ${format(Math.max(...values))} · Mín. ${format(Math.min(...values))}`
      : [
          formatX(cursor),
          ...series.map((s) => {
            const v = s.x.length ? s.y[nearestIndex(s.x, cursor)] : null;
            return `${series.length > 1 ? `${s.name}: ` : ''}${v === null ? 'sin dato' : format(v)}`;
          }),
        ].join(' · ');

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {series.length > 1 ? (
        <View style={styles.legend}>
          {series.map((s) => (
            <View key={s.name} style={styles.key}>
              <View style={[styles.swatch, { backgroundColor: s.color }]} />
              <Text style={styles.muted}>{s.name}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={styles.muted}>{readout}</Text>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={touch}
        onResponderMove={touch}
        onPointerMove={(e) => {
          const native = e.nativeEvent as unknown as { offsetX?: number };
          if (typeof native.offsetX === 'number') move(native.offsetX);
        }}
        accessible
        accessibilityLabel={`${title}. ${readout}`}
        style={{ height: HEIGHT }}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT} pointerEvents="none">
            {[high, (high + low) / 2, low].map((v) => (
              <Line key={v} x1={LEFT} x2={width - 4} y1={py(v)} y2={py(v)} stroke={chart.grid} strokeWidth={1} />
            ))}
            {[high, low].map((v) => (
              <SvgText key={v} x={LEFT - 6} y={py(v) + 4} fontSize={11} fill={color.textMuted} textAnchor="end">
                {Number(v.toFixed(1)).toString()}
              </SvgText>
            ))}
            <SvgText x={LEFT} y={HEIGHT - 4} fontSize={11} fill={color.textMuted}>
              {formatX(from)}
            </SvgText>
            <SvgText x={width - 4} y={HEIGHT - 4} fontSize={11} fill={color.textMuted} textAnchor="end">
              {formatX(to)}
            </SvgText>
            {series.map((s) => (
              <Path key={s.name} d={path(s)} stroke={s.color} strokeWidth={2} fill="none" strokeLinejoin="round" />
            ))}
            {cursor !== null && cursor >= from && cursor <= to ? (
              <Line x1={px(cursor)} x2={px(cursor)} y1={4} y2={HEIGHT - 18} stroke={color.text} strokeWidth={1} />
            ) : null}
          </Svg>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.xxs },
  title: { color: color.text, fontSize: size.m, fontWeight: '700' },
  muted: { color: color.textMuted, fontSize: size.s },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  key: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  swatch: { width: 14, height: 4, borderRadius: 2 },
});
