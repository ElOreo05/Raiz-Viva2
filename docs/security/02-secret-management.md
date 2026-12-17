# Gestión de secretos

Variables conocidas: NODE_ENV, HOST, PORT, MONGODB_URI, OLLAMA_API_URL, CF_ACCESS_CLIENT_ID y CF_ACCESS_CLIENT_SECRET. Mantener valores reales exclusivamente en configuración privada; .env.example contiene nombres y valores vacíos o ejemplos inequívocamente ficticios. No compartir .env por Git ni capturas.

Cada desarrollador debe disponer de credenciales separadas, con permisos mínimos y vencimiento adecuado. Rotar y revocar ante exposición. Verificar que .env no esté rastreado:

```bash
git check-ignore -v .env
git ls-files .env
git ls-files .env.example
```

El segundo comando debe estar vacío. El tercero debe listar la plantilla. .gitignore no elimina secretos ya registrados. Respaldar secretos fuera de Git con acceso restringido y cifrado.
