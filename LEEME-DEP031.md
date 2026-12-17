# DEP03.1 — Integración de invitaciones
Archivos adaptados a server.js y env.js enviados desde feature/docentes-demo, commit declarado f27f7dd. Reemplazar únicamente en dicha rama, nunca en security/https-demo.

1. Extraer el contenido de este directorio en la raíz de Raiz-Viva-docentes.
2. Correr: node --check server.js; node --check src/config/env.js; node --test tests/demo-invitacion.test.cjs tests/demo-env.test.cjs
3. Verificar git status --short y git diff --check. Asegurar que git check-ignore .env.demo devuelve .env.demo; si no, añadir explícitamente /.env.demo a .gitignore antes de crear el archivo. No subir .env.demo, códigos, URI, SESSION_SECRET ni salidas privadas.
4. Crear en Atlas una base exclusiva raizviva_demo con colecciones usuarios, publicaciones, productos y eventos, y usuario de base de datos readWrite exclusivamente sobre raizviva_demo. No copiar datos personales ni cuentas reales. El servidor crea los índices de sesión y correo.
5. En Raspberry Pi, utilizar worktree independiente y .env.demo a partir de demo.env.example. Generar SESSION_SECRET nuevo con node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))". No copiar secreto del equipo.
6. Generar invitaciones privadas al final: node scripts/generar-invitaciones.cjs 4 120. Copiar solo hashes y vencimiento en .env.demo, conservar códigos fuera de Git. Cada código funciona una vez por proceso; si se reinicia, rotar códigos. No pedir correos reales: usar cuentas ficticias @example.test para probar registro y login. Los roles siguen administrándose únicamente del lado servidor.
7. Arranque en la instancia aislada de la Pi: NODE_ENV=demo node server.js. La aplicación requiere archivo .env.demo, HTTPS, puerto 3101, origen https://raizviva-demo.amkiwi.com, base aislada y puerta obligatoria. Vivian usa Ollama local; no requiere token de Cloudflare.
8. Antes de configurar un nuevo hostname del túnel, probar localmente (sólo desde la Raspberry):
   curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: raizviva-demo.amkiwi.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:3101/api/publicaciones
   Debe dar 401. Cambiar /api/publicaciones por / debe dar 303 y por /acceso-docentes debe dar 200. Sin las cabeceras HTTPS/Host debe dar 403. Si falla, no publicar.
9. Después probar la nueva dirección desde un navegador con HTTPS, comprobar que todas las rutas exigen invitación, que Vivian funciona y que registro/login/comentar usan la base de demo. No modificar las políticas ni los hostnames existentes del equipo. Si la nueva dirección es interceptada por una política compartida, detenerse y revisar solamente esa nueva ruta.
10. Terminar quitando la ruta nueva y parando exclusivamente el proceso demo.

Limitaciones: los tests de configuración simulan lectura/parse de dotenv, y los de puerta simulan objetos Express. No se ha ejecutado el backend completo, ni MongoDB o Cloudflare reales. No modifica clasificador de moderación. No añadir usuarios admin en la demo. La puerta es temporal, no un sistema de identidad permanente; su almacenamiento es en memoria, los códigos se reactivan si se reinicia con los mismos hashes. No se puede garantizar puesta en marcha antes de la presentación.
