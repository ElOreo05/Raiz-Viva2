# Seguridad

Capas implementadas: separación public/storage, validación básica de imágenes, variables de entorno, exclusiones Git, Cloudflare Access para Vivian, Gitleaks y hook local. CI configurada localmente, pendiente de validar en remoto.

Riesgos pendientes: contraseñas en texto plano, ausencia de sesión y autorización robusta, rol recibido del cliente, CORS abierto, límites de solicitudes, acceso a endpoints administrativos de Ollama, exposición de servicios en LAN, historial con credenciales y archivos de usuario históricos.

Argon2id propuesto: 19456 KiB, 2 pasadas, paralelismo 1, salt aleatorio de 16 bytes y etiqueta de 32 bytes. Prueba nativa asíncrona en Pi: hash 53.68 ms y verificación 44.85 ms; contraseña incorrecta rechazada. No representa rendimiento bajo carga ni implementación en producción. Pendientes formato versionado, límites de entrada, concurrencia y migración.
