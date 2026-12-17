# Estructura del proyecto

```text
Raiz-Viva2/
  server.js
  package.json
  package-lock.json
  .env                 (privado)
  .env.example         (plantilla)
  .gitignore
  .gitattributes
  .gitleaks.toml
  .githooks/pre-commit
  .github/workflows/secret-scanning.yml
  public/
    index.html
    news.html
    assets/{css,js,images,audio,fonts}/
  src/{config,models,controllers,routes,services,middlewares,validators,utils}/
  storage/{uploads,logs}/
  tests/{unit,integration,manual}/
  docs/{architecture,security,requirements}/
```

Directorios adicionales de documentación son propuestos. Git no conserva directorios vacíos por sí solo. El backend continúa principalmente en server.js; la existencia de carpetas MVC no implica que la migración esté terminada. Los archivos de usuario se separaron de los recursos públicos y se excluyeron del índice Git. Se reportaron cuatro imágenes de respaldo faltantes.
