# API de Trazada

Spring Boot 4.2 · Java 21 · PostgreSQL 16 o superior. Cuentas con JWT y sincronización.

## En este computador

Requiere JDK 21, Maven y PostgreSQL instalados. Desde Git Bash, en `backend/`:

```bash
./scripts/run-local.sh     # servidor en http://127.0.0.1:8080 con su propia base
./scripts/test-local.sh    # pruebas con una base temporal
```

Los guiones crean su propio PostgreSQL, solo accesible desde este computador y sin contraseña; no tocan las bases existentes. Si PostgreSQL está en otra ruta, usa `PG_BIN`.

En el perfil `dev` los **códigos de verificación aparecen en la consola** y las sesiones caducan al reiniciar.

Para conectar la app, en `mobile/`:

```powershell
$env:EXPO_PUBLIC_API_URL = "http://localhost:8080"; npm run build:web
```

```powershell
npm run serve:web
```

## API (prefijo `/api/v1`)

| Método y ruta | Uso |
|---|---|
| `POST /auth/register` · `/auth/verify-email` · `/auth/verify-email/resend` | Alta y verificación |
| `POST /auth/login` · `/auth/refresh` · `/auth/logout` | Sesión |
| `POST /auth/password/forgot` · `/auth/password/reset` | Contraseña |
| `GET` y `PATCH /me` · `POST /me/deletion` · `GET /me/export` | Cuenta y datos |
| `GET /sync/changes?since=&limit=` | Cambios desde un cursor |
| `POST /sync/changes` | Enviar cambios con `baseVersion`; responde `APPLIED` o `CONFLICT` |
| `PUT` y `GET /sync/rides/{id}/samples/{n}` | Posiciones por bloques de hasta 300 |

La autenticación sigue [`openapi.yaml`](../docs/fase-2/api/openapi.yaml); la sincronización, el [ADR-016](../docs/fase-2/04-DECISIONES.md).

## Configuración para un servidor real

| Variable | Contenido |
|---|---|
| `SBKR_DB_URL`, `SBKR_DB_USER`, `SBKR_DB_PASSWORD` | Base de datos |
| `SBKR_JWT_PRIVATE_KEY_FILE` | Clave RSA de 2048 bits o más, PKCS#8 PEM. **Nunca en el repositorio** |
| `SBKR_CORS_ORIGINS` | Orígenes web permitidos, separados por comas |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `SBKR_MAIL_FROM` | Correo SMTP |

Sin clave ni SMTP el servidor **no arranca**: es intencionado.

## Antes de producción

- Publicarlo solo tras HTTPS. Detrás de un proxy hay que configurar las cabeceras reenviadas (`server.forward-headers-strategy`), o el límite por IP verá la del proxy.
- El límite de intentos vive en memoria: sirve para una sola instancia.
- Limpieza periódica de tokens caducados, copias de seguridad y monitorización.
- Revisión legal del tratamiento de ubicaciones.
