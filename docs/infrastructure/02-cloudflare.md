# Cloudflare

Tunnel existente conecta servicios autorizados de Raspberry Pi. Vivian se protege mediante aplicación Access con política Service Auth y token de servicio. El backend envía encabezados de autenticación; el navegador no recibe credenciales. Se corrigió una configuración DNS del túnel. Se reportó rechazo de acceso anónimo y funcionamiento autenticado.

Token anterior revocado según el equipo. Mantener vencimiento, rotación y separación por desarrollador. Pendiente verificar acceso externo tras cambios recientes, restringir rutas de Ollama y evitar exposición directa por LAN. No documentar dominios privados, identificadores, secretos ni puertos administrativos específicos en documentación distribuida.
