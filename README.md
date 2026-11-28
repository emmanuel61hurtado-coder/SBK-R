# SBK-R · Trazada

Aplicación propia para motociclistas: registro de recorridos, telemetría estimada, garaje digital y circuitos.
“SBK-R” es el nombre del repositorio; [Trazada](design/brand/MARCA.md) es la marca provisional.

> Proyecto independiente, sin relación ni respaldo de Pirelli. No contiene código, gráficos ni marcas de terceros.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Investigación | Aprobada — [informe](docs/fase-1/INFORME-INVESTIGACION.md) |
| 2 | Análisis funcional y arquitectura | Aprobada — [índice](docs/fase-2/README.md) |
| 3 | Diseño de interfaz | Marca y tokens hechos; el prototipo se sustituyó por la app |
| 4 | Backend | Cuentas y sincronización probadas en local; sin desplegar |
| 5 | App (web, Android, iOS) | Primera versión, con cuenta opcional |
| 6 | GPS, mapas y estadísticas | Programado; sin pruebas de campo |
| 7 | Pruebas funcionales y de seguridad | Pendiente |
| 8 | Preparación para producción | Pendiente |

## Probar la app

```powershell
cd mobile
npm ci
npm run build:web
npm run serve:web
```

Abre <http://localhost:8085>. Más detalles en [uso en cada dispositivo](docs/USO-EN-DISPOSITIVOS.md) y en el [estado de la versión 1.0](docs/ESTADO-1.0.md).

## Tecnologías

React Native con TypeScript (Expo), ubicación nativa, [Spring Boot con Java, PostgreSQL, JWT y API REST](backend/README.md). Pendiente: un proveedor de mapas para producción.

## Forma de trabajo

- Todo se integra en la rama `main`.
- Cada cambio es un commit con nombre descriptivo (`tipo(área): descripción`) y se sube a GitHub de inmediato.
- Nunca se suben secretos, claves ni trazas GPS reales: el repositorio es público.

## Licencia

Aún no se ha elegido una licencia. Mientras no exista un archivo `LICENSE`, se reservan todos los derechos.
