# Raspberry Pi

Inventario reportado: Raspberry Pi 5, 8 GB RAM, Debian 12 arm64, NVMe. Ollama y cloudflared activos mediante systemd. Docker aloja MongoDB, Uptime Kuma y Plex; existe un servicio PM2 de otro proyecto.

Node 24.24.0 instalado mediante NVM 0.40.3 para el usuario, sin sustituir Node 20.20.2 del sistema. npm 11.21.3 en Node 24. Servicios existentes continuaron activos tras la instalación. Migración del servicio antiguo a Node soportado pendiente.

Comprobaciones de solo lectura:

```bash
node -v
npm -v
systemctl is-active ollama cloudflared
free -h
df -h
```

Pendientes: revisar exposición LAN de MongoDB y Ollama, separar recursos de servicios, monitoreo, respaldos y pruebas de carga. No modificar servicios ajenos sin plan de reversión.
