# Entorno de desarrollo

Windows con Git Bash/UCRT64. Node v26.13.1 y npm 11.20.0 reportados; se recomienda alinear el equipo con Node 24 LTS usado en Pi tras comprobar compatibilidad. Dependencias reportadas: Express 5.3, Mongoose 9.13, dotenv 18 y cors 2.8.6; consultar package-lock.json para versiones exactas.

```bash
npm ci
npm run check
npm start
```

Configurar .env privado desde la plantilla antes de arrancar. Usar base de desarrollo autorizada y credenciales individuales. Instalar Gitleaks y activar hook. Python y dependencias de moderación pendientes de revisión; no cargar modelos serializados de origen no validado.
