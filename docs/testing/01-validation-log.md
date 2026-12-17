# Registro de validaciones

| Prueba | Resultado reportado |
|---|---|
| Sintaxis Node tras refactor | Correcta |
| Registro, login y publicación con imagen | Funcional |
| Imágenes de respaldo | Cuatro faltantes reportadas |
| Vivian local y backend | Funcional, con latencia y truncamiento |
| Acceso anónimo a Vivian | Rechazado |
| Node 24 y Argon2id en Pi | Correcto |
| Servicios existentes tras NVM | Activos |
| Gitleaks predeterminado | 0 detecciones, 6 commits |
| Gitleaks personalizado | 2 detecciones, 6 commits |
| Hook con credencial ficticia | 1 detección, commit bloqueado |
| Commit legítimo y workflow local | Reportado limpio |
| GitHub Actions remoto | Pendiente de confirmar |
| Rotación MongoDB, saneamiento, moderación | Pendientes |

No se ha ejecutado una auditoría integral de seguridad ni pruebas de carga. Registrar fecha, versión, evidencia sin secretos y resultado de futuras pruebas.
