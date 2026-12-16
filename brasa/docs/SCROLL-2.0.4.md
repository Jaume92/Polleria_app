# Buen Provecho 2.0.4 · Mantener posición al seleccionar productos

El editor reconstruía la pantalla tras cada pulsación y capturaba, pero no restablecía, el desplazamiento. Ahora conserva por separado el desplazamiento del catálogo, del ticket, del contenedor principal y de la página al añadir, restar o quitar productos. Al entrar en otra pantalla no arrastra posiciones del editor anterior.

Aplicado a APK y al código de la copia de prueba PC + tablet. Reabrir la copia del PC para cargarlo; no se ha forzado su recarga ni descartado un borrador abierto. La APK actualiza sin desinstalar, misma firma y aplicación, versionCode 13, versión 2.0.4. Impresión y sincronización conservadas.

Validación: regresión real con Electron/Chromium, 12 operaciones (añadir, restar, cambiar cantidad, quitar línea) en 1280×800, 800×1280 y 390×844; catálogo, ticket y documento conservan el desplazamiento. Compilación Android, 17 pruebas JVM y lint correctos. Pendiente confirmación táctil en WebView de la tablet física.
