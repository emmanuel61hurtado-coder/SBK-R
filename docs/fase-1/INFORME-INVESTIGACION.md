# FASE 1 — Informe de investigación: DIABLO™ Super Biker

**Proyecto:** aplicación propia de registro de rutas, telemetría y garaje para motociclistas (nombre por definir)
**Fecha del informe:** 27-11-2026
**Estado:** aprobado el 27-11-2026. Las decisiones técnicas vigentes son las de la Fase 2, que sustituyen a las propuestas preliminares de la sección 7.

---

## 0. Método, alcance y nivel de evidencia

### Qué se consultó realmente

| # | Fuente | Fecha de consulta | Qué aporta |
|---|---|---|---|
| F1 | Ficha de Google Play `it.pirelli.diablosuperbiker` | 27-11-2026 | Descripción oficial, métricas, seguridad de datos, reseñas, novedades |
| F2 | Ficha de App Store “DIABLO™ Super Biker US” (id465035123) | 27-11-2026 | Descripción iOS, versión 7.5.5, privacidad, reseñas, compatibilidad |
| F3 | Artículo de Pirelli: “DIABLO™ Super Biker, Pirelli's biker App, has been restyled” (13-12-2022) | 27-11-2026 | Funcionamiento detallado: modos, cuenta atrás, pantalla de resultados, garaje |
| F4 | Nota de prensa de Pirelli “New Features for Diablo Super Biker application” (10-09-2012) | 27-11-2026 | Historia: lanzamiento en 2011, portal web, idiomas |
| F5 | Resultados de búsqueda: prensa de 2011–2014 (RideApart, Visordown, Bikesales, Road Racing World, WorldSBK) | 27-11-2026 | Solo fragmentos de los buscadores; los artículos **no** se leyeron completos |

### Qué NO se hizo, y por qué

- **No se descargó ni se decompiló el APK.** Las licencias de las apps comerciales suelen prohibir la ingeniería inversa (el EULA concreto de esta app no se revisó). La excepción legal más conocida (art. 6 de la Directiva 2009/24/CE en la UE, con normas equivalentes en otros países) solo permite decompilar para lograr *interoperabilidad*, y ese no es nuestro objetivo. Además, nada de lo que se sacara del APK (código, imágenes, cadenas de texto) se podría reutilizar. Recomendación: **no decompilar**. Las especificaciones se toman de la observación pública y el producto se diseña desde cero (*clean room*).
- **No se instaló la app ni se observó su tráfico de red.** No hay un dispositivo disponible en esta sesión. Interceptar el tráfico hacia los servidores de Pirelli tampoco es aceptable según las reglas del proyecto.
- **No se revisaron las capturas de pantalla de las tiendas.** El inventario de pantallas (sección 2) sale de las descripciones textuales, no de haber visto la interfaz.

### Leyenda de evidencia

- ✅ **Comprobado**: aparece de forma explícita en una fuente oficial (F1–F4).
- 🟡 **Inferido**: deducción razonable a partir de evidencia indirecta, como reseñas, respuestas del desarrollador o restricciones técnicas.
- ❓ **Por investigar**: no hay datos suficientes. Hace falta usar la app en un dispositivo propio.

---

## 1. Informe de funcionalidades

### 1.1 Datos generales del producto

| Dato | Valor | Evidencia |
|---|---|---|
| Desarrollador (Android / global) | Pirelli & C. S.p.A. | ✅ F1 |
| Variante EE. UU. (iOS) | “DIABLO™ Super Biker US”, de Pirelli Tire LLC | ✅ F2 |
| Lanzamiento | Agosto de 2011; en septiembre de 2012 ya estaba en iOS y Android | ✅ F4 |
| Última actualización en Android | 7-10-2026 | ✅ F1 |
| Versión en iOS | 7.5.5 (8 de octubre); requiere iOS 16 o superior; 57,7 MB | ✅ F2 |
| Descargas en Android | Más de 500.000 | ✅ F1 |
| Valoración | 4,4 en Google Play (unas 11.000 reseñas); 4,7 en App Store EE. UU. (121 valoraciones) | ✅ F1, F2 |
| Anuncios | Google Play indica “Contiene anuncios” | ✅ F1 |
| Idiomas | 8 en iOS (inglés y 7 más); en 2022: IT, FR, JA, EN, PT, ES, DE | ✅ F2, F3 |
| Precio | Gratis | ✅ F2, F3 |

