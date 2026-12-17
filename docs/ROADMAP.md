# Plan de desarrollo

| Fase | Objetivo | Estado |
|---|---|---|
| INT.01.1 | Rotación de credenciales | Cloudflare reportado; MongoDB pendiente de confirmar |
| INT.01.2–4 | Exclusiones, Gitleaks y auditoría | Implementado; dos detecciones históricas |
| INT.01.5 | Saneamiento de historial | Pendiente |
| INT.01.6 | Hook local | Bloqueo verificado |
| INT.01.7 | GitHub Actions y protección de ramas | Workflow local; ejecución y reglas pendientes |
| INT.01.8 | Restringir Vivian | Pendiente |
| INT.01.9–10 | Auditar e integrar moderación | Pendiente |
| SEG.01 | Hash de contraseñas y migración | Prueba criptográfica realizada; aplicación pendiente |
| SEG.02 | Sesiones, roles y autorización | Pendiente |
| SEG.03 | Validación, CORS, límites y cabeceras | Parcial |
| ARQ.01 | Separar backend en MVC | Estructura creada; migración pendiente |
| IA.01 | Moderación y calidad de Vivian | Parcial |
| UI.01 | Rediseño frontend | Propuesto |
| DEP.01 | Despliegue, monitoreo y respaldos | Propuesto |

No integrar la rama comprometida hasta coordinar la rotación y el saneamiento. No usar datos reales de usuarios para pruebas sin autorización.
