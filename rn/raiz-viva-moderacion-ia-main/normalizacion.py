
import re
import unicodedata

VERSION_NORMALIZACION = "2.0.0"
MAX_LONGITUD = 1000


def limpiar_texto(texto: str) -> str:
    if not isinstance(texto, str):
        raise TypeError("El texto debe ser una cadena.")

    if len(texto) > MAX_LONGITUD:
        raise ValueError("El texto supera la longitud permitida.")

    texto = unicodedata.normalize("NFKC", texto)
    texto = texto.casefold()

    texto = re.sub(r"[\u200b-\u200f\ufeff]", "", texto)

    texto = re.sub(
        r"[^a-záéíóúñü0-9\s]",
        " ",
        texto
    )

    texto = re.sub(r"(.)\1{2,}", r"\1\1", texto)
    texto = re.sub(r"\s+", " ", texto)

    return texto.strip()