### 1.2 Funcionalidades comprobadas

**A. Registro de recorridos (seguimiento de la moto)**
- ✅ Seguimiento GPS de recorridos y grabación de la ruta con vista en mapa (F1, F2).
- ✅ Velocidad, distancia, duración e historial de sesiones (F1, F2).
- ✅ Dos modos que se eligen al empezar: **Road** (carretera) y **Track** (circuito) (F3).
- ✅ **Cuenta atrás configurable** antes de empezar a grabar, para tener tiempo de ponerse los guantes y bajar la visera (F3).
- ✅ **La pantalla no muestra información mientras se graba**, por seguridad; el teléfono puede ir guardado (F3).
- ✅ Grabación en segundo plano: según iOS, la app “puede usar tu ubicación aunque no esté abierta” (F2).
- ✅ Iniciar y pausar la grabación con **Siri** en iOS (lo dice la respuesta del desarrollador en F2).
- ✅ Rutas favoritas para volver a recorrerlas (F2, solo en la ficha de iOS).
- ✅ Registro automático del **clima** en cada sesión (F3).
- ✅ **Notas** por sesión, por ejemplo los neumáticos o el reglaje usados (F3).

**B. Análisis y telemetría**
- ✅ Análisis del **ángulo de inclinación**, con máximo a izquierda y derecha en grados y una silueta de moto (F1, F2, F3).
- ✅ **Aceleraciones en los tres ejes (X, Y, Z)**: se muestran los valores máximos (F3).
- ✅ **Altitud**: se muestra el valor máximo (F3).
- ✅ Gráfica de velocidad y ángulo de inclinación a lo largo del recorrido (F3).
- ✅ Consulta de los datos en horizontal (F3).
- ✅ Resúmenes de sesión, informes de recorrido y tendencias de rendimiento a lo largo del tiempo (F1, F2).
- ✅ Comparación entre recorridos y sesiones (F1, F2, F3).

**C. Circuitos / track day**
- ✅ Grabación de sesiones en circuito y análisis del recorrido en pista (F1).
- ✅ **Tiempos por vuelta y tiempos intermedios** (F3).
- ✅ “Registro de vueltas en circuitos compatibles” (F2), es decir, solo en una lista cerrada de circuitos.
- 🟡 Circuitos del Mundial de Superbike ya cargados. Lo menciona un resumen de búsqueda atribuido a la ficha de App Store, pero no aparece en el texto que se leyó en F2. ❓ Hay que verificarlo.

**D. Garaje**
- ✅ Varias motos y un garaje personal (F1, F2).
- ✅ Datos de neumáticos por moto (F1, F3).
- ✅ “Seguimiento y gestión de la **presión de neumáticos**” (F2, solo en la ficha de iOS).
- ✅ Historial de recorridos propio para cada moto (F1, F2).
- ✅ Reordenar las motos del garaje (novedad de la última versión, F1 y F2).

**E. Cuenta, exportación y uso compartido**
- ✅ Registro obligatorio la primera vez; los datos de cuenta se usan para recuperar las sesiones (F3, F4).
- ✅ Exportación a **GPX, KML y CSV** (F1, F2).
- ✅ Compartir rutas, estadísticas y momentos destacados (F1).
- ✅ Antes había un portal web (`pirelli.com/diablosuperbiker`) para ver las rutas en un ordenador o iPad (F4, 2012). ❓ No se sabe si sigue activo.

### 1.3 Funcionalidades que NO aparecen en las fuentes públicas

Esta tabla no afirma que no existan. Solo indica que no se encontraron. Hay que confirmarlo usando la app.

| Funcionalidad | Estado |
|---|---|
| Historial de mantenimiento y registro de repuestos | ❓ No se menciona |
| Recordatorios de mantenimiento | ❓ No se menciona |
| Comunidad: perfiles públicos, publicaciones, comentarios, grupos | ❓ No se menciona; solo “compartir” |
| Descubrir rutas de otros usuarios | ❓ No se menciona |
| Aviso de emergencia o detección de caídas | ❓ No se menciona |
| Mapas sin conexión | ❓ No se menciona |
| Hardware externo (GPS Bluetooth de alta frecuencia, sensores OBD o CAN) | ❓ No se menciona |
| Sectores personalizados, vuelta ideal o delta en tiempo real | ❓ No se menciona |

### 1.4 Problemas reportados por los usuarios (reseñas públicas, mar. 2024–oct. 2026)

