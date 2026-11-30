# Estado de la versión 1.0

**Fecha:** 27-11-2026. Primera versión **funcional en local, con servidor de cuentas y sincronización probado en el computador**. Todavía no está lista para producción.

## 1. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Pruebas de la app (`npm test`) | 34 de 34 correctas |
| Pruebas del servidor con PostgreSQL real (`mvn verify`) | 17 de 17 correctas: 16 de la API y 1 de límites entre módulos |
| Tipos (`npm run typecheck`) | Sin errores |
| `expo-doctor` | 20 de 20 comprobaciones |
| Contraste WCAG de los colores | 25 parejas, ninguna falla |
| Compilación web, y paquetes JavaScript de Android e iOS | Correctas |
| Verificación en GitHub Actions | Correcta en el commit `63bfc2a` (28-11-2026) |
| APK de Android | Compilado en GitHub (etiqueta `apk-1.0.0-1`, unos 50 MB). El propietario confirmó que se instaló en su teléfono (30-11-2026). **La grabación aún no se ha comprobado en él** |

### En el navegador integrado (ubicación simulada: círculo de 80 m de radio a 20 m/s)

| Flujo | Resultado |
|---|---|
| Aviso inicial, alta de moto y validación de campos | Correcto |
| Comprobar GPS, cuenta atrás y grabación | 72 km/h y distancia coherentes |
| Recargar la página durante la grabación | Se detectó la interrupción y se conservaron 1:24 y 1,66 km |
| Pausa, reanudación y cierre | Correcto; destapó un error en la velocidad media, ya corregido |
| Detalle: inclinación estimada | 27°, igual al valor teórico |
| Circuito y vueltas | 2 vueltas, mejor 25,1 s (teórico 25,1 s) |
| Exportación GPX (capturada sin descargar) | XML válido con 84 posiciones |
| Comparar dos recorridos distintos | Avisó de que no son la misma ruta |
| Recordatorio por kilometraje | Validación, estado vencido y aviso en Inicio |
| Tamaño de teléfono (375 × 812) | Sin desbordamiento horizontal en Ajustes |
| Sin conexión (servidor detenido) | La app abrió con los datos guardados |

### App y servidor juntos (en este computador)

| Flujo | Resultado |
|---|---|
| Registro desde la app, verificación con el código e inicio de sesión | Correcto |
| Subida de una moto, un recorrido y sus posiciones | Correcto, tras corregir un error que impedía enviar cambios |
| Borrar los datos del dispositivo, iniciar sesión y descargar | Se recuperaron la moto, el recorrido y sus posiciones |
| Permisos entre orígenes (CORS) | Admite el origen local configurado y rechaza otro |

No probado entre app y servidor: dos dispositivos a la vez (las reglas de conflicto tienen pruebas automáticas), recuperar contraseña y eliminar la cuenta desde la interfaz, envío real de correos.

### No probado

Teléfonos reales, GPS real, grabación en segundo plano, batería, iOS, Safari y Firefox, tabletas, texto al 200 %, lector de pantalla, recorridos de 2 horas, y desde la interfaz: eliminar datos, mantenimiento, neumáticos, zonas de privacidad, KML, CSV y comparación entre rutas iguales.

## 2. Requisitos

**Hecho** = programado (ver arriba qué se probó). **Parcial** y **Pendiente** detallan lo que falta.

| Área | Hecho | Parcial | Pendiente |
|---|---|---|---|
| Cuenta | AUT-01 a AUT-06 | AUT-05: se usa un código en lugar de un enlace · AUT-07: falta la página web de borrado · AUT-08: la app descarga la copia local; la del servidor solo por API | — |
| Grabación | TRK-01, 02, 03, 05, 06, 07, 08, 09 | TRK-04: sin acciones en la notificación, no en web, sin probar en teléfono · TRK-10: sin accesos a los ajustes del sistema · TRK-11: solo Android detecta simulación · TRK-12: sincroniza al abrir, al terminar y a mano, sin reintentos programados | TRK-13 clima |
| Historial | HIS-02, 03, 04, 05, 06 | HIS-01: sin filtro por fecha | — |
| Telemetría | TEL-02, 03, 04, 07, 08 | TEL-01: rendimiento sin medir · TEL-05: inclinación por trayectoria GPS, sin aceleración lateral | TEL-06 calibración del soporte |
| Garaje | GAR-06, 09 | GAR-01: sin archivar · GAR-02: la primera es la predeterminada · GAR-04: sin VIN, matrícula ni potencia · GAR-05: sin historial de presiones · GAR-07: repuestos como texto · GAR-08: sin notificaciones | GAR-03 fotografías |
| Circuitos | CIR-01 a 04 y 06 | CIR-05: evolución sin separar por moto | CIR-07 (1.1) |
| Seguridad | SEG-02, 03, 05 | SEG-01: modo conducción sin validar en uso real · SEG-04: aceptación sin fecha ni versión | SEG-06 (1.2) |
| Comunidad (1.1) | — | — | COM-01 a 07 |

## 3. Diferencias con el diseño de la Fase 2

- El servidor implementa las cuentas del contrato y una **sincronización genérica** en lugar de los recursos por entidad ([ADR-016](fase-2/04-DECISIONES.md)); no está desplegado en ningún sitio.
- Grabación con `expo-location` en lugar de un módulo Kotlin propio ([ADR-015](fase-2/04-DECISIONES.md)).
- **Inclinación:** se calcula como `atan(v · ω / g)` con el giro del rumbo GPS, no con giroscopio calibrado. A 1 Hz es orientativa y no está validada.
- Mapa propio con teselas de OpenStreetMap en lugar de Mapbox. Los servidores públicos de OSM no son aptos para producción: se configura otro con `EXPO_PUBLIC_TILE_URL`.
- Gráficas con `react-native-svg`.
- Los datos se guardan como documentos en IndexedDB o en un almacén clave-valor sobre SQLite.
- Algoritmo vigente: `gps-2`.

## 4. Riesgos conocidos

- En web, el navegador puede borrar los datos si falta espacio; en las pruebas no concedió almacenamiento persistente.
- `npm audit` reporta 3 avisos moderados en herramientas de compilación (`minimatch`); la corrección automática rompe la versión de Expo.
- Las zonas de privacidad solo se aplican al exportar un recorrido, no a la copia completa de datos ni a la sincronización con tu propia cuenta.
- En web, la sesión se guarda en IndexedDB.
- Los datos no están cifrados por la app.

## 5. Siguiente trabajo recomendado

1. Probar en un teléfono Android real (APK) y en carretera.
2. Desplegar el servidor con HTTPS, correo SMTP y copias de seguridad.
3. Fotografías, notificaciones y calibración del soporte.
4. Elegir proveedor de mapas y revisión legal antes de publicar.
