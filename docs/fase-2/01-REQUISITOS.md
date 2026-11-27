# Fase 2 · 01 — Requisitos y alcance

**Fecha:** 27-11-2026 · **Estado:** aprobado

## 1. Supuestos de trabajo

| ID | Supuesto | Estado |
|---|---|---|
| S1 | Mercado inicial: **Colombia**. Normativa base: Ley 1581 de 2012 | Confirmado el 27-11-2026 (la revisión legal sigue pendiente) |
| S2 | Android primero; iOS después | Aceptado |
| S3 | Idioma inicial: español; textos preparados para traducción | Provisional |
| S4 | Unidades métricas por defecto, imperiales como opción | Provisional |
| S5 | Un solo desarrollador o equipo pequeño | Provisional |
| S6 | Sin anuncios en la primera versión | Propuesto |
| S7 | La marca se define en la Fase 3; “SBK-R” es nombre interno | Aceptado |

## 2. Alcance

- **MVP (versión 1.0):** cuenta, grabación, resultados y telemetría estimada, historial y comparación, garaje con mantenimiento, circuitos propios, exportación, privacidad y modo de conducción.
- **1.1:** comunidad (perfiles, compartir, descubrir, favoritas, publicaciones, comentarios, grupos).
- **1.2:** aviso de emergencia y GNSS externo por Bluetooth.
- **2.0:** iOS.

No se elimina ninguna función solicitada: las que no están en el MVP tienen versión asignada.

Prioridad: **M** obligatorio en el MVP · **S** deseable en el MVP · **P** posterior (versión indicada).

## 3. Requisitos funcionales

### 3.1 Cuenta (AUT)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| AUT-01 | M | Registro con correo y contraseña | Contraseña de 10 caracteres o más; el correo repetido no revela que la cuenta existe |
| AUT-02 | M | Verificación de correo | Sin verificar se puede grabar, pero no sincronizar |
| AUT-03 | M | Inicio y cierre de sesión | El cierre revoca el token de renovación en el servidor |
| AUT-04 | M | Sesión persistente | Renovación automática; sin red la app sigue usable |
| AUT-05 | M | Recuperar contraseña | Enlace de un solo uso que caduca en 30 minutos |
| AUT-06 | M | Uso sin cuenta | Se puede grabar y ver resultados en local; al crear cuenta, los datos se asocian a ella |
| AUT-07 | M | Eliminar la cuenta desde la app y desde una página web | Borra datos y ficheros; exigido por Google Play |
| AUT-08 | M | Exportar mis datos | Archivo descargable con perfil, garaje y recorridos |

### 3.2 Grabación de rutas (TRK)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| TRK-01 | M | Iniciar y finalizar un recorrido, en modo Carretera o Circuito | Finalizar exige pulsación prolongada o confirmación |
| TRK-02 | M | Cuenta atrás configurable (0, 5, 10, 30 s) | Se puede cancelar |
| TRK-03 | M | Pausar y reanudar | El tiempo y la distancia en pausa no cuentan como movimiento |
| TRK-04 | M | Grabación con la pantalla apagada o la app en segundo plano | Notificación persistente con pausar y finalizar |
| TRK-05 | M | Guardado automático | Ante un cierre forzado se pierden como máximo 5 s de datos |
| TRK-06 | M | Recuperar una sesión interrumpida | Al abrir la app se ofrece reanudar o cerrar la sesión |
| TRK-07 | M | Mapa en tiempo real | Visible solo en modo conducción o detenido (ver SEG-01) |
| TRK-08 | M | Distancia, duración total y en movimiento, velocidad media y máxima | Definiciones de `03-ARQUITECTURA.md`, sección 5 |
| TRK-09 | M | Estado de la señal GPS antes de iniciar | Muestra la precisión en metros y avisa si es peor que 25 m |
| TRK-10 | M | Avisos de permisos, ahorro de batería y GPS apagado | Cada aviso lleva a la pantalla de ajustes que lo resuelve |
| TRK-11 | M | Marcar ubicaciones simuladas | La sesión queda señalada como no válida |
| TRK-12 | M | Sincronización de la sesión | Reintentos automáticos, sin duplicados, estado visible |
| TRK-13 | S | Clima de la sesión | Se muestra la fuente; si no hay dato, no se inventa |

### 3.3 Historial (HIS)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| HIS-01 | M | Lista de recorridos con filtros por moto, modo y fecha | Funciona sin red |
| HIS-02 | M | Detalle con mapa y resumen | Estados de carga, vacío y error |
| HIS-03 | M | Editar título, notas y moto; marcar favorito | Cambios sincronizados |
| HIS-04 | M | Eliminar recorridos (uno o varios) | Confirmación; el borrado se propaga al servidor |
| HIS-05 | M | Recortar inicio o final al compartir o exportar | El original no se modifica |
| HIS-06 | M | Exportar a GPX, KML y CSV | Se genera en el teléfono y funciona sin red |