Son testimonios individuales. Sirven como señales, no como datos estadísticos.

| Problema | Fuente |
|---|---|
| Velocidades absurdas: 160 km/h en calles lentas; “239 mph” y 81° de inclinación | F1, F2 |
| Los máximos de inclinación a izquierda y derecha aparecen en el mismo punto del mapa | F1 |
| Sesiones que no se guardan al terminar | F2 |
| Pérdida de todo el historial tras una actualización, y una app que deja de grabar | F2 |
| Muestreo a 1 Hz (el usuario pide al menos 5 Hz) | F2 |
| Lentitud al cambiar de pestaña | F1 |
| Faltan el mapa de relieve de Google Maps y el cursor fino para recorrer una curva | F1 |
| La sincronización muestra 5 de 12 sesiones; no se pueden borrar sesiones; el botón “atrás” no funciona | F1 |
| El usuario esperaba más funciones ligadas al neumático, como una calculadora de presión según clima, moto y piloto | F1 |

El desarrollador atribuye los errores de velocidad a “la disponibilidad y precisión de la señal GPS” (F1).

---

## 2. Inventario de pantallas (reconstruido a partir de las descripciones)

> Ninguna pantalla se vio directamente. La columna “Evidencia” indica de dónde sale cada una.

| # | Pantalla | Propósito | Evidencia |
|---|---|---|---|
| P1 | Registro / inicio de sesión | Crear cuenta en el primer uso y recuperar sesiones | ✅ F3, F4 |
| P2 | Alta inicial en el garaje | Añadir la primera moto y sus neumáticos | ✅ F3 |
| P3 | Inicio / selección de modo | Elegir Road o Track y empezar | ✅ F3 |
| P4 | Cuenta atrás | Retraso configurable antes de grabar | ✅ F3 |
| P5 | Grabación | Pantalla mínima sin datos, con pausa y fin | ✅ F3 (sin datos); 🟡 diseño exacto de los controles |
| P6 | Resultado de sesión | Mapa arriba, gráfica de velocidad e inclinación en el centro y máximos abajo (velocidad, altitud, aceleración X/Y/Z, inclinación con silueta) | ✅ F3 |
| P6b | Resultado en horizontal | Gráficas ampliadas | ✅ F3 |
| P7 | Vueltas y parciales | Lista de vueltas con tiempos intermedios | ✅ F3 |
| P8 | Comparación de sesiones | Comparar sesiones o vueltas | ✅ F1, F2, F3; ❓ diseño |
| P9 | Historial / lista de sesiones | Sesiones guardadas, filtrables por moto | ✅ F1, F2 |
| P10 | Garaje (lista) | Motos registradas, que se pueden reordenar | ✅ F1, F2 |
| P11 | Ficha de moto | Datos del vehículo, neumáticos, presión e historial | ✅ F1, F2, F3 |
| P12 | Circuitos | Lista de circuitos compatibles | 🟡 se deduce de “circuitos compatibles” (F2) |
| P13 | Notas de sesión | Añadir notas sobre neumáticos o reglaje | ✅ F3 |
| P14 | Exportar / compartir | GPX, KML, CSV y compartir | ✅ F1, F2 |
| P15 | Rutas favoritas | Guardar y volver a recorrer rutas | ✅ F2 |
| P16 | Ajustes / perfil | Cuenta, unidades, cuenta atrás, idioma | 🟡 cuenta atrás e idioma se deducen de F3; ❓ el resto |

### Flujo principal de navegación (inferido)

```
[P1 Registro] → [P2 Alta moto] → [P3 Inicio: Road | Track]
                                      │
                                      ├─► [P4 Cuenta atrás] → [P5 Grabación] ─(fin)─► [P6 Resultado] ─► [P7 Vueltas] (solo en Track)
                                      │                                                    └─► [P13 Notas] / [P14 Exportar]
                                      ├─► [P9 Historial] → [P6 Resultado] → [P8 Comparación]
                                      ├─► [P10 Garaje] → [P11 Ficha de moto]
                                      └─► [P16 Ajustes]
```
❓ No se conocen la estructura real (pestañas o menú lateral) ni el orden de las pestañas.

---

## 3. Arquitectura técnica probable de la app original

