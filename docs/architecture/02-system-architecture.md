# Arquitectura del sistema

```mermaid
flowchart LR
  U[Navegador] --> E[Express / Node.js]
  E --> M[MongoDB Atlas]
  E --> S[Almacenamiento de imágenes]
  E --> C[Cloudflare Access y Tunnel]
  C --> O[Ollama en Raspberry Pi]
  O --> V[Modelo Vivian]
```

Frontend HTML, CSS y JavaScript; backend Express 5, Mongoose 9 y CommonJS. Express sirve exclusivamente public/ y escucha en loopback en el entorno actual. Las imágenes de usuario se entregan mediante una ruta específica con validación de nombre y cabecera nosniff. Se limita la imagen JPEG a 2 MiB y se valida su firma básica; esto no sustituye una decodificación segura. Los archivos nuevos se crean sin sobrescribir existentes. En actualización se elimina el archivo anterior después del éxito de la operación de base de datos. Quedan pendientes limpieza de huérfanos, concurrencia y autorización. CORS y límite JSON requieren revisión.

Moderación neuronal: componente Python/Keras en rama separada, aún no integrado ni validado. Objetivo futuro: controladores, servicios, modelos y middleware independientes.
