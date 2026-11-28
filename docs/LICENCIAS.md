# Registro de licencias y atribuciones

Estado a 27-11-2026: la app y el servidor ya incorporan dependencias.

## App: dependencias directas incorporadas

Licencia declarada por cada paquete instalado.

| Paquete | Versión | Licencia |
|---|---|---|
| @expo/metro-runtime | 58.0.17 | MIT |
| expo | 58.1.0 | MIT |
| expo-constants | 58.0.16 | MIT |
| expo-file-system | 58.0.15 | MIT |
| expo-keep-awake | 58.0.4 | MIT |
| expo-linking | 58.0.17 | MIT |
| expo-location | 58.0.23 | MIT |
| expo-router | 58.0.33 | MIT |
| expo-secure-store | 58.0.3 | MIT |
| expo-sharing | 58.0.24 | MIT |
| expo-sqlite | 58.0.18 | MIT |
| expo-status-bar | 58.0.5 | MIT |
| expo-system-ui | 58.0.7 | MIT |
| expo-task-manager | 58.0.14 | MIT |
| react | 19.3.0 | MIT |
| react-dom | 19.3.0 | MIT |
| react-native | 0.88.1 | MIT |
| react-native-safe-area-context | 5.11.1 | MIT |
| react-native-screens | 4.30.1 | MIT |
| react-native-svg | 15.16.0 | MIT |
| react-native-web | 0.21.4 | MIT |

### Solo para desarrollo

| Paquete | Versión | Licencia |
|---|---|---|
| @types/node | 24.19.4 | MIT |
| @types/react | 19.3.3 | MIT |
| typescript | 6.0.3 | Apache-2.0 |

### Dependencias transitivas

La mayoría son MIT, ISC o BSD. Requieren atención antes de distribuir: paquetes MPL-2.0 (herramientas de compilación), uno CC-BY-4.0 (`caniuse-lite`, exige atribución), uno Python-2.0 y uno de licencia doble BSD-3-Clause o GPL-2.0, que se usa bajo BSD. La lista completa está en `mobile/package-lock.json`. Falta generar el aviso de licencias que acompañará a la app.

### Plantilla

`mobile/` partió de la plantilla de Expo (MIT, © 650 Industries). Su aviso se conserva en `mobile/LICENSE-plantilla-expo`.

## Servidor: dependencias directas incorporadas

Versiones gestionadas por Spring Boot 4.2.0, salvo las indicadas.

| Artefacto | Licencia |
|---|---|
| Spring Boot y sus *starters* (web, seguridad, JDBC, validación, correo, actuator, Flyway) | Apache 2.0 |
| Spring Modulith 2.2.0 (solo pruebas) | Apache 2.0 |
| Flyway (`flyway-database-postgresql`) | Apache 2.0 |
| Driver JDBC de PostgreSQL | BSD-2-Clause |
| Bouncy Castle `bcprov-jdk18on` 1.87 | Bouncy Castle Licence, según su POM ([texto](https://www.bouncycastle.org/licence.html)) |

Las dependencias transitivas incluyen otras licencias (por ejemplo EPL en herramientas de registro y pruebas). Falta generar el inventario completo antes de distribuir.

## Por verificar

PostgreSQL y las tipografías de la marca (la app usa hoy las del sistema).

## Datos y servicios

| Recurso | Condición | Obligación |
|---|---|---|
| OpenStreetMap (mapa de fondo) | Datos ODbL; [política de uso de teselas](https://operations.osmfoundation.org/policies/tiles/) | Atribución visible; no usar los servidores públicos en producción |
| Mapbox | Términos comerciales | Token, atribución y facturación por uso |
| Proveedor de clima | Por elegir | Revisar uso comercial y atribución |

## Material de terceros excluido

No se usa ningún código, gráfico, texto, trazado ni marca de Pirelli o de la app DIABLO™ Super Biker.