| Aspecto | Conclusión | Evidencia |
|---|---|---|
| Plataformas | Android e iOS. iOS tiene una variante para EE. UU. de otra entidad legal (Pirelli Tire LLC) | ✅ |
| Backend con cuentas | Sí: registro obligatorio, “recuperar sesiones” y una descarga de sesiones desde el servidor (“intenta descargar 12 sesiones”) | ✅ F3 + 🟡 reseña |
| Sincronización en la nube | Las sesiones se suben y luego se descargan; la sincronización falla en algunos casos | 🟡 reseñas |
| Mapas en Android | Google Maps en alguna versión (un usuario echa en falta su capa de relieve) | 🟡 reseña |
| Fuentes de los datos | GPS para posición, velocidad y altitud; acelerómetro y giroscopio para las aceleraciones X/Y/Z y la inclinación. Pirelli advierte que el acelerómetro no distingue el movimiento del teléfono del de la moto | ✅ F3 (sensores); 🟡 fusión exacta |
| Cálculo de la inclinación | Desconocido. En 2011 hacía falta un iPhone 4, el primer iPhone con giroscopio, y la prensa de 2011 decía que se extrapola a partir de fuerzas G. Según un resumen de buscador, el desarrollador respondió que la app “usa satélites” (no verificado) | 🟡 |
| Frecuencia de muestreo | Unos 1 Hz, según un usuario | 🟡 reseña |
| Clima | API meteorológica externa, consultada por posición y hora | 🟡 |
| Asistente de voz | Integración con Siri en iOS (App Intents o SiriKit) | ✅ función; 🟡 API concreta |
| Datos declarados en Android | Puede recoger ubicación, datos personales y otras 2 categorías; no comparte datos con terceros; cifrado en tránsito; permite pedir el borrado | ✅ F1 (declaración del desarrollador) |
| Permisos Android | No obtenidos: la ficha web no los mostraba en la vista consultada | ❓ |
| Analítica y anuncios | iOS declara datos de uso y diagnóstico; Android indica anuncios. No se sabe qué SDK usan | ✅ declaraciones; ❓ SDK |
| Tecnología del cliente (nativo, Flutter, RN…) | **Desconocida**. Solo se sabría inspeccionando el binario, cosa que se ha descartado (sección 0) | ❓ |

**Conclusión:** la app es un registrador de datos (*data-logger*) con cuentas y sincronización. Su punto débil, según los usuarios, es la **calidad de los datos**: sin filtrado de valores atípicos, con 1 Hz y con sesiones perdidas. Su punto fuerte es la marca y la sencillez de uso.

---

## 4. Recursos que podemos reutilizar legalmente

### 4.1 Ideas y funciones (no protegidas por derechos de autor)

Se pueden reimplementar desde cero las ideas funcionales: los modos Road y Track, la cuenta atrás, la pantalla oculta durante la marcha, las vueltas con parciales, el garaje con neumáticos, la exportación GPX/KML/CSV y el clima automático. Lo que protege el derecho de autor es la **expresión**: código, gráficos, textos, diseño visual y marca. **No** se copiarán textos de las fichas, ni la disposición visual exacta, ni iconografía.

### 4.2 Bibliotecas y servicios candidatos

> Las licencias indicadas son las conocidas a fecha de redacción. **Cada una se verificará en su repositorio oficial al incorporarla** y se registrará en `THIRD_PARTY_LICENSES.md`.