### 3.4 Telemetría (TEL)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| TEL-01 | M | Gráficas de velocidad, altitud, aceleración e inclinación frente a tiempo o distancia | Zoom y desplazamiento fluidos con 2 h de datos |
| TEL-02 | M | Cursor sincronizado entre mapa y gráficas | Tocar la gráfica mueve el punto del mapa y viceversa |
| TEL-03 | M | Ruta coloreada por velocidad o inclinación | Leyenda con escala |
| TEL-04 | M | Aceleración y frenada longitudinal | Etiqueta “estimado” |
| TEL-05 | M | Aceleración lateral e inclinación estimadas | Etiqueta “estimado”; los tramos no válidos se muestran vacíos, no como cero |
| TEL-06 | M | Calibración del soporte | Asistente con la moto en vertical; sin calibrar no se muestra la inclinación |
| TEL-07 | M | Indicador de calidad de la sesión | Buena, aceptable o baja, con el motivo |
| TEL-08 | M | Comparar dos recorridos o vueltas | Gráficas superpuestas y diferencia de tiempo por distancia |

### 3.5 Garaje (GAR)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| GAR-01 | M | Registrar, editar, archivar y eliminar motos | Marca, modelo y año obligatorios |
| GAR-02 | M | Reordenar motos y elegir la predeterminada | El orden persiste |
| GAR-03 | M | Fotografías | Máximo 8 por moto; se eliminan los metadatos EXIF, incluida la ubicación |
| GAR-04 | M | Características técnicas | Cilindrada, potencia, peso, VIN y matrícula opcionales y siempre privados |
| GAR-05 | M | Neumáticos y registro de presiones | Fecha de montaje y kilometraje acumulado |
| GAR-06 | M | Historial de mantenimiento | Fecha, odómetro, tipo, coste opcional y notas |
| GAR-07 | M | Registro de repuestos | Asociables a un mantenimiento |
| GAR-08 | M | Recordatorios por fecha o kilometraje | Notificación local; se puede completar o posponer |
| GAR-09 | M | Odómetro por moto | Valor inicial manual más distancia grabada; corregible |

### 3.6 Circuitos (CIR)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| CIR-01 | M | Crear un circuito propio marcando línea de meta y sectores | Se puede crear a partir de un recorrido grabado |
| CIR-02 | M | Detectar y cronometrar vueltas | Resolución mostrada de 0,1 s e incertidumbre visible |
| CIR-03 | M | Tiempos por sector, mejor vuelta y vuelta ideal | La vuelta ideal se identifica como teórica |
| CIR-04 | M | Descartar o corregir vueltas inválidas | Recalcula las estadísticas |
| CIR-05 | M | Historial y evolución por circuito y moto | Gráfica de mejores tiempos |
| CIR-06 | M | Redetectar vueltas tras cambiar la línea | A partir de las muestras guardadas |
| CIR-07 | P 1.1 | Catálogo de circuitos con datos de OpenStreetMap | Atribución visible |

### 3.7 Comunidad (COM) — versión 1.1

| ID | Requisito |
|---|---|
| COM-01 | Perfil de motociclista con visibilidad configurable |
| COM-02 | Compartir recorridos (privado, seguidores o público), siempre con zonas de privacidad aplicadas |
| COM-03 | Descubrir rutas por zona |
| COM-04 | Guardar rutas favoritas de otros |
| COM-05 | Publicaciones y comentarios |
| COM-06 | Grupos de motociclistas |
| COM-07 | **Reportar contenido, bloquear usuarios, condiciones de uso y panel de moderación** (obligatorio antes de publicar la comunidad) |

Los tiempos y velocidades máximas no se publicarán en clasificaciones de carretera, para no incentivar la conducción temeraria.

### 3.8 Seguridad y privacidad (SEG)

| ID | Pri. | Requisito | Criterio de aceptación |
|---|---|---|---|
| SEG-01 | M | Modo de conducción | En movimiento solo se ven controles grandes y datos mínimos (opcionalmente ninguno); sin notificaciones propias |
| SEG-02 | M | Visibilidad privada por defecto | Nada se comparte sin una acción explícita |
| SEG-03 | M | Zonas de privacidad | Oculta los puntos dentro del radio al compartir o exportar para terceros |
| SEG-04 | M | Consentimientos claros y revocables | Registro con fecha y versión de la política |
| SEG-05 | M | Divulgación previa del uso de ubicación | Antes de pedir el permiso |
| SEG-06 | P 1.2 | Aviso de emergencia opcional | Desactivado por defecto, cuenta atrás cancelable y contactos elegidos. **No sustituye a los servicios de emergencia** |

## 4. Requisitos no funcionales

| ID | Requisito | Meta (a validar en pruebas) |
|---|---|---|
| RNF-01 | Fiabilidad de grabación | 0 sesiones perdidas en las pruebas de cierre forzado, reinicio y sin red |
| RNF-02 | Batería | Consumo de 10 %/h o menos con pantalla apagada en un equipo de referencia |
| RNF-03 | Fluidez | 60 fps en las pantallas principales; detalle de un recorrido de 2 h en menos de 2 s |
| RNF-04 | API | p95 menor que 400 ms en lecturas con 100 usuarios concurrentes |
| RNF-05 | Compatibilidad | Android 8 (API 26) o superior; objetivo API 36 o superior |
| RNF-06 | Pantallas | De 5″ a tabletas, vertical y horizontal, texto ampliado al 200 % |
| RNF-07 | Accesibilidad | Contraste AA, controles de 48 dp (64 dp en conducción), etiquetas para lector de pantalla |
| RNF-08 | Seguridad | OWASP MASVS (app) y ASVS nivel 2 (API) |
| RNF-09 | Mantenibilidad | Límites entre módulos verificados en CI; cobertura de 80 % o más en el dominio |
| RNF-10 | Datos reales | Sin datos ficticios en producción; los de prueba solo en entornos de prueba |

Las metas son objetivos de diseño. **Ninguna está medida todavía.**
