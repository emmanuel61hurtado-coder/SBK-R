# Cómo usar Trazada en cada dispositivo

| Dispositivo | Forma | ¿Graba con la pantalla apagada? | Estado |
|---|---|---|---|
| Computador | Navegador | No | Probado en el navegador integrado, con ubicación simulada |
| Teléfono o tableta | Web instalable (PWA) | No | Probado solo en tamaño de teléfono emulado; **falta un teléfono real** |
| Android | App instalada (APK) | Sí, por diseño | APK de prueba generado en GitHub; **sin instalar ni probar en un teléfono** |
| iPhone y iPad | App instalada | Sí, por diseño | El código compila a JavaScript; **no se ha generado ni probado** |

## 1. En este computador

Requiere Node 24. Desde la carpeta del repositorio:

```powershell
cd mobile
```

```powershell
npm ci
```

```powershell
npm run build:web
```

```powershell
npm run serve:web
```

Abre <http://localhost:8085>. Un computador sin GPS ofrece una ubicación aproximada: sirve para consultar y gestionar, no para grabar con precisión.

## 2. En cualquier teléfono, tableta o computador (web)

El navegador solo permite la ubicación en páginas **HTTPS** (o en `localhost`). Abrir la dirección del computador desde el teléfono por la red local no sirve para grabar. Hay que publicar la web:

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. **Actions → Publicar web → Run workflow**.
3. La dirección será `https://emmanuel61hurtado-coder.github.io/SBK-R/`.

Publicarla la hace accesible a cualquiera. Los datos de cada persona siguen guardándose solo en su navegador. El flujo de publicación **no se ha ejecutado todavía**.

Para instalarla:

- **Android (Chrome):** menú ⋮ → *Instalar aplicación* o *Añadir a pantalla de inicio*.
- **iPhone (Safari):** compartir → *Añadir a pantalla de inicio*.
- **Computador (Chrome o Edge):** icono de instalar en la barra de direcciones.

Después de la primera visita abre sin conexión. El mapa de fondo sí necesita red.

## 3. App de Android (APK)

Necesaria para grabar con la pantalla apagada. No sirve Expo Go.

### Descargar el APK de prueba

Primer APK: etiqueta `apk-1.0.0-1`, generado el 28-11-2026. **GitHub lo borra el 28-12-2026.**

1. En el teléfono, inicia sesión en GitHub desde el navegador.
2. Abre la [ejecución que lo generó](https://github.com/emmanuel61hurtado-coder/SBK-R/actions/runs/46110401038) y, en **Artifacts**, descarga `trazada-apk`.
3. Abre el ZIP descargado y toca `trazada-prueba.apk`.
4. Android pedirá permitir la instalación desde esa app. Concédelo solo para instalar y desactívalo después.

Huella SHA-256 del APK: `f034b73c3b4ea3269c6f96694754d83c4385d56ddc5b494f7e55f9accc139d97`.

Qué tener en cuenta:

- Es una versión **de prueba**, firmada con la clave de depuración: no sirve para Google Play.
- Funciona **solo en local**: la pantalla de cuenta indica que no hay servidor configurado.
- El repositorio es público: cualquier persona con cuenta de GitHub puede descargar el archivo.
- Incluye las arquitecturas `arm64-v8a` y `armeabi-v7a`; no está pensado para emuladores x86.
- La copia de seguridad de Android está desactivada. Antes de desinstalar, exporta tus datos desde Ajustes.

### Generar uno nuevo

En GitHub: **Actions → Generar APK → Run workflow**. También se genera al subir una etiqueta que empiece por `apk-`. La primera compilación tardó unos 18 minutos.

Para que se conecte a un servidor propio publicado con HTTPS, crea antes la variable `SBKR_API_URL` en **Settings → Secrets and variables → Actions → Variables**.

### Otras formas

En la nube con EAS (requiere una cuenta de Expo):

```powershell
npx eas-cli@latest build --platform android --profile preview
```

En este computador, tras instalar Android Studio y conectar un teléfono con depuración USB:

```powershell
npx expo run:android
```

## 4. iPhone y iPad

Se necesita una cuenta de Apple Developer (de pago) para compilar con EAS, o un Mac con Xcode.

## 5. Antes de confiar en una grabación

Haz primero un trayecto corto con el teléfono bien sujeto y compara la distancia. En Android, desactiva el ahorro de batería para Trazada. No manipules el teléfono mientras conduces.
