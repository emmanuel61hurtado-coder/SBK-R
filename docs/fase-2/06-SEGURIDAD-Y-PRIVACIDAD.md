# Fase 2 · 06 — Seguridad y privacidad

## 1. Activos

| Activo | Sensibilidad |
|---|---|
| Trazas de ubicación (revelan domicilio, trabajo y rutinas) | Muy alta |
| Credenciales y tokens | Muy alta |
| Contactos de emergencia (1.2) | Alta |
| VIN y matrícula | Alta |
| Fotografías | Media a alta |
| Mantenimiento y gastos | Media |

## 2. Fronteras de confianza

Teléfono ↔ Internet ↔ API ↔ (base de datos, almacén) y API ↔ proveedores externos. Todo lo que llega del teléfono se considera no fiable.

## 3. Modelo de amenazas (STRIDE)

| ID | Categoría | Amenaza | Mitigación | Prueba |
|---|---|---|---|---|
| T01 | Suplantación | Fuerza bruta o relleno de credenciales | Límite por IP y cuenta, espera progresiva, Argon2id | PS-01 |
| T02 | Suplantación | Robo del token de renovación | Rotación, detección de reutilización, Keystore | PS-02 |
| T03 | Suplantación | JWT falsificado o de otro emisor | RS256 con algoritmo fijo; validar `iss`, `aud`, `exp` | PS-03 |
| T04 | Divulgación | Leer recursos de otro usuario cambiando el identificador (IDOR) | Toda consulta filtra por propietario; respuesta 404 | PS-04 |
| T05 | Divulgación | Enumeración de cuentas | Respuestas y tiempos uniformes en registro y recuperación | PS-05 |
| T06 | Divulgación | Domicilio revelado al compartir | Privado por defecto, zonas de privacidad, recorte aplicado antes de salir del servidor o del teléfono | PS-06 |
| T07 | Divulgación | Ubicación EXIF en fotos | Reconstruir la imagen en el servidor, sin metadatos | PS-07 |
| T08 | Divulgación | Ubicación o tokens en registros e informes de fallos | Filtros de datos sensibles; prohibido registrar coordenadas | PS-08 |
| T09 | Divulgación | Extracción de datos de un teléfono perdido | Almacenamiento privado de la app, copia automática de Android excluida para bases y tokens | PS-09 |
| T10 | Manipulación | Telemetría falsificada o ubicación simulada | Marcar `isMock`, validar rangos; los datos no se presentan como verificados | PS-10 |
| T11 | Manipulación | Fragmentos corruptos o duplicados | SHA-256, idempotencia y verificación al completar | PS-11 |
| T12 | Manipulación | Inyección SQL o en exportaciones CSV | Consultas parametrizadas; neutralizar celdas que empiezan por `= + - @` en campos de texto | PS-12 |
| T13 | Denegación | Cargas enormes o bombas gzip | Límites de tamaño comprimido y descomprimido, cuotas | PS-13 |
| T14 | Denegación | Imágenes maliciosas | Validar tipo real y dimensiones antes de decodificar | PS-14 |
| T15 | Elevación | Acceso a endpoints de gestión | Actuator en puerto interno; solo `health` expuesto | PS-15 |
| T16 | Repudio | Discusión sobre cambios de cuenta o borrados | Registro de auditoría sin contenido sensible | PS-16 |
| T17 | Cadena de suministro | Dependencia vulnerable o comprometida | Ficheros de bloqueo, análisis en CI, revisión de licencias | PS-17 |
| T18 | Divulgación | Secretos en el repositorio público | `.gitignore`, escaneo de secretos en CI y revisión antes de subir | PS-18 |
| T19 | Seguridad física | El piloto se distrae con la pantalla | Modo de conducción, sin interacción compleja en movimiento | PF-07 |
| T20 | Comunidad (1.1) | Acoso, contenido ilícito, exposición de ubicación | Reporte, bloqueo, moderación y límites; modelo de amenazas propio antes de publicar | 1.1 |

## 4. Privacidad

> Esto es un diseño técnico, **no asesoría legal**. Antes de publicar, una persona experta en protección de datos debe revisarlo.

### Marco supuesto: Colombia (provisional)

Ley 1581 de 2012 y su reglamentación. Puntos a cubrir y confirmar con la revisión legal:

- Autorización previa, expresa e informada, con prueba conservada (tabla `consent`).
- Política de tratamiento de datos publicada, con finalidades y responsable identificado.
- Derechos de conocer, actualizar, rectificar, suprimir y revocar; canal de consultas y reclamos con sus plazos.
- Transferencias y transmisiones internacionales si el alojamiento está fuera del país.
- Posible obligación de inscripción en el Registro Nacional de Bases de Datos, según quién sea el responsable.
- Menores de edad: propuesta de exigir 18 años en el MVP.

Si se lanza en la Unión Europea habrá que añadir el análisis del RGPD, incluida una evaluación de impacto por el tratamiento de ubicación.

### Principios de diseño

| Principio | Aplicación |
|---|---|
| Minimización | Sin ubicación en segundo plano; sensores crudos solo en el teléfono |
| Finalidad | La ubicación no se usa para publicidad ni se vende |
| Control | Uso sin cuenta, exportación y borrado desde la app y la web |
| Valores por defecto | Todo privado; diagnósticos solo con consentimiento |
| Terceros | El clima se consulta desde el servidor con coordenadas redondeadas a 0,1° y es opcional |
| Mapas | Mapbox recibe peticiones de mapas desde el teléfono: se declara en la política y se revisa su telemetría y la forma de desactivarla |

## 5. Requisitos de Google Play a preparar

Verificar el texto vigente antes de publicar.

- Divulgación visible antes de pedir la ubicación.
- Declaración del servicio en primer plano de tipo ubicación.
- Formulario de seguridad de los datos coherente con el comportamiento real.
- [Eliminación de cuenta](https://support.google.com/googleplay/android-developer/answer/13327111) desde la app y mediante enlace web.
- Para la comunidad, la [política de contenido generado por usuarios](https://support.google.com/googleplay/android-developer/answer/9876937): condiciones, reporte, bloqueo y moderación.
- [Nivel de API objetivo](https://support.google.com/googleplay/android-developer/answer/11926878): 36 o superior desde el 31-08-2026.

## 6. Aviso de emergencia (1.2): condiciones previas

- No se anunciará como detección fiable de accidentes sin pruebas que lo respalden.
- Envío automático de SMS: Google Play restringe esos permisos; se estudiará envío desde el servidor o confirmación del usuario.
- Depende de batería y cobertura, y eso se mostrará con claridad.
- Los contactos deben aceptar figurar como tales.

## 7. Respuesta a incidentes (Fase 8)

Procedimiento para revocar claves y tokens, avisar a usuarios y autoridades cuando corresponda y restaurar copias.
