# Cómo usar Trazada en cada dispositivo

| Dispositivo | Forma | ¿Graba con la pantalla apagada? | Estado |
|---|---|---|---|
| Computador | Navegador | No | Probado en el navegador integrado, con ubicación simulada |
| Teléfono o tableta | Web instalable (PWA) | No | Probado solo en tamaño de teléfono emulado; **falta un teléfono real** |
| Android | App instalada (APK) | Sí, por diseño | El código compila a JavaScript; **no se ha generado ni probado el APK** |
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

Necesaria para grabar con la pantalla apagada. No sirve Expo Go. Dos caminos:

**En la nube con EAS** (requiere una cuenta gratuita de Expo, que debes crear tú):

```powershell
npx eas-cli@latest login
```

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Al terminar entrega un enlace para descargar e instalar el APK.

**En este computador**, tras instalar Android Studio y conectar un teléfono con depuración USB:

```powershell
npx expo run:android
```

## 4. iPhone y iPad

Se necesita una cuenta de Apple Developer (de pago) para compilar con EAS, o un Mac con Xcode.

## 5. Antes de confiar en una grabación

Haz primero un trayecto corto con el teléfono bien sujeto y compara la distancia. En Android, desactiva el ahorro de batería para Trazada. No manipules el teléfono mientras conduces.
