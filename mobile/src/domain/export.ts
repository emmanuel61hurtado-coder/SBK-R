import type { Point, Sample } from './types.ts';

const xml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

function segments<T extends { segment: number }>(items: T[]): T[][] {
  const out: T[][] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last[0].segment === item.segment) last.push(item);
    else out.push([item]);
  }
  return out;
}

export function toGpx(title: string, samples: Sample[]): string {
  const body = segments(samples)
    .map((seg) => {
      const pts = seg.map((s) => {
        const ele = s.alt === null ? '' : `<ele>${s.alt.toFixed(1)}</ele>`;
        return `<trkpt lat="${s.lat.toFixed(7)}" lon="${s.lon.toFixed(7)}">${ele}<time>${new Date(s.t).toISOString()}</time></trkpt>`;
      });
      return `<trkseg>\n${pts.join('\n')}\n</trkseg>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Trazada" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>${xml(title)}</name>
${body}
</trk>
</gpx>
`;
}

export function toKml(title: string, samples: Sample[]): string {
  const lines = segments(samples)
    .map(
      (seg) =>
        `<LineString><tessellate>1</tessellate><coordinates>${seg
          .map((s) => `${s.lon.toFixed(7)},${s.lat.toFixed(7)},${s.alt?.toFixed(1) ?? 0}`)
          .join(' ')}</coordinates></LineString>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document><Placemark><name>${xml(title)}</name>
<MultiGeometry>
${lines}
</MultiGeometry>
</Placemark></Document>
</kml>
`;
}

/** Solo columnas numéricas: no hay texto libre que pueda interpretarse como fórmula. */
export function toCsv(points: Point[]): string {
  const num = (v: number | null, digits: number) => (v === null ? '' : v.toFixed(digits));
  const header =
    'segmento,tiempo_s,latitud,longitud,distancia_m,velocidad_mps,altitud_m,aceleracion_estimada_mps2,inclinacion_estimada_deg';
  const rows = points.map((p) =>
    [
      p.segment,
      p.t.toFixed(3),
      p.lat.toFixed(7),
      p.lon.toFixed(7),
      p.distance.toFixed(1),
      num(p.speed, 2),
      num(p.alt, 1),
      num(p.accel, 2),
      num(p.lean, 1),
    ].join(','),
  );
  return [header, ...rows].join('\r\n') + '\r\n';
}
