# Registro interno de incidente

Fecha de registro: diciembre de 2026. Se observaron credenciales en una plantilla de entorno de la rama de moderación. Commit de referencia: 12344f3. No se incluyen valores sensibles.

Auditoría predeterminada: 0 detecciones en 6 commits. Con reglas personalizadas: 2 detecciones en 6 commits. El commit estaba contenido en implement/backend local y remoto; no en la rama de refactorización en la última comprobación. No se ha demostrado acceso no autorizado.

Contención reportada: nuevo token Cloudflare, revocación del anterior y corrección de .env y .env.example. Pendiente confirmar rotación de usuario MongoDB, identificar detecciones por metadatos y sanear referencias afectadas de manera coordinada. No fusionar el historial contaminado. La eliminación de un secreto en un commit posterior no lo elimina de los anteriores. Copias y cachés pueden persistir; rotación es prioritaria.

Cierre: verificar credenciales revocadas, historial saneado, auditoría limpia, revisión de accesos y funcionamiento de servicios. Mantener este registro interno y no publicar detalles operativos innecesarios.
