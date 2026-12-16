# Buen Provecho 2.0.5 · Mostrar QR sin PIN

En Pedidos → Configuración → Mostrar QR para conectar Cocina ya no se pide el PIN del propietario. Se elimina esa comprobación tanto en la interfaz web como en el puente nativo Android. Las otras acciones protegidas conservan su PIN. El enlace QR sigue incluyendo automáticamente la credencial de vinculación; no hay que escribirla.

La pantalla explica que Pedidos y Cocina (móvil o tablet) deben compartir wifi o Ethernet. Impresión, dos estados, scroll, datos y sincronización se conservan. Protocolo 3, versionCode 14, misma aplicación y firma.

Validación: compilación Android, 17 pruebas JVM y lint correctos. Se ha verificado desde el PC que la tablet Pedidos 192.168.1.63 escucha en 8149 y devuelve HTTP 401 a peticiones sin credencial. Eso prueba acceso desde el PC, no desde el móvil. Pendiente respuesta del usuario al abrir http://192.168.1.63:8149/api/version en el navegador del móvil para distinguir conectividad local y enlace de la APK. No se ha diagnosticado aún la causa del fallo de conexión del móvil.
