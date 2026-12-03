---
name: cerrar-sesion
description: Cierra la sesión de trabajo guardando todo en el repo (git commit y push). Usar solo cuando el usuario diga "cerrar sesión", "cerrá sesión" o /cerrar-sesion.
---

# Cerrar sesión

Invocar esta skill autoriza el commit y el push a la rama actual, incluida `main`.

1. Ejecutar `git status -sb` y revisar el diff y los archivos nuevos.
2. Si hay posibles secretos (`.env`, credenciales, claves), parar y avisar antes de agregar nada.
3. Si no hay cambios ni commits sin subir, avisar y terminar. Si solo hay commits sin subir, ir al paso 6.
4. Ejecutar `git add -A` y revisar con `git status` lo que se va a guardar.
5. Hacer el commit con un mensaje corto en español que describa los cambios reales. No saltear hooks.
6. Ejecutar `git push -u origin HEAD`.
7. Si el push es rechazado porque el remoto tiene cambios nuevos, hacer `git pull --rebase` y reintentar una vez. Si hay conflictos, parar y preguntar. Nunca usar `--force`.
8. Confirmar con `git status -sb` e informar el commit, los archivos guardados y si el push salió bien.
