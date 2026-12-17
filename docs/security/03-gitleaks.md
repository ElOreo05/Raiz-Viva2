# Gitleaks y protección local

Versión instalada y reportada: 8.30.1. La configuración .gitleaks.toml extiende reglas oficiales y añade detección de URI MongoDB con credenciales y formatos de Cloudflare Access ID/Secret. No garantiza cobertura completa.

Instalación: usar distribución oficial de https://github.com/gitleaks/gitleaks/releases y verificar integridad. En Windows se puede instalar en C:/Tools/gitleaks y añadir al PATH. Activar en cada clon:

```bash
gitleaks version
git config --local core.hooksPath .githooks
git config --local --get core.hooksPath
sh -n .githooks/pre-commit
```

Auditoría local:

```bash
gitleaks git --config=.gitleaks.toml --redact=100 --log-opts="HEAD" .
gitleaks git --config=.gitleaks.toml --redact=100 --log-opts="--all" .
```

El hook analiza cambios preparados y bloquea si falta Gitleaks, detecta secretos o falla la herramienta. Prueba ficticia MongoDB: una detección y commit rechazado. La configuración local no se propaga automáticamente a otros clones; puede omitirse, por lo que CI y protección de ramas son necesarias. No compartir informes sin revisar su contenido.
