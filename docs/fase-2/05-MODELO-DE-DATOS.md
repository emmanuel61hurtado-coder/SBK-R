# Fase 2 · 05 — Modelo de datos

## 1. Convenciones (servidor, PostgreSQL)

- Clave primaria `id uuid` (UUIDv7).
- `created_at`, `updated_at` en `timestamptz`; `version bigint` para concurrencia.
- `deleted_at` en las entidades sincronizadas.
- Unidades SI: metros, segundos, m/s, kPa.
- Cada tabla pertenece a un módulo. Las referencias entre módulos son por identificador; las claves foráneas se mantienen para la integridad, sin relaciones JPA entre módulos.
- Migraciones con Flyway.

## 2. Diagrama

```mermaid
erDiagram
  APP_USER ||--o{ REFRESH_TOKEN : tiene
  APP_USER ||--o{ ACTION_TOKEN : tiene
  APP_USER ||--o{ CONSENT : otorga
  APP_USER ||--o{ PRIVACY_ZONE : define
  APP_USER ||--o{ MOTORCYCLE : posee
  APP_USER ||--o{ CIRCUIT : crea
  APP_USER ||--o{ RIDE : graba
  MOTORCYCLE ||--o{ MOTORCYCLE_PHOTO : muestra
  MOTORCYCLE ||--o{ TIRE_SET : monta
  TIRE_SET ||--o{ PRESSURE_LOG : registra
  MOTORCYCLE ||--o{ MAINTENANCE : recibe
  MAINTENANCE ||--o{ PART : usa
  MOTORCYCLE ||--o{ PART : acumula
  MOTORCYCLE ||--o{ REMINDER : programa
  MOTORCYCLE |o--o{ RIDE : usada_en
  CIRCUIT |o--o{ RIDE : corresponde
  RIDE ||--o{ LAP : contiene
  RIDE ||--o{ TELEMETRY_CHUNK : almacena
```

## 3. Tablas

### identity
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `app_user` | email, password_hash, email_verified_at, display_name, locale, units, status | `unique(lower(email))` |
| `refresh_token` | user_id, family_id, token_hash, expires_at, rotated_at, revoked_at, device_name | `unique(token_hash)`; índice `(user_id)` |
| `action_token` | user_id, purpose (`VERIFY_EMAIL`, `RESET_PASSWORD`), token_hash, expires_at, used_at | `unique(token_hash)` |

### privacy
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `consent` | user_id, type, policy_version, granted_at, revoked_at | Solo se añade historial |
| `privacy_zone` | user_id, name, latitude, longitude, radius_m | `radius_m between 100 and 2000` |
| `data_export` | user_id, status, storage_key, expires_at | El enlace de descarga es temporal |
| `deletion_request` | user_id, requested_at, completed_at | Sin datos personales tras completar |

### media
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `media_object` | owner_id, storage_key, content_type, size_bytes, width, height, sha256 | `unique(storage_key)` |

### garage
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `motorcycle` | user_id, brand, model, year, nickname, displacement_cc, power_kw, weight_kg, vin, plate, initial_odometer_m, position, is_default, archived_at | `year between 1885 and 2100`; una sola predeterminada por usuario (índice parcial) |
| `motorcycle_photo` | motorcycle_id, media_id, position | Máximo 8 (regla de aplicación) |
| `tire_set` | motorcycle_id, brand, model, front_size, rear_size, mounted_on, mounted_odometer_m, removed_on | `removed_on >= mounted_on` |
| `pressure_log` | tire_set_id, measured_at, front_kpa, rear_kpa, condition (`COLD`, `HOT`), notes | Presiones entre 50 y 500 kPa |
| `maintenance` | motorcycle_id, performed_on, odometer_m, type, cost_amount, cost_currency, workshop, notes | Importe y moneda van juntos |
| `part` | motorcycle_id, maintenance_id?, name, reference, brand, quantity, cost_amount, cost_currency, installed_on | `quantity > 0` |
| `reminder` | motorcycle_id, title, due_date?, due_odometer_m?, repeat_months?, repeat_m?, status | Al menos fecha u odómetro |

El odómetro actual se calcula: inicial + distancia de recorridos no borrados, o el último valor corregido manualmente en un mantenimiento, si es posterior.

### circuits
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `circuit` | user_id, name, finish_line (jsonb), sectors (jsonb), reference_polyline, bbox, length_m | Línea con dos puntos distintos |

### rides
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `ride` | user_id, motorcycle_id?, circuit_id?, mode, title, notes, favorite, started_at, ended_at, timezone, duration_s, moving_s, distance_m, avg_speed_mps, max_speed_mps, max_lean_left_deg?, max_lean_right_deg?, max_accel_mps2?, max_brake_mps2?, max_lateral_mps2?, ascent_m?, quality, quality_reasons, algorithm_version, mounted_calibrated, polyline, bbox, weather (jsonb)?, sync_status, visibility | `ended_at >= started_at`; valores no negativos; índice `(user_id, started_at desc)` y `(user_id, updated_at)` |
| `lap` | ride_id, number, started_offset_ms, duration_ms, uncertainty_ms, sector_ms (jsonb), max_speed_mps, valid, invalid_reason | `unique(ride_id, number)` |
| `telemetry_chunk` | ride_id, seq, sha256, size_bytes, storage_key, format | `unique(ride_id, seq)` |

Los campos con `?` son nulos cuando no hay dato. **Nunca se sustituyen por cero.**

## 4. Base local de la app

Replica `motorcycle`, `tire_set`, `pressure_log`, `maintenance`, `part`, `reminder`, `circuit`, `ride` y `lap`, y añade:

| Tabla | Uso |
|---|---|
| `outbox` | Operaciones pendientes: entidad, identificador, acción, intentos, próximo intento, último error |
| `sync_cursor` | Última fecha sincronizada por tipo |
| `setting` | Preferencias |
| `privacy_zone` | Copia para exportar sin red |

La base del módulo de grabación contiene `recording`, `location_sample`, `motion_block` y `calibration`.

## 5. Retención y borrado

| Dato | Conservación |
|---|---|
| Recorrido eliminado | Marca inmediata; purga de base y ficheros a los 30 días |
| Cuenta eliminada | Revocación inmediata; purga en 30 días como máximo; las copias de seguridad caducan según su ciclo, que se fija en la Fase 8 |
| Tokens caducados | Limpieza diaria |
| Sensores crudos en el teléfono | Hasta que el piloto elimine el recorrido o libere espacio |
