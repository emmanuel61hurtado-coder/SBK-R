# Fase 2 · 04 — Registro de decisiones de arquitectura (ADR)

Estado de todas: **aceptadas el 27-11-2026** con la aprobación de la Fase 2.

## ADR-001 · Monorepo
**Decisión:** un repositorio con `backend/`, `mobile/` y `docs/`.
**Motivo:** cambios de contrato y de código en el mismo commit; equipo pequeño.
**Coste:** la CI debe ejecutar solo lo afectado por cada cambio.

## ADR-002 · Expo con builds de desarrollo
**Decisión:** Expo SDK con `prebuild`, Expo Router y Expo Modules API.
**Motivo:** React Native con TypeScript y acceso nativo completo con menos configuración.
**Alternativa:** React Native CLI puro. **Consecuencia:** Expo Go no sirve; se necesita Android Studio o compilación en la nube.

## ADR-003 · Módulo de grabación propio en Kotlin
**Decisión:** servicio en primer plano propio.
**Motivo:** control de fiabilidad, frecuencia y sensores; sin licencias comerciales.
**Alternativas:** `expo-location` (menos control sobre sensores y persistencia) o una biblioteca de pago.
**Riesgo:** gestión de batería de cada fabricante; requiere pruebas en varios equipos.

## ADR-004 · Dos bases SQLite separadas
**Decisión:** las muestras crudas van en una base propia del módulo nativo; los datos de la app (garaje, resúmenes, cola) en `expo-sqlite`. La app lee las muestras solo mediante la API del módulo.
**Motivo:** abrir un mismo fichero con dos copias distintas de SQLite en un proceso puede corromperlo. Además, la grabación no depende de que la interfaz esté viva.
**Coste:** no hay transacciones entre ambas; el estado se reconcilia al arrancar.

## ADR-005 · Sin permiso de ubicación en segundo plano
**Decisión:** no pedir `ACCESS_BACKGROUND_LOCATION`. La grabación empieza con la app visible mediante un servicio en primer plano.
**Motivo:** menos datos, menos fricción y menor riesgo de revisión. La política de Google Play sobre ubicación se revisará antes de publicar, porque puede aplicar requisitos a servicios en primer plano.
**Consecuencia:** no hay inicio automático de recorridos en el MVP.

## ADR-006 · Cálculo de telemetría en el teléfono
**Decisión:** una única implementación en TypeScript puro (`domain/telemetry`). El servidor guarda el resultado y valida rangos.
**Motivo:** funciona sin red y evita dos implementaciones que diverjan.
**Consecuencia:** los datos del servidor los aporta el cliente. Si en el futuro hay clasificaciones o verificación, habrá que recalcular en el servidor.

## ADR-007 · PostgreSQL sin PostGIS en el MVP
**Decisión:** geometrías como polilínea codificada y rectángulo envolvente; PostGIS se añade con el descubrimiento de rutas (1.1).
**Motivo:** el MVP no hace consultas espaciales en el servidor y se simplifica el entorno local. **Cambia la propuesta de la Fase 1.**

## ADR-008 · Telemetría fuera de las tablas relacionales
**Decisión:** fragmentos comprimidos en un almacén de objetos (disco en local) tras una interfaz `TelemetryStorage`.
**Motivo:** evita millones de filas por usuario.
**Consecuencia:** el borrado debe cubrir base y almacén; hay una tarea que limpia huérfanos.

## ADR-009 · Monolito modular
**Decisión:** Spring Boot con Spring Modulith.
**Motivo:** despliegue sencillo con límites verificables.

## ADR-010 · Autenticación propia con JWT
**Decisión:** JWT de acceso corto y token de renovación opaco y rotatorio; Spring Security como servidor de recursos.
**Motivo:** JWT es un requisito del proyecto.
**Alternativa:** proveedor de identidad externo; se reconsiderará si se añade acceso social.

## ADR-011 · Mapbox tras una interfaz
**Decisión:** `@rnmapbox/maps` encapsulado en `ui/map`.
**Motivo:** estilos propios y mapas sin conexión; permite cambiar de proveedor.
**Pendiente:** revisar precios y condiciones vigentes en mapbox.com antes de la Fase 5. Los usuarios activos y las descargas sin conexión se facturan por separado; las cifras no se verificaron.
**Secretos:** token público restringido en la app; tokens secretos solo en variables de entorno.

## ADR-012 · API REST con contrato primero
**Decisión:** [`openapi.yaml`](api/openapi.yaml) es la fuente de verdad; el cliente TypeScript se genera y el backend se prueba contra él.
**Convenciones:** `/api/v1`, errores `application/problem+json`, paginación por cursor, fechas ISO 8601 en UTC, unidades SI.

## ADR-013 · Trabajo directo en `main`
**Decisión:** a petición del propietario, cada cambio es un commit descriptivo en `main` subido de inmediato.
**Consecuencia:** no hay revisión previa por *pull request*; la CI debe ejecutarse en cada push y un fallo se corrige antes de continuar.

## ADR-014 · Java 21
**Decisión:** compilar para Java 21.
**Motivo:** es LTS y es la versión instalada en el equipo de desarrollo. Migrar a una LTS posterior se valora en la Fase 8.

## ADR-015 · Una sola base de código para web, Android e iOS
**Fecha:** 27-11-2026. **Origen:** el propietario pide una primera versión para teléfonos, computadores y cualquier dispositivo.
**Decisión:** la app Expo se publica también como web adaptable. Sustituye al supuesto S2 (“Android primero”) y adelanta iOS y web.
**Grabación en la 1.0:** `expo-location` en todas las plataformas. El módulo Kotlin propio (ADR-003) y las dos bases (ADR-004) se aplazan.
**Almacenamiento:** IndexedDB en web y SQLite (`expo-sqlite`) en Android e iOS, tras una misma interfaz.
**Límites que se deben mostrar al usuario:**
- En web la grabación solo funciona con la app visible y la pantalla encendida.
- En Android e iOS, grabar en segundo plano requiere una compilación propia; no se puede dar por válido sin probarlo en un teléfono.
- En un computador sin GPS la ubicación es aproximada; sirve sobre todo para consultar y gestionar.
**Fase 3:** el prototipo separado se sustituye por la propia app, usando la marca y los tokens ya definidos.

## ADR-016 · Sincronización genérica de registros en la 1.0
**Fecha:** 27-11-2026.
**Decisión:** el servidor sincroniza registros (`ride`, `motorcycle`, `maintenance`, `tire`, `reminder`, `circuit`, `zone`) como documentos con versión, y las posiciones por bloques. Sustituye en la 1.0 a los recursos por entidad del contrato v0 (ADR-012); la autenticación sigue el contrato.
**Motivo:** el modelo de la app ya está definido y cambia deprisa; un protocolo único es más pequeño y más fácil de probar.
**Conflictos:** si un registro cambió en dos dispositivos, gana el que sincroniza después y se informa al piloto; un borrado gana a una edición hecha en otro dispositivo.
**Coste:** el servidor valida forma y tamaño, no las reglas de cada entidad. Antes de la comunidad (1.1) los recorridos necesitarán tablas propias.
**Otros cambios:** acceso a datos con `JdbcClient` en lugar de JPA; las imágenes y PostGIS siguen pendientes; el borrado de cuenta es inmediato.
