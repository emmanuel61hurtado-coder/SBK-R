# Fase 2 · 03 — Arquitectura

## 1. Contexto

```mermaid
flowchart LR
  P[Piloto] --> APP[App Android\nReact Native + TypeScript]
  APP -->|HTTPS REST + JWT| API[API Spring Boot]
  APP -->|SDK| MAP[Mapbox]
  API --> DB[(PostgreSQL)]
  API --> OBJ[(Almacén de objetos)]
  API --> MAIL[Proveedor de correo]
  API -.opcional.-> WX[Proveedor de clima]
```

## 2. Versiones base

Consultadas en npm y Maven Central el 27-11-2026. **Todavía no se han compilado juntas**; se confirman al crear cada proyecto.

| Componente | Versión base |
|---|---|
| Expo SDK | 58.1 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | 6.0 (la que fija la plantilla de Expo; no 7.x) |
| Java | 21 LTS |
| Spring Boot | 4.2.0 (recién publicada; si da problemas, 4.1.3) |
| Spring Modulith | 2.2.0 |
| PostgreSQL | 16 o superior |
| Android | `minSdk` 26, `targetSdk` 36 o superior |

## 3. Aplicación móvil

### 3.1 Estructura

```
mobile/
  app/                    # Rutas (Expo Router): solo composición de pantallas
  src/
    features/             # auth, recording, history, telemetry, garage, circuits, settings, privacy
      <feature>/ ui/ · hooks/ · data/
    domain/               # TypeScript puro, sin React ni nativo
      telemetry/          # filtros, resumen, inclinación, aceleraciones
      laps/               # cruce de línea, sectores, comparación
      export/             # GPX, KML, CSV
      privacy/            # zonas y recortes
    data/                 # SQLite de la app, repositorios, cola de sincronización, cliente API
    ui/                   # sistema de diseño
  modules/ride-recorder/  # módulo nativo Kotlin (Expo Modules API)
```

Dependencias permitidas: `app → features → (domain, data, ui)`. `domain` no depende de nada. Una *feature* no importa otra *feature*. Se comprueba en CI con reglas de lint.

### 3.2 Módulo nativo `ride-recorder`

| Parte | Responsabilidad |
|---|---|
| `RecordingService` | Servicio en primer plano de tipo `location`, notificación con acciones |
| `LocationSource` | `FusedLocationProviderClient`, prioridad alta, intervalo de 200 ms solicitado (el equipo decide la frecuencia real) |
| `MotionSource` | Acelerómetro, giroscopio y vector de rotación a 50 Hz |
| `SampleStore` | Base SQLite **propia del módulo**; transacción cada segundo |
| `StateStore` | Estado de la sesión persistido en cada transición |

API hacia TypeScript:

```ts
getCapabilities(): Promise<DeviceCapabilities>
start(options: { rideId: string; mode: 'ROAD' | 'TRACK' }): Promise<void>
pause(): Promise<void>
resume(): Promise<void>
stop(): Promise<RecordingInfo>
getState(): Promise<RecordingState>
calibrate(durationMs: number): Promise<Calibration>
readLocations(rideId: string, afterSeq: number, limit: number): Promise<LocationSample[]>
readMotion(rideId: string, afterSeq: number, limit: number): Promise<MotionBlock[]>
deleteSamples(rideId: string): Promise<void>
// eventos: onLocation (máx. 1/s hacia la UI), onStateChange, onWarning
```

La app **nunca abre directamente** la base del módulo (ADR-004).

### 3.3 Muestras

```
LocationSample { seq, tElapsedNs, tUtcMs, lat, lon, altM?, hAccM, vAccM?,
                 speedMps?, speedAccMps?, bearingDeg?, bearingAccDeg?, isMock, segment }
MotionBlock    { seq, tStartElapsedNs, rateHz, accel[x,y,z][], gyro[x,y,z][], rotation[][]? }
```

`segment` aumenta tras cada pausa o interrupción. Los cálculos usan el reloj monótono (`tElapsedNs`), nunca la hora del sistema.

## 4. Backend

### 4.1 Módulos (Spring Modulith)

| Módulo | Responsabilidad | Depende de | Versión |
|---|---|---|---|
| `shared` | Errores, identificadores, paginación | — | MVP |
| `identity` | Usuarios, credenciales, tokens | shared | MVP |
| `privacy` | Consentimientos, zonas, exportación y borrado | identity | MVP |
| `media` | Subida y saneado de imágenes | shared | MVP |
| `garage` | Motos, neumáticos, mantenimiento, repuestos, recordatorios | identity, media | MVP |
| `circuits` | Circuitos del usuario | identity | MVP |
| `rides` | Recorridos, resúmenes, vueltas, fragmentos de telemetría | identity, garage, circuits | MVP |
| `community` | Perfiles, publicaciones, grupos, moderación | identity, rides, media, privacy | 1.1 |
| `safety` | Contactos y avisos de emergencia | identity | 1.2 |

El borrado de cuenta se publica como evento (`AccountDeletionRequested`, definido en `identity`) y cada módulo elimina lo suyo. Para la exportación de datos, cada módulo implementa la interfaz `PersonalDataExporter`, definida en `shared`; así `privacy` no depende de los demás.

### 4.2 Estructura de cada módulo

