---
name: abrir-sesion
description: Abre la sesión de trabajo trayendo los últimos cambios del repo (git pull). Usar cuando el usuario diga "abrir sesión", "abrí sesión" o /abrir-sesion.
---

# Abrir sesión

1. Ejecutar `git status -sb` y `git ls-remote --heads origin`.
2. Si el remoto no tiene ramas, avisar que está vacío y terminar.
3. Si hay cambios locales sin guardar, avisar. No descartarlos ni hacer stash sin permiso.
4. Ejecutar `git pull --ff-only`. Si la rama no tiene upstream, usar `git pull --ff-only origin <rama>`.
5. Si el pull falla, mostrar el error, explicar la causa y preguntar cómo seguir. No forzar nada.
6. Resumir en pocas líneas: rama actual, qué commits llegaron y si hay cambios locales pendientes.
