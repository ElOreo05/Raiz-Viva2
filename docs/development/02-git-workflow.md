# Flujo Git

Ramas conocidas: main, refactor/project-structure, implement/backend, backup/pre-refactor y backup/pre-neuronal-net. Referencia de respaldo inicial: f7c6223; refactor etiquetado v0.1.0-refactor en 4dc6fbd. Bundle de respaldo reportado verificado. Git no respalda archivos ignorados, base de datos ni secretos.

```bash
git status
git fetch origin
git branch -vv
git log -5 --oneline
```

Trabajar en rama propia, preparar archivos explícitos, revisar diff sin divulgar secretos, ejecutar pruebas y abrir PR. Evitar push forzado salvo saneamiento autorizado y coordinado. No fusionar implement/backend mientras conserve el historial comprometido. Proteger main con revisión y checks requeridos si el plan y permisos lo permiten.
