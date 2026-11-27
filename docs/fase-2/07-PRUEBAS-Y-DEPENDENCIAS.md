# Fase 2 · 07 — Pruebas, trazabilidad y dependencias entre fases

**Todavía no se ha ejecutado ninguna prueba de la aplicación**: no hay código. Este documento define qué se probará.

## 1. Niveles

| Nivel | Herramientas | Qué cubre |
|---|---|---|
| Unitarias (backend) | JUnit 5, Mockito | Reglas de dominio |
| Integración (backend) | Spring Boot Test, PostgreSQL real | API, seguridad, migraciones |
| Arquitectura | Spring Modulith, ArchUnit | Límites entre módulos |
| Contrato | Validación contra `openapi.yaml` | Peticiones y respuestas |
| Unitarias (móvil) | Jest | `domain/` con trazas sintéticas, solo en pruebas |
| Componentes | React Native Testing Library | Pantallas y estados |
| Nativas | JUnit, pruebas instrumentadas | Servicio, persistencia y estados |
| Extremo a extremo | Maestro | Flujos principales |
| Campo | Dispositivos reales y referencia externa | Precisión, batería y fiabilidad |

## 2. Pruebas por módulo

| Módulo | Casos clave |
|---|---|
| Cuenta | Registro, verificación, rotación y reutilización de tokens, borrado completo |
| Grabación (PF-01 a PF-07) | PF-01 recorrido normal · PF-02 cierre forzado · PF-03 reinicio del teléfono · PF-04 pérdida de señal · PF-05 modo avión y sincronización posterior · PF-06 2 h con pantalla apagada y ahorro de batería en varios fabricantes · PF-07 controles en modo conducción |
| Telemetría | Distancia y velocidad sobre trazas conocidas; picos; huecos; inclinación en curvas sintéticas con solución analítica y comparación en campo |
| Vueltas | Cruce exacto, sentido contrario, doble cruce, huecos, redetección |
| Garaje | CRUD, odómetro, recordatorios por fecha y distancia, conflictos |
| Sincronización | Duplicados, orden alterado, fragmento corrupto, borrado en conflicto |
| Exportación | GPX validado con su esquema; KML y CSV; zonas de privacidad |
| Seguridad (PS-01 a PS-18) | Una por amenaza T01–T18, con el mismo número |

## 3. Validación de precisión (Fase 6)

1. Referencia: receptor GNSS externo de 10 Hz o superior y, para la inclinación, una IMU de referencia. **Requiere conseguir ese equipo.**
2. Al menos 3 teléfonos y rutas urbanas, abiertas y de circuito cerrado.
3. Se publican el error medio y el percentil 95 de distancia, velocidad, tiempo de vuelta e inclinación.
4. Las pruebas en circuito se hacen en circuito cerrado y autorizado; las de carretera respetan los límites de velocidad.

## 4. Definición de terminado

- Requisito enlazado a código y pruebas.
- CI en verde: compilación, pruebas, lint, licencias y secretos.
- Sin pantallas ni botones sin función.
- Documentación actualizada.
- Resultados anotados solo si la prueba se ejecutó.

## 5. Trazabilidad

| Requisitos | Módulo móvil | Módulo backend | Pruebas |
|---|---|---|---|
| AUT | auth | identity, privacy | Cuenta, PS-01–05 |
| TRK | recording, ride-recorder | rides | PF, Sincronización |
| HIS | history, export | rides | Exportación |
| TEL | telemetry, domain/telemetry | rides | Telemetría |
| GAR | garage | garage, media | Garaje, PS-07, PS-14 |
| CIR | circuits, domain/laps | circuits, rides | Vueltas |
| SEG | settings, privacy | privacy | PF-07, PS-06 |
| COM (1.1) | community | community | Por definir |

## 6. Plan de las siguientes fases

| Fase | Entregas en orden | Necesita |
|---|---|---|
| 3 · Diseño | Nombre y marca → tokens → pantallas S01–S28 → prototipo navegable | Tu elección de marca |
| 4 · Backend | Esqueleto y CI → identity → media y garage → circuits → rides → privacy | Ver tabla siguiente |
| 5 · App | Esqueleto y CI → sistema de diseño → base local → auth → garaje → historial | Android Studio y un teléfono; token de Mapbox |
| 6 · GPS y datos | Módulo nativo → telemetría → gráficas → vueltas → exportación → campo | Equipo de referencia |

### Estado del equipo de desarrollo (comprobado el 27-11-2026)

| Herramienta | Estado |
|---|---|
| Git 2.55 | Disponible |
| JDK 21.0.12 | Disponible |
| Maven 3.9.16 | Disponible |
| Node 24.16 y npm 11.13 | Disponibles; compatibilidad con Expo 58 por confirmar |
| PostgreSQL 16 | Instalado; falta comprobar que el servicio y las credenciales funcionen |
| Docker | No encontrado; por eso las pruebas usan PostgreSQL local y el de CI |
| Android SDK | No encontrado (`ANDROID_HOME` vacío y sin `adb` en el PATH) |

## 7. Pendientes antes de publicar

- Confirmar mercado y revisión legal.
- Elegir licencia del repositorio y decidir si sigue siendo público.
- Revisar precios y condiciones de Mapbox y del proveedor de clima.
- Elegir proveedor de correo y de nube.
- Cuenta de desarrollador de Google Play (la crea y paga el propietario).