| Componente | Uso | Licencia | Observaciones |
|---|---|---|---|
| React Native / Expo SDK | App móvil | MIT | |
| React Navigation | Navegación | MIT | |
| Zustand, TanStack Query | Estado y caché de la API | MIT | |
| op-sqlite o expo-sqlite | Base de datos local | MIT | Primero en local (*offline-first*) |
| react-native-reanimated, react-native-gesture-handler | Animaciones | MIT | |
| @shopify/react-native-skia + victory-native (XL) | Gráficas de telemetría con buen rendimiento | MIT | |
| @rnmapbox/maps | Mapas Mapbox | MIT (la envoltura) | **El SDK de Mapbox es propietario**: exige token y aceptar sus términos, y tiene coste por uso |
| react-native-maps | Mapas Google (alternativa) | MIT | Google Maps SDK con términos propios y una cuota gratuita |
| FusedLocationProvider + SensorManager (Android) | GPS y sensores **nativos** | API de Android / Google Play Services | Se usarán desde un **módulo Kotlin propio** |
| ⚠️ react-native-background-geolocation (Transistorsoft) | — | **Licencia comercial de pago** para builds de lanzamiento en Android | **Se descarta** y se sustituye por el módulo nativo propio |
| Spring Boot 3, Spring Security, Spring Data JPA | Backend | Apache 2.0 | |
| Spring Modulith | Monolito modular | Apache 2.0 | |
| JJWT o Nimbus JOSE+JWT | JWT | Apache 2.0 | |
| Flyway (Community) | Migraciones | Apache 2.0 | |
| PostgreSQL | Base de datos | PostgreSQL License (tipo BSD) | |
| PostGIS | Geometrías y consultas espaciales | GPL-2.0 | Se usa como servicio de servidor; no se distribuye con la app |
| Testcontainers, JUnit 5, Mockito | Pruebas | MIT / EPL-2.0 / MIT | |
| OpenStreetMap | Trazados de circuitos y rutas | **ODbL** | Exige atribución; las bases derivadas tienen obligación de compartir igual (*share-alike*) |
| Open-Meteo | Clima histórico y actual | Datos CC BY 4.0 | **El uso comercial requiere plan de pago**; revisarlo antes del lanzamiento |
| Inter, Barlow, Rajdhani (Google Fonts) | Tipografía | SIL OFL 1.1 | |
| Lucide / Material Symbols | Iconos | ISC / Apache 2.0 | |

### 4.3 APIs oficiales y documentación pública

- La documentación de Android sobre servicios en primer plano de tipo `location`, `ACCESS_BACKGROUND_LOCATION`, la política de ubicación en segundo plano de Google Play y la declaración de “Seguridad de los datos”.
- La documentación de Mapbox o Google Maps Platform.
- Los formatos abiertos GPX 1.1 (esquema público de Topografix) y KML (estándar OGC).

---

## 5. Recursos que requieren autorización (separados; NO se usarán)

| Recurso | Titular | Motivo |
|---|---|---|
| Marcas **Pirelli**, **DIABLO™**, “Super Biker”, logotipos y el diseño del neumático | Pirelli & C. S.p.A. | Marcas registradas. Además, “Diablo” es marca de terceros en el sector de los videojuegos. **Nuestro nombre no debe contener “Diablo” ni “Super Biker”** |
| Icono, capturas, ilustraciones y silueta de moto de la app | Pirelli | Derechos de autor |
| Textos de las fichas de tienda y artículos | Pirelli | Derechos de autor |
| Código y binario (APK/IPA) | Pirelli | Derechos de autor y EULA; no se decompilará |
| Trazados y líneas de meta de circuitos propios de la app | Pirelli / proveedores | Base de datos protegida. Los crearemos a partir de OSM y de mediciones propias |
| Datos de los servidores de Pirelli | Pirelli y sus usuarios | Privados |
| Nombres y logotipos de circuitos y del WorldSBK | Sus titulares | Se pueden usar nombres geográficos de forma descriptiva; **no** sus logotipos |

**Si en algún momento se quiere usar algo de esta lista, primero hay que pedir autorización escrita al titular y que tú lo apruebes.**

---

## 6. Funcionalidades que podemos mejorar

### 6.1 Qué se puede medir y qué no (sin exagerar)

| Magnitud | Teléfono solo | Calidad realista | Hardware externo para nivel profesional |
|---|---|---|---|
| Posición y trazado | ✅ GNSS del teléfono, 1 Hz (algunos equipos más) | Error típico de 3 a 10 m; peor en ciudad y bajo árboles | Receptor GNSS de 10–25 Hz por Bluetooth (con RTK si se quiere precisión de centímetros) |
| Velocidad | ✅ Doppler GNSS | Buena en tramos estables; picos falsos sin filtrar | Receptor de alta frecuencia o sensor de rueda |
| Distancia y duración | ✅ | Buena tras filtrar | — |
| Altitud | ✅ GNSS y barómetro si lo hay | GNSS: ±10–20 m; barómetro: buena relativa | — |
| Aceleración longitudinal y lateral | ✅ Acelerómetro, más la derivada de la velocidad GNSS | Aceptable **solo con soporte rígido** y filtrado | IMU montada en el chasis |
| **Inclinación** | 🟡 **Estimación**: giroscopio + velocidad GNSS (≈ atan(v·ω/g)) con fusión de sensores | Orientativa, del orden de ±3–5° con soporte rígido | IMU dedicada calibrada en el chasis |
| Tiempo por vuelta | 🟡 Cruce de línea interpolado sobre GNSS de 1 Hz | Décimas de segundo, **no centésimas** | GNSS de 10–25 Hz o transpondedor o baliza infrarroja |
| Tiempos parciales y sectores | 🟡 Igual que por vuelta | Igual que por vuelta | Igual que por vuelta |
| RPM, marcha, acelerador, freno | ❌ | — | Interfaz OBD-II o CAN (depende de la moto) |
| Recorrido de suspensiones | ❌ | — | Potenciómetros lineales |
| Temperatura y presión de neumáticos | ❌ (solo registro manual) | — | Sensores TPMS por BLE o pirómetro |

