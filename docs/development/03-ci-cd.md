# Integración continua

Workflow local .github/workflows/secret-scanning.yml: Secret Scanning, eventos push, pull_request y workflow_dispatch. Job Ubuntu, permisos contents: read, checkout con historial completo y sin persistir credenciales, instalación Gitleaks 8.30.1 y auditoría de HEAD con redacción y código de error 1.

Estado: commit local reportado; push y ejecución remota no confirmados. Verificar disponibilidad del paquete, resultado del job y permisos de repositorio. Pendiente fijar SHA de checkout y checksum del ejecutable, proteger cambios al workflow y exigir el check antes de integrar. La auditoría posterior al push no evita por sí misma la exposición inicial. No requiere credenciales de Atlas ni Vivian.
