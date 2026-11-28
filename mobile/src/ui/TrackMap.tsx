// Mapa del trazado en proyección Web Mercator, con fondo opcional de OpenStreetMap.
// Los servidores públicos de OSM sirven para desarrollo; producción necesita un proveedor propio.
import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line as SvgLine, Path } from 'react-native-svg';

import type { Coordinate, Line } from '../domain/types';
import { Button, Row } from './components';
import { color, radius, size, space } from './theme';

const TILE = 256;
const TILE_URL = process.env.EXPO_PUBLIC_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// La política de OpenStreetMap exige identificar la aplicación; el navegador ya lo hace por su cuenta.
const TILE_HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'Trazada/1.0' };

const project = (p: Coordinate, zoom: number) => {
  const scale = TILE * 2 ** zoom;
  const sin = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180);
  return { x: ((p.lon + 180) / 360) * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
};

export type MapPoint = Coordinate & { segment: number };

/** Escala de un solo tono: más claro significa más valor. */
export const RAMP = ['#256ABF', '#3987E5', '#6DA7EC', '#B7D3F6'];

export function TrackMap({
  points,
  tiles,
  cursor,
  values,
  lines = [],
  onPick,
  height = 280,
}: {
  points: MapPoint[];
  tiles: boolean;
  cursor?: number | null;
  /** Valor por punto para colorear el trazado. */
  values?: (number | null)[];
  lines?: Line[];
  /** Índice del punto más cercano al toque. */
  onPick?: (index: number) => void;
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const [extra, setExtra] = useState(0);

  let content = null;
  let pick: ((x: number, y: number) => void) | null = null;
  if (width > 0 && points.length) {
    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);
    const sw = { lat: Math.min(...lats), lon: Math.min(...lons) };
    const ne = { lat: Math.max(...lats), lon: Math.max(...lons) };
    let fit = 18;
    while (fit > 1 && (project(ne, fit).x - project(sw, fit).x > width - 48 || project(sw, fit).y - project(ne, fit).y > height - 48)) fit--;
    const zoom = Math.max(1, Math.min(19, fit + extra));
    // Al acercar, el centro sigue al cursor.
    const focus = extra > 0 && cursor != null && points[cursor] ? points[cursor] : { lat: (sw.lat + ne.lat) / 2, lon: (sw.lon + ne.lon) / 2 };
    const c = project(focus, zoom);
    const origin = { x: c.x - width / 2, y: c.y - height / 2 };
    const xy = (p: Coordinate) => {
      const q = project(p, zoom);
      return { x: q.x - origin.x, y: q.y - origin.y };
    };

    const known = (values ?? []).filter((v): v is number => v !== null);
    const min = Math.min(...known);
    const span = Math.max(...known) - min || 1;
    const bin = (v: number | null | undefined) => (v == null ? -1 : Math.min(3, Math.floor(((v - min) / span) * 4)));
    const paths: Record<string, string> = {};
    const step = Math.max(1, Math.floor(points.length / 1500));
    for (let i = step; i < points.length; i += step) {
      const a = points[i - step];
      const b = points[i];
      if (a.segment !== b.segment) continue;
      const stroke = !values ? color.accent : bin(values[i]) < 0 ? color.borderStrong : RAMP[bin(values[i])];
      const p = xy(a);
      const q = xy(b);
      paths[stroke] = `${paths[stroke] ?? ''}M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }

    const images = [];
    if (tiles) {
      const count = 2 ** zoom;
      for (let tx = Math.floor(origin.x / TILE); tx * TILE < origin.x + width; tx++) {
        for (let ty = Math.floor(origin.y / TILE); ty * TILE < origin.y + height; ty++) {
          if (ty < 0 || ty >= count) continue;
          const uri = TILE_URL.replace('{z}', String(zoom)).replace('{x}', String(((tx % count) + count) % count)).replace('{y}', String(ty));
          images.push(<Image key={uri} source={{ uri, headers: TILE_HEADERS }} style={{ position: 'absolute', left: tx * TILE - origin.x, top: ty * TILE - origin.y, width: TILE, height: TILE, opacity: 0.55 }} />);
        }
      }
    }

    const first = xy(points[0]);
    const last = xy(points[points.length - 1]);
    const at = cursor != null && points[cursor] ? xy(points[cursor]) : null;
    pick = (x, y) => {
      let best = 0;
      let distance = Infinity;
      points.forEach((p, i) => {
        const q = xy(p);
        const d = (q.x - x) ** 2 + (q.y - y) ** 2;
        if (d < distance) [best, distance] = [i, d];
      });
      onPick?.(best);
    };
    content = (
      <>
        {images}
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          {Object.entries(paths).map(([stroke, d]) => (
            <Path key={stroke} d={d} stroke={stroke} strokeWidth={4} strokeLinecap="round" fill="none" />
          ))}
          {lines.map((l, i) => {
            const a = xy(l.a);
            const b = xy(l.b);
            return <SvgLine key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i === 0 ? color.danger : color.warning} strokeWidth={5} />;
          })}
          <Circle cx={first.x} cy={first.y} r={6} fill={color.success} stroke={color.bg} strokeWidth={2} />
          <Circle cx={last.x} cy={last.y} r={6} fill={color.danger} stroke={color.bg} strokeWidth={2} />
          {at ? <Circle cx={at.x} cy={at.y} r={8} fill={color.text} stroke={color.bg} strokeWidth={3} /> : null}
        </Svg>
      </>
    );
  }

  return (
    <View style={styles.box}>
      <Pressable
        accessibilityLabel="Mapa del recorrido. El punto verde es el inicio y el rojo el final."
        disabled={!onPick}
        onPress={(e) => pick?.(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.map, { height }]}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {content}
          {!points.length ? <Text style={styles.credit}>Sin posiciones que mostrar.</Text> : null}
        </View>
      </Pressable>
      <Row>
        <Button label="Acercar" onPress={() => setExtra((z) => Math.min(5, z + 1))} />
        <Button label="Alejar" onPress={() => setExtra((z) => Math.max(-4, z - 1))} />
        {tiles ? <Text style={styles.credit}>Mapa © colaboradores de OpenStreetMap</Text> : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.xs },
  map: { backgroundColor: color.surfaceHigh, borderRadius: radius.m, overflow: 'hidden' },
  credit: { color: color.textMuted, fontSize: size.xs, padding: space.xxs },
});
