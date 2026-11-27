# Estado de la versión 1.0

**Fecha:** 27-11-2026. Es una primera versión **funcional en local**, todavía no lista para producción.

## 1. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Pruebas automáticas (`npm test`) | 26 de 26 correctas |
| Tipos (`npm run typecheck`) | Sin errores |
| `expo-doctor` | 20 de 20 comprobaciones |
| Contraste WCAG de los colores | 25 parejas, ninguna falla |
| Compilación web, y paquetes JavaScript de Android e iOS | Correctas |
| Verificación en GitHub Actions | Correcta en el commit `5267b03` |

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

### No probado

Teléfonos reales, GPS real, grabación en segundo plano, batería, iOS, Safari y Firefox, tabletas, texto al 200 %, lector de pantalla, recorridos de 2 horas, y desde la interfaz: eliminar datos, mantenimiento, neumáticos, zonas de privacidad, KML, CSV y comparación entre rutas iguales.

## 2. Requisitos

**Hecho** = programado (ver arriba qué se probó). **Parcial** y **Pendiente** detallan lo que falta.

| Área | Hecho | Parcial | Pendiente |
|---|---|---|---|
| Cuenta | AUT-06 uso sin cuenta | AUT-07 y AUT-08: borrado y copia solo locales | AUT-01 a AUT-05 |
| Grabación | TRK-01, 02, 03, 05, 06, 07, 08, 09 | TRK-04: sin acciones en la notificación, no en web, sin probar en teléfono · TRK-10: sin accesos a los ajustes del sistema · TRK-11: solo Android detecta simulación | TRK-12 sincronización, TRK-13 clima |
| Historial | HIS-02, 03, 04, 05, 06 | HIS-01: sin filtro por fecha | — |
| Telemetría | TEL-02, 03, 04, 07, 08 | TEL-01: rendimiento sin medir · TEL-05: inclinación por trayectoria GPS, sin aceleración lateral | TEL-06 calibración del soporte |
| Garaje | GAR-06, 09 | GAR-01: sin archivar · GAR-02: la primera es la predeterminada · GAR-04: sin VIN, matrícula ni potencia · GAR-05: sin historial de presiones · GAR-07: repuestos como texto · GAR-08: sin notificaciones | GAR-03 fotografías |
| Circuitos | CIR-01 a 04 y 06 | CIR-05: evolución sin separar por moto | CIR-07 (1.1) |
| Seguridad | SEG-02, 03, 05 | SEG-01: modo conducción sin validar en uso real · SEG-04: aceptación sin fecha ni versión | SEG-06 (1.2) |
| Comunidad (1.1) | — | — | COM-01 a 07 |

## 3. Diferencias con el diseño de la Fase 2

- **Sin backend.** Spring Boot, PostgreSQL, JWT y la API REST no están programados; el contrato OpenAPI sigue siendo la referencia.
- Grabación con `expo-location` en lugar de un módulo Kotlin propio ([ADR-015](fase-2/04-DECISIONES.md)).
- **Inclinación:** se calcula como `atan(v · ω / g)` con el giro del rumbo GPS, no con giroscopio calibrado. A 1 Hz es orientativa y no está validada.
- Mapa propio con teselas de OpenStreetMap en lugar de Mapbox. Los servidores públicos de OSM no son aptos para producción: se configura otro con `EXPO_PUBLIC_TILE_URL`.
- Gráficas con `react-native-svg`.
- Los datos se guardan como documentos en IndexedDB o en un almacén clave-valor sobre SQLite.
- Algoritmo vigente: `gps-2`.

## 4. Riesgos conocidos

- En web, el navegador puede borrar los datos si falta espacio; en las pruebas no concedió almacenamiento persistente.
- `npm audit` reporta 3 avisos moderados en herramientas de compilación (`minimatch`); la corrección automática rompe la versión de Expo.
- Las zonas de privacidad solo se aplican al exportar un recorrido, no a la copia completa de datos.
- Los datos no están cifrados por la app.

## 5. Siguiente trabajo recomendado

1. Probar en un teléfono Android real (APK) y en carretera.
2. Backend: cuentas y sincronización.
3. Fotografías, notificaciones y calibración del soporte.
4. Elegir proveedor de mapas y revisión legal antes de publicar.