**Regla de producto:** toda magnitud estimada se mostrará con la etiqueta **“estimado”** y con su incertidumbre. Ningún valor del teléfono se presentará como medición profesional.

### 6.2 Mejoras frente a la app original

| Área | Problema observado (sección 1.4) | Nuestra mejora |
|---|---|---|
| Integridad de datos | Sesiones perdidas o no guardadas | Base local primero: escritura por lotes en SQLite con WAL, puntos de control cada pocos segundos, recuperación tras un cierre inesperado y subida idempotente por partes |
| Calidad de los datos | Picos de 160 km/h y “239 mph” | Rechazo de muestras con precisión baja, filtro de Kalman, límites físicos de aceleración e indicadores de calidad por sesión |
| Muestreo | 1 Hz | Pedir la máxima frecuencia disponible y registrar sensores a 50–100 Hz; admitir un GNSS externo por BLE (fase posterior) |
| Inclinación | Valores irreales (81°) y máximos L/R en el mismo punto | Fusión de giroscopio y GNSS, asistente de calibración del soporte y marcado del punto exacto de cada máximo |
| Análisis | Gráfica básica | Cursor sincronizado entre mapa y gráficas, ruta coloreada por velocidad o inclinación, zoom por curva y modo horizontal |
| Circuitos | Solo circuitos “compatibles” | Línea de meta y sectores **definidos por el usuario**, vuelta ideal, delta entre vueltas y comparación superpuesta |
| Gestión | No se pueden borrar sesiones; “atrás” roto | CRUD completo, navegación coherente y pruebas de los flujos de navegación |
| Mapas | Falta el relieve | Estilos oscuro, satélite y relieve; mapas sin conexión (Mapbox) |
| Garaje | Solo motos y neumáticos | Mantenimiento, repuestos, recordatorios por km o fecha, fotos y registro de presiones |
| Comunidad | No existe | Perfiles, rutas compartidas, descubrimiento, favoritas, publicaciones, comentarios y grupos, con moderación |
| Seguridad | Pantalla oculta (bien) | Modo de conducción, aviso de emergencia **opcional** con contactos elegidos y **zonas de privacidad** para ocultar inicio y fin cerca de casa |
| Privacidad | — | Sin anuncios en la primera versión, recogida mínima de datos, exportación y borrado de la cuenta |

---

## 7. Arquitectura propuesta para nuestra aplicación

### 7.1 Vista general

```
┌──────────────────────── App móvil (React Native + TypeScript) ────────────────────────┐
│  UI (pantallas por módulo) ─ Navegación ─ Estado (Zustand) ─ Caché API (TanStack Query)│
│  Módulos: auth · tracking · telemetry · garage · circuits · community · safety        │
│  Persistencia local: SQLite (sesiones, muestras, cola de sincronización)               │
│  ┌──────────── Módulo nativo Kotlin "RideRecorder" ────────────┐                       │
│  │ Foreground Service (type=location) · FusedLocationProvider  │                       │
│  │ SensorManager (giroscopio/acelerómetro 50–100 Hz)           │                       │
│  │ Escritura por lotes en SQLite · sobrevive al cierre de la UI│                       │
│  └─────────────────────────────────────────────────────────────┘                       │
└───────────────────────────────┬───────────────────────────────────────────────────────┘
                                │ HTTPS · REST/JSON · JWT (access + refresh)
┌───────────────────────────────▼───────────────────────────────────────────────────────┐
│ Backend Spring Boot 4.x · Java 25 LTS · monolito modular (Spring Modulith)            │
│ identity · riders · garage · rides · telemetry · circuits · community                 │
│ notifications · media │ OpenAPI 3 · Bean Validation · RFC 9457 · rate limit           │
└───────┬───────────────────────────────┬───────────────────────────────┬──────────────┘
        │                               │                               │
  PostgreSQL + PostGIS           Almacén de objetos S3-compatible   Proveedores externos
  (datos de negocio, geometrías, (fotos, telemetría completa         (mapas, clima,
   resúmenes)                     comprimida)                         notificaciones push)
```

