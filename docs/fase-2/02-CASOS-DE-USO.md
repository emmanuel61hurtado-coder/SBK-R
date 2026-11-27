# Fase 2 · 02 — Casos de uso, pantallas y navegación

## 1. Actores

| Actor | Descripción |
|---|---|
| Piloto sin cuenta | Graba y consulta en local |
| Piloto registrado | Además sincroniza, recupera y exporta sus datos |
| Sistema de grabación | Servicio nativo de Android que captura GPS y sensores |
| Servidor | API que guarda y sirve los datos del piloto |
| Moderador (1.1) | Revisa reportes de la comunidad |

## 2. Casos de uso principales

### CU-01 · Grabar un recorrido (TRK-01 a TRK-11, SEG-01, SEG-05)

**Precondiciones:** al menos una moto (o “sin moto”), ubicación disponible.

1. El piloto pulsa **Grabar** y elige modo y moto.
2. La app comprueba permisos, GPS, precisión y ahorro de batería.
3. Opcionalmente calibra el soporte (TEL-06).
4. Empieza la cuenta atrás.
5. El servicio nativo inicia en primer plano y guarda las muestras.
6. En movimiento se muestra el modo de conducción.
7. Detenido, el piloto puede pausar, reanudar o finalizar.
8. La app calcula el resumen, lo guarda y lo encola para sincronizar.

**Alternativos**
- 2a. Sin permiso de ubicación precisa: se explica por qué se necesita; no se inicia.
- 2b. Precisión peor que 25 m: aviso; el piloto puede esperar o iniciar igualmente.
- 5a. El sistema cierra el proceso: al volver a abrir se ofrece recuperar (CU-02).
- 5b. Se pierde la señal: se deja un hueco; no se inventan puntos ni se suma distancia en línea recta si el hueco supera 10 s.
- 5c. Batería baja (15 %): notificación; los datos ya están guardados.
- 5d. Almacenamiento casi lleno: aviso y cierre ordenado de la sesión.

### CU-02 · Recuperar una sesión interrumpida (TRK-06)

Al arrancar, si hay una sesión en estado `RECORDING` sin servicio activo, la app muestra su inicio, duración y distancia y ofrece **Reanudar** (el hueco queda registrado) o **Finalizar**. Nunca se descarta automáticamente.

### CU-03 · Sincronizar (TRK-12)

1. Con cuenta verificada y red, la cola envía la cabecera del recorrido.
2. Envía los fragmentos de telemetría con su huella SHA-256.
3. Confirma el cierre; el servidor verifica y marca `READY`.

**Alternativos:** fallo de red → reintento con espera creciente; fragmento corrupto → se reenvía; recorrido borrado antes de sincronizar → se cancela; error permanente → se muestra con opción de reintentar. La copia local no se borra.

### CU-04 · Analizar un recorrido (HIS-02, TEL-01 a TEL-07)

Historial → detalle → pestañas Resumen, Gráficas y Vueltas. El cursor une mapa y gráficas.

### CU-05 · Comparar (TEL-08)

Elegir A, elegir B (misma ruta o circuito) → alinear por distancia → mostrar diferencia. Si los trazados difieren demasiado, se avisa y se comparan solo los resúmenes.

### CU-06 · Crear circuito y cronometrar (CIR-01 a CIR-06)

1. Desde un recorrido, **Crear circuito**.
2. Colocar la línea de meta sobre el trazado y, opcionalmente, sectores.
3. La app detecta las vueltas y muestra tiempos con su incertidumbre.
4. En grabaciones posteriores en modo Circuito, se sugiere el circuito cercano.

### CU-07 · Gestionar el garaje (GAR-01 a GAR-09)

Alta de moto → fotos y ficha → neumáticos → mantenimiento y repuestos → recordatorios.

### CU-08 · Exportar (HIS-05, HIS-06, SEG-03)

Detalle → Exportar → formato, recorte y “aplicar zonas de privacidad” (activado por defecto) → hoja de compartir de Android.

### CU-09 · Cuenta y privacidad (AUT, SEG)

Registrarse, verificar correo, iniciar sesión, gestionar zonas y consentimientos, descargar datos y eliminar la cuenta.

## 3. Mapa de navegación

