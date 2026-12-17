# Base de datos

MongoDB Atlas mediante Mongoose y MONGODB_URI. El nombre efectivo de la base debe confirmarse mediante inspección autorizada de solo lectura. El modelo de usuarios actual usa esquema flexible y se reportó comparación directa de contraseñas. No se ha implementado aún el hash ni la migración de cuentas.

Plan: entorno de desarrollo separado con datos ficticios, usuario de privilegios mínimos, esquema explícito, correo normalizado e índice único, hash Argon2id, estrategia coordinada de restablecimiento o migración y exclusión de hashes en respuestas. La aplicación actual no debe considerarse lista para producción.

Herramientas Windows: mongosh 2.14.4 y Database Tools 100.20.1. No se ha confirmado ningún volcado de Atlas. Respaldos de base de datos requieren autorización, cifrado y control de acceso; no se guardan en Git.
