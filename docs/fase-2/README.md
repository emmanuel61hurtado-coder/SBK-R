# Fase 2 — Análisis funcional y arquitectura

**Estado:** aprobada el 27-11-2026, con Colombia como mercado inicial.

| Documento | Contenido |
|---|---|
| [01 Requisitos](01-REQUISITOS.md) | Supuestos, alcance del MVP y requisitos |
| [02 Casos de uso](02-CASOS-DE-USO.md) | Flujos, navegación y pantallas |
| [03 Arquitectura](03-ARQUITECTURA.md) | Componentes, mediciones, sincronización y autenticación |
| [04 Decisiones](04-DECISIONES.md) | Registro de decisiones (ADR) |
| [05 Modelo de datos](05-MODELO-DE-DATOS.md) | Tablas y retención |
| [API](api/openapi.yaml) | Contrato OpenAPI v0 |
| [06 Seguridad y privacidad](06-SEGURIDAD-Y-PRIVACIDAD.md) | Amenazas y obligaciones |
| [07 Pruebas y dependencias](07-PRUEBAS-Y-DEPENDENCIAS.md) | Plan de pruebas y siguientes fases |
| [Licencias](../LICENCIAS.md) | Registro de licencias |

## Cambios respecto a la Fase 1

- PostGIS se aplaza a la versión 1.1 ([ADR-007](04-DECISIONES.md)).
- Java 21 en lugar de una LTS posterior ([ADR-014](04-DECISIONES.md)).
- No se pide ubicación en segundo plano ([ADR-005](04-DECISIONES.md)).
- Versiones actualizadas tras consultar npm y Maven Central.

## Qué se verificó y qué no

- Comprobado: estructura del contrato OpenAPI con un script propio (28 rutas, 39 operaciones, referencias y parámetros de ruta correctos). No se pasó un validador oficial de OpenAPI.
- No comprobado: diagramas Mermaid renderizados, compatibilidad entre versiones y precios de proveedores. No hay código, por lo que no hay pruebas ejecutadas.

## Para aprobar

1. ¿Colombia como mercado inicial (S1)?
2. ¿Alcance del MVP correcto ([01, sección 2](01-REQUISITOS.md))?
3. ¿El repositorio debe seguir siendo público?