```mermaid
flowchart TD
  A[Arranque] --> B{Primer uso}
  B -- sí --> O[Bienvenida y privacidad] --> T
  B -- no --> R{Sesión interrumpida}
  R -- sí --> RC[Recuperar sesión] --> T
  R -- no --> T[Pestañas]
  T --> I[Inicio]
  T --> H[Historial]
  T --> C[Circuitos]
  T --> G[Garaje]
  T --> P[Perfil]
  I --> PR[Preparación] --> CA[Calibración] --> CD[Cuenta atrás] --> CO[Conducción] --> DE[Detalle]
  PR --> CD
  H --> DE --> GR[Gráficas] 
  DE --> CM[Comparar]
  DE --> EX[Exportar]
  DE --> NC[Nuevo circuito]
  C --> CI[Detalle de circuito] --> SE[Sesión y vueltas]
  G --> MO[Ficha de moto] --> MT[Mantenimiento]
  MO --> NE[Neumáticos]
  MO --> RE[Recordatorios]
  P --> AU[Acceso y registro]
  P --> PV[Privacidad]
  P --> AJ[Ajustes]
```

## 4. Inventario de pantallas del MVP

| ID | Pantalla | Acciones | Estados a diseñar |
|---|---|---|---|
| S01 | Bienvenida y privacidad | Continuar, crear cuenta, usar sin cuenta | — |
| S02 | Acceso | Iniciar sesión, recuperar contraseña | Error, sin red, bloqueo temporal |
| S03 | Registro | Crear cuenta, aceptar política | Validación, error, sin red |
| S04 | Verificar correo | Reenviar, continuar sin sincronizar | Enviado, caducado |
| S05 | Inicio | Grabar, ver último recorrido, avisos | Vacío, GPS apagado |
| S06 | Preparación | Modo, moto, circuito, cuenta atrás | Permisos, precisión baja, batería |
| S07 | Calibración | Calibrar, omitir | En curso, movimiento detectado, correcto |
| S08 | Cuenta atrás | Cancelar | — |
| S09 | Conducción | Pausar, reanudar, finalizar, ocultar datos | En marcha, detenido, pausado, sin señal |
| S10 | Recuperar sesión | Reanudar, finalizar | — |
| S11 | Historial | Filtrar, seleccionar, eliminar | Vacío, cargando, error |
| S12 | Detalle | Editar, favorito, exportar, comparar, eliminar | Procesando, calidad baja, pendiente de sincronizar |
| S13 | Gráficas | Zoom, cambiar eje, capas | Sin datos de inclinación |
| S14 | Comparar | Elegir recorridos | No comparables |
| S15 | Exportar | Formato, recorte, privacidad | Generando, error |
| S16 | Circuitos | Crear, abrir | Vacío |
| S17 | Editor de circuito | Meta, sectores, guardar | Línea no válida |
| S18 | Detalle de circuito | Sesiones, evolución, editar, eliminar | Vacío |
| S19 | Vueltas de sesión | Invalidar, restaurar, comparar | Sin vueltas |
| S20 | Garaje | Añadir, reordenar | Vacío |
| S21 | Formulario de moto | Guardar, fotos, archivar, eliminar | Validación, subida de foto |
| S22 | Ficha de moto | Abrir secciones | Cargando |
| S23 | Mantenimiento y repuestos | Crear, editar, eliminar | Vacío |
| S24 | Neumáticos y presiones | Crear, registrar, retirar | Vacío |
| S25 | Recordatorios | Crear, completar, posponer | Vencido, sin permiso de notificaciones |
| S26 | Perfil | Cuenta, estado de sincronización, cerrar sesión | Sin cuenta, errores de sincronización |
| S27 | Privacidad | Zonas, consentimientos, descargar datos, eliminar cuenta | Confirmaciones |
| S28 | Ajustes | Unidades, cuenta atrás, datos en conducción, mapa | — |

Regla: una pantalla solo se entrega cuando todas sus acciones funcionan.

## 5. Máquina de estados de la grabación

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> COUNTDOWN: iniciar
  COUNTDOWN --> IDLE: cancelar
  COUNTDOWN --> RECORDING: cuenta en cero
  RECORDING --> PAUSED: pausar
  PAUSED --> RECORDING: reanudar
  RECORDING --> STOPPING: finalizar
  PAUSED --> STOPPING: finalizar
  RECORDING --> INTERRUPTED: proceso terminado
  PAUSED --> INTERRUPTED: proceso terminado
  INTERRUPTED --> RECORDING: reanudar
  INTERRUPTED --> STOPPING: cerrar
  STOPPING --> COMPLETED: resumen guardado
  COMPLETED --> [*]
```

La pausa es siempre manual en el MVP. Las paradas se detectan solo para calcular el tiempo en movimiento.
