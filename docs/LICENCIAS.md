# Registro de licencias y atribuciones

Estado a 27-11-2026: la app ya incorpora dependencias; el backend todavía no.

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
| expo-sharing | 58.0.24 | MIT |
| expo-sqlite | 58.0.18 | MIT |
| expo-status-bar | 58.0.5 | MIT |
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

## Backend previsto, aún sin incorporar (fuente: POM en Maven Central)

| Artefacto | Versión | Licencia |
|---|---|---|
| Spring Boot | 4.2.0 | Apache 2.0 |
| Spring Modulith | 2.2.0 | Apache 2.0 |
| Flyway | 13.13.0 | Apache 2.0 (según el POM padre) |
| springdoc-openapi | 3.2.1 | Apache 2.0 (según el POM padre) |
| Testcontainers (opcional) | 2.0.5 | MIT |
| Driver JDBC de PostgreSQL | 42.7.15 | BSD-2-Clause |
| ArchUnit | 1.5.1 | Apache 2.0 y BSD |

## Por verificar al incorporar

Spring Security, Nimbus JOSE+JWT, JUnit 5, Mockito, PostgreSQL y las tipografías de la marca (la app usa hoy las del sistema).

## Datos y servicios

| Recurso | Condición | Obligación |
|---|---|---|
| OpenStreetMap (mapa de fondo) | Datos ODbL; [política de uso de teselas](https://operations.osmfoundation.org/policies/tiles/) | Atribución visible; no usar los servidores públicos en producción |
| Mapbox | Términos comerciales | Token, atribución y facturación por uso |
| Proveedor de clima | Por elegir | Revisar uso comercial y atribución |

## Material de terceros excluido

No se usa ningún código, gráfico, texto, trazado ni marca de Pirelli o de la app DIABLO™ Super Biker.
