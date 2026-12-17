# DEP03 — Acceso de evaluación con invitaciones

Estado: módulo candidato, pruebas unitarias locales aprobadas. No se ha instalado en la Raspberry Pi ni publicado. No sustituye ninguna política de Cloudflare del equipo.

## Objetivo

Una dirección HTTPS distinta (propuesta: raizviva-demo.amkiwi.com), con una instancia de Node independiente (puerto loopback propuesto 3101), una base MongoDB exclusiva raizviva_demo y cuentas ficticias. El docente presenta un código individual y obtiene una sesión de hasta 60 minutos, sin registrar su correo personal. El código se consume en el proceso actual. Vivian y las publicaciones mantienen las validaciones del backend, y la puerta bloquea operaciones PUT, PATCH y DELETE y POST no reconocidos. El código no otorga un rol de administrador, vendedor ni una identidad verificada.

## Archivos

- src/middlewares/demo-invitacion.middleware.js: puerta Express.
- tests/demo-invitacion.test.cjs: pruebas con objetos de petición/respuesta simulados.
- scripts/generar-invitaciones.cjs: genera códigos criptográficos y hashes, sin archivos de secretos.

## Pruebas sin instalar dependencias

Desde la raíz del paquete:

    node --test tests/demo-invitacion.test.cjs

No requiere conexión a Atlas, Ollama ni Cloudflare.

## Prerrequisitos antes de publicar

1. Verificar que la rama y el directorio de trabajo del proyecto actual están limpios. Crear otra rama y otro worktree partiendo del commit que realmente funciona. No sobrescribir server.js ni env.js con los de ZIP anteriores.
2. El propietario de Atlas crea raizviva_demo y un usuario de base de datos distinto con readWrite exclusivamente sobre raizviva_demo. Crear las colecciones usadas por la versión actual y los índices requeridos; preparar contenido y cuentas ficticias. No duplicar cuentas personales, contraseñas ni documentos de usuarios. Usar cuentas de prueba con direcciones ficticias del dominio example.test si el validador las acepta. El código de invitación no requiere una cuenta; las funcionalidades que ya exigen sesión siguen exigiendo autenticación. No crear cuentas de administrador para la evaluación.
3. Ajustar el cargador de entorno de la rama de demo para exigir explícitamente la base aislada, puerto diferente, loopback y el nuevo origen HTTPS. El archivo .env.development es local, no se sube a Git. Generar un SESSION_SECRET independiente. Los chequeos de roles MongoDB en iniciar() deben aceptar exactamente readWrite sobre raizviva_demo en esta instancia, nunca una cuenta global. Se debe mantener el rechazo de una base distinta a la autorizada.
4. Integrar las variables DEMO_INVITACION_HASHES y DEMO_INVITACION_VENCE en el cargador (devuelve una configuración congelada). Fallar el arranque si falta una de ellas o si se intenta activar esta puerta con la base del equipo. Asegurar que las rutas, los formularios y los archivos estáticos estén detrás de la puerta. No usar una condición que permita arrancar una demo abierta si falta configuración.

### Inserción de la puerta (referencia; no aplicar a ciegas)

Importar el módulo en server.js:

    const { crearPuertaDocentes } = require('./src/middlewares/demo-invitacion.middleware');

Inmediatamente después de la validación HTTPS/Host y Helmet, pero **antes** de app.use('/api', ...), express.json y express.static:

    app.use(crearPuertaDocentes({
      origen: config.APP_ORIGIN,
      hashes: config.DEMO_INVITACION_HASHES,
      vence: config.DEMO_INVITACION_VENCE,
      parseForm: express.urlencoded({ extended: false, limit: '1kb', parameterLimit: 2 })
    }));

En la rama aislada, la puerta debe ser obligatoria. Mantener el middleware de sesiones de Raíz Viva, sus validaciones de origen, permisos y límites. No habilitar CORS global. Comprobar que la versión actual usa las mismas rutas POST que se allowlistean en el módulo; si hay rutas diferentes, revisarlas, no ampliar indiscriminadamente. Comprobar que ninguna ruta GET modifica datos. Bloquear alta de cuentas con datos personales en el entorno demo, idealmente limitar el registro a example.test.

5. Generar los códigos localmente en la instancia de demo (ejemplo: cuatro códigos, vigencia total de 120 minutos):

    node scripts/generar-invitaciones.cjs 4 120

Guardar exclusivamente las dos variables de hashes/vencimiento en el .env.development ignorado por Git. Entregar únicamente un código por docente de forma privada. No hacer capturas de códigos, URI ni SESSION_SECRET. Si se reinicia Node, generar nuevos códigos (los anteriores ya no deben considerarse consumidos permanentemente). Los códigos actuales existen solo como hashes en la configuración.

6. Probar de manera privada: sin cookie no debe llegar a ninguna ruta estática ni API; códigos erróneos deben fallar, sesión debe expirar en una hora o al vencer la demo; el mismo código no debe funcionar dos veces dentro del mismo proceso; verificar permisos de usuario, vendedor, comentarios y Vivian con cuentas ficticias. Añadir un control de salida que envíe POST /salir-demo desde el mismo origen, o cerrar por vencimiento. El cierre invalida el token de invitación del lado servidor, pero no destruye el documento de sesión de la aplicación; por ello debe utilizarse también el cierre de sesión de Raíz Viva si estaba autenticado.
7. Solo después de estas pruebas, configurar el nuevo hostname en Cloudflare Tunnel hacia el puerto privado de la segunda instancia. La puerta de invitación debe seguir siendo obligatoria en el origen. No tocar las políticas vigentes de SSH, WARP, Ollama ni la aplicación del equipo. No cachear la página de demostración en Cloudflare; verificar desde una ventana privada y datos móviles antes de entregar el enlace.
8. Al terminar: detener exclusivamente la instancia demo, retirar únicamente su ruta pública y revocar/eliminar las credenciales de Atlas de demo si ya no se necesitan. No borrar otros datos ni políticas.

## Limitaciones

Control de invitación temporal, no autenticación de personas ni sustituto de un sistema permanente de identidad. Las sesiones y el registro de códigos consumidos viven en memoria de un único proceso Node. Cualquier reinicio revoca sesiones pero puede reactivar códigos si se vuelve a cargar la misma configuración. Deben rotarse al reiniciar. El límite global de 30 intentos por minuto puede provocar denegación temporal de acceso bajo tráfico abusivo. El módulo no implementa protección distribuida, base de datos de invitaciones, auditoría persistente ni aprobación administrativa. Las pruebas son unitarias; aún se necesitan las de integración y HTTPS externa con el backend real. No modifica el modelo de moderación. Si falla la IA, se mantiene el comportamiento actual de no publicar sin evaluación.