```
com.sbkr.<modulo>/
  <Modulo>Api.java        # único punto visible para otros módulos
  internal/web/           # controladores y DTO
  internal/app/           # casos de uso y transacciones
  internal/domain/        # entidades y reglas
  internal/persistence/   # repositorios
```

`ApplicationModules.verify()` y ArchUnit se ejecutan en las pruebas.

## 5. Definiciones de medición

Los umbrales son **valores iniciales** que se ajustarán con las pruebas de campo de la Fase 6. Cada resumen guarda `algorithmVersion`.

| Métrica | Definición |
|---|---|
| Muestra válida | `hAcc ≤ 25 m`, tiempo creciente, no simulada y aceleración implícita ≤ 15 m/s² |
| Velocidad | Velocidad Doppler del GNSS; si falta o `speedAcc > 2 m/s`, derivada de la posición y marcada como de menor calidad |
| Velocidad máxima | Mayor valor sostenido en 2 muestras válidas consecutivas |
| En movimiento | Velocidad > 0,8 m/s |
| Distancia | Suma haversine entre muestras válidas en movimiento del mismo segmento; huecos > 10 s no se suman |
| Duración | Total menos pausas manuales |
| Tiempo en movimiento | Suma de intervalos en movimiento |
| Velocidad media | Distancia / tiempo en movimiento; también se muestra la media total |
| Desnivel | Altitud suavizada, con umbral de 3 m; barómetro si existe (fase posterior) |
| Aceleración longitudinal (estimada) | Derivada suavizada de la velocidad GNSS |
| Aceleración lateral (estimada) | `v · ω / cos φ`, equivalente a `g · tan φ` |
| Inclinación (estimada) | `φ = asin(v · ω / g)` |

### Inclinación estimada

En una curva estable se cumple `tan φ = v·ψ̇ / g`. El giroscopio solidario a la moto mide, sobre su eje vertical, `ω = ψ̇·cos φ`, de donde `sin φ = v·ω / g`.

- `ω`: giro sobre el eje vertical de la moto, obtenido con la matriz de calibración del soporte.
- Convención: negativo a la izquierda, positivo a la derecha.
- Válido solo con calibración, `v ≥ 20 km/h` y `|v·ω/g| ≤ sin 65°`. Fuera de eso no hay dato.
- **Limitaciones:** supone curva estable y no considera el ancho del neumático, el peralte ni la postura del piloto. El acelerómetro por sí solo no sirve para esto, porque en curva estable la aceleración resultante queda alineada con la moto.
- Antes de publicarla se comparará con una referencia externa. Si el error no es aceptable, la función se mostrará como experimental o se retirará del resumen.

### Vueltas

1. La línea de meta es un segmento entre dos coordenadas, con sentido.
2. Hay cruce cuando el segmento entre dos muestras válidas corta la línea en el sentido correcto.
3. El instante se interpola entre ambas muestras.
4. Se ignoran cruces a menos de 20 s del anterior (configurable).
5. Incertidumbre mostrada según el intervalo y la precisión; nunca se muestran centésimas con GNSS de 1 Hz.

### Calidad de la sesión

| Nivel | Condición inicial |
|---|---|
| Buena | ≥ 95 % de muestras válidas, sin huecos > 10 s y precisión mediana ≤ 8 m |
| Aceptable | ≥ 80 % de muestras válidas |
| Baja | Resto |
| No válida | Contiene ubicaciones simuladas |

## 6. Sincronización

```mermaid
sequenceDiagram
  participant A as App
  participant S as API
  A->>S: PUT /rides/{id} (cabecera, resumen, vueltas)
  S-->>A: 201 / 200 UPLOADING
  loop por fragmento
    A->>S: PUT /rides/{id}/chunks/{seq} + SHA-256
    S-->>A: 204
  end
  A->>S: POST /rides/{id}/complete {chunkCount}
  S-->>A: 200 READY o 409 con los fragmentos que faltan
```

- Identificadores UUIDv7 generados en el teléfono; todas las operaciones `PUT` son idempotentes.
- Fragmentos de 5 minutos, JSON comprimido con gzip (formato `sbkr-telemetry/1`).
- Se suben posiciones y canales derivados a un máximo de 10 Hz. **Los sensores crudos se quedan en el teléfono.**
- Ediciones: control de concurrencia con `version` e `If-Match`; en conflicto (412) se recarga y se pregunta al piloto.
- Borrados: marca `deletedAt` en el servidor para propagarlos a otros dispositivos; purga a los 30 días.
- Recuperación en un teléfono nuevo: lista incremental con `updatedAfter` y descarga de telemetría bajo demanda.

## 7. Autenticación

- Acceso: JWT RS256, 15 minutos, con `sub`, `iss`, `aud`, `exp`, `jti`.
- Renovación: token opaco de 256 bits, 30 días, rotado en cada uso y guardado como hash. Reutilizar uno ya rotado revoca toda la familia.
- Contraseñas: Argon2id.
- En el teléfono: `expo-secure-store` (respaldado por Android Keystore).

## 8. Despliegue

| Entorno | Composición |
|---|---|
| Local | API con PostgreSQL local; ficheros en disco; correo en consola |
| CI | GitHub Actions con PostgreSQL como servicio |
| Pruebas | Contenedor de la API, PostgreSQL gestionado, almacén compatible S3 |
| Producción | Igual, con copias de seguridad, recuperación a un punto en el tiempo, TLS y monitorización |

El proveedor de nube se elige en la Fase 8; antes se revisan costes y ubicación de los datos.