> Las versiones exactas (Spring Boot, Java, PostgreSQL, React Native/Expo) se verificarán y fijarán en la Fase 2.

### 7.2 Decisiones clave

| Decisión | Propuesta | Motivo |
|---|---|---|
| Base de la app | **Expo (SDK actual) con builds de desarrollo y `prebuild`** + Expo Modules API para el módulo Kotlin | Es React Native con TypeScript, como se exige; ofrece acceso nativo completo y menos fricción de compilación |
| Grabación GPS | **Módulo nativo propio en Kotlin** con servicio en primer plano | Fiabilidad en segundo plano y control de la frecuencia; evita la licencia comercial de Transistorsoft |
| Datos locales | La base de datos del teléfono es la fuente de verdad durante la grabación | Ninguna sesión depende de la red |
| Sincronización | Al terminar, la sesión se sube por partes; un `Idempotency-Key` evita duplicados; reintentos con espera creciente | Corrige el principal defecto observado |
| Telemetría en servidor | Resumen y vueltas en tablas, trazado simplificado en PostGIS (`LINESTRING`) y **serie completa en un fichero binario comprimido** en el almacén de objetos | Evita millones de filas por sesión |
| Mapas | **Mapbox** (estilo oscuro propio y mapas sin conexión); Google Maps como alternativa | Mejor personalización y modo sin conexión; hay que valorar el coste |
| Autenticación | Token de acceso JWT firmado con RS256 que dura 15 minutos, y token de renovación **opaco, rotatorio y guardado como hash** en BD, con detección de reutilización. Contraseñas con Argon2id o BCrypt. En el teléfono, almacenamiento seguro (Keystore) | Estándar seguro con revocación |
| Backend | Monolito modular con límites explícitos | Más simple de operar que microservicios; se puede dividir más adelante |
| API | REST versionada (`/api/v1`), OpenAPI como contrato y cliente TypeScript generado | Contrato único entre equipos |
| Privacidad | Zonas de privacidad, visibilidad por recorrido (privado, seguidores, público), exportación y borrado de cuenta | Cumplir la normativa aplicable (por ejemplo, la Ley 1581 de 2012 si se opera en Colombia, o el RGPD en la UE) |
| Observabilidad | Spring Actuator + Micrometer y registros estructurados; en la app, informes de fallos con un proveedor que se elegirá por licencia | Preparación para producción |

### 7.3 Modelo de dominio inicial (resumen)

`User` · `RiderProfile` · `Motorcycle` (marca, modelo, año, especificaciones, fotos) · `TireSet` · `MaintenanceRecord` · `Part` · `MaintenanceReminder` · `Ride` (modo ROAD/TRACK, moto, inicio y fin, visibilidad, calidad) · `RideSummary` · `RideTrack` (geometría) · `TelemetryBlob` (referencia a almacén) · `Circuit` (línea de meta y sectores como geometrías) · `TrackSession` · `Lap` · `Split` · `Route` (compartida o descubierta) · `Favorite` · `Post` · `Comment` · `Group` · `GroupMembership` · `EmergencyContact` · `PrivacyZone`.

### 7.4 Permisos Android previstos

`ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION` (solo si de verdad hace falta: con un servicio en primer plano iniciado por el usuario suele bastar el permiso en primer plano), `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `POST_NOTIFICATIONS`, `HIGH_SAMPLING_RATE_SENSORS` (para más de 200 Hz; probablemente no se necesita) y, en una fase posterior, `BLUETOOTH_CONNECT/SCAN` para el GNSS externo. Habrá que preparar la declaración de ubicación en segundo plano para Google Play.

---

## 8. Plan de desarrollo por etapas

Cada fase termina con su documentación, sus pruebas y **tu aprobación** antes de pasar a la siguiente.

| Fase | Alcance | Entregables | Criterio de salida |
|---|---|---|---|
| **1. Investigación** | Este informe | `docs/fase-1/INFORME-INVESTIGACION.md` | Aprobación del informe y de las decisiones abiertas (abajo) |
| **1b. Observación directa** (recomendada) | Usar la app original en un dispositivo propio, sin decompilar ni interceptar tráfico | Inventario de pantallas confirmado, lista de permisos y notas de experiencia de uso | Las ❓ de las secciones 1–3 quedan resueltas o descartadas |
| **2. Análisis funcional y arquitectura** | Requisitos por módulo, casos de uso, modelo de datos, contrato OpenAPI v0, modelo de amenazas (STRIDE) y decisiones de arquitectura (ADR) | `docs/fase-2/*`, `openapi.yaml`, diagrama de entidades | Alcance del MVP congelado |
| **3. Diseño de UI y prototipo** | Identidad de marca original (nombre, logotipo, paleta oscura, tipografía), sistema de diseño y prototipo navegable | Guía de marca, tokens de diseño y prototipo | Revisión de usabilidad y aprobación |
| **4. Backend** | identity (JWT), riders, garage, rides, telemetry, circuits; Flyway; Testcontainers | Servicio con OpenAPI publicada y CI | Pruebas de integración en verde, cobertura acordada y análisis de dependencias sin vulnerabilidades críticas |
| **5. App móvil** | Estructura del proyecto, auth, garaje, historial, ajustes y sistema de diseño | APK de desarrollo | Flujos sin botones inactivos y pruebas de componentes y E2E (Maestro o Detox) |
| **6. GPS, mapas y estadísticas** | Módulo Kotlin de grabación, filtrado, resúmenes, gráficas, vueltas y parciales, exportación GPX/KML/CSV | Grabación real en carretera y en circuito | **Pruebas de campo documentadas con datos reales**, comparadas con una referencia (por ejemplo, un GNSS externo) |
| **7. Pruebas funcionales y de seguridad** | OWASP MASVS/ASVS, pentest básico, pruebas de batería y de cierres inesperados | Informe de pruebas con resultados reales | Sin hallazgos críticos ni altos abiertos |
| **8. Producción** | Rendimiento, infraestructura (contenedores, BD gestionada), copias de seguridad, monitorización, ficha de Play y declaración de seguridad de datos | Release candidate y manual de operación | Lista de lanzamiento completada |
| **Posterior al MVP** | Comunidad (perfiles, publicaciones, grupos), descubrimiento de rutas, aviso de emergencia, GNSS externo por BLE, versión iOS | — | — |

**Propuesta de MVP:** grabación de recorridos fiable, resultados con telemetría estimada correctamente etiquetada, historial, garaje con mantenimiento y circuitos con línea de meta definida por el usuario. La comunidad y el aviso de emergencia quedan para después, porque requieren moderación, legalidad y pruebas propias. **No se elimina ninguna función de la lista; solo se ordena.**

---

## 9. Decisiones abiertas para tu aprobación

1. **Nombre y marca** del producto (sin “Diablo” ni “Super Biker”).
2. **Proveedor de mapas:** Mapbox (recomendado) o Google Maps.
3. **Expo con módulos nativos** (recomendado) o React Native CLI puro.
4. **Alcance del MVP:** ¿confirmas que la comunidad queda para después del MVP?
5. **Plataformas:** ¿solo Android al principio y iOS después?
6. ¿Hacemos la **Fase 1b** (observación directa de la app original en tu dispositivo)?
7. **Mercado inicial y normativa** de protección de datos aplicable (por ejemplo, Colombia o la UE).

---

## Fuentes

- Google Play: https://play.google.com/store/apps/details?id=it.pirelli.diablosuperbiker
- App Store (EE. UU.): https://apps.apple.com/us/app/diablo-super-biker-us/id465035123
- Pirelli, “DIABLO™ Super Biker, Pirelli's biker App, has been restyled” (13-12-2022): https://www.pirelli.com/global/en-ww/road/motorcycles/tips/diablo-super-biker-pirellis-biker-app-has-been-restyled-59003/
- Pirelli Press, “New Features for Diablo Super Biker application” (10-09-2012): https://press.pirelli.com/new-features-for-diablo-super-biker-application/
- Solo se leyeron fragmentos de buscador: RideApart (https://www.rideapart.com/news/257363/), Visordown (https://visordown.com/reviews/product/iphone-app-pirelli-data-logger), Bikesales (https://www.bikesales.com.au/editorial/details/pirelli-riding-app-hits-android-29919/), Pirelli Press 2011 (https://press.pirelli.com/pirelli-releases-diablo-super-biker-iphone-app-to-record-your-riding-performance/)
