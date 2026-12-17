# Vivian

Modelo editorial orientado a culturas de México, ejecutado en Ollama 0.40.11 sobre Raspberry Pi. Modelo reportado: Vivian:latest, base de aproximadamente 3.2B parámetros cuantizada Q4_K_M. Configuración observada: contexto 1024, máximo 150 tokens, temperatura 0.2.

Pruebas locales: 52.29 s con 150 tokens y corte por longitud; 24.98 s con 121 tokens y final normal. Integración backend /api/vivian y funciones de traducción/asistencia reportadas operativas. Se observaron respuestas inexactas y truncadas.

Diseño futuro: proxy con lista de rutas permitidas, modelo fijo, validación de entrada, límites de tamaño y concurrencia, timeout, cola y monitoreo. Ollama debe quedar accesible únicamente por las interfaces necesarias. Validar calidad cultural y evitar presentar resultados generados como hechos comprobados.
