# Bluetooth en Cocina · Buen Provecho 2.0.2

La APK incorpora USB OTG y Bluetooth clásico SPP, seleccionables desde Cocina → Ajustes → Impresora. Conserva datos, vinculación, identidad de aplicación y política Impresora Sí/No. El protocolo LAN sigue siendo 3 y es compatible con el mostrador de prueba del PC y con Pedidos 2.0.1.

1. Emparejar la HOIN desde los ajustes Bluetooth de Android.
2. Actualizar la APK sin desinstalar la anterior.
3. Cocina → Ajustes → Impresora → Conexión: Bluetooth.
4. Seleccionar / autorizar impresora, permitir Dispositivos cercanos y elegir la HOIN emparejada.
5. Poner Utilizar impresora: Sí. Crear un pedido nuevo y confirmarlo como Entregado en Cocina.
6. Para un pedido ya entregado, utilizar Ver cola y reimprimir, revisando antes el papel. Los tickets omitidos con Impresora No no se recuperan automáticamente.

La app solicita BLUETOOTH_CONNECT en Android 12 o posterior; no escanea ni pide ubicación. Envía el mismo ticket ESC/POS con cabecera Buen Provecho. Usa RFCOMM SPP con cierre por tiempo límite de ocho segundos. Una conexión fallida antes de escribir vuelve a intentar a los diez segundos. Un fallo tras comenzar a escribir queda para revisión manual, sin repetición automática. No se conecta automáticamente a otra impresora.

Validación: assembleDebug, testDebugUnitTest, lintDebug y assembleDebugAndroidTest correctos. 17 pruebas JVM aprobadas, incluyendo cuatro nuevas sobre bytes exactos, cierre de conexión, fallo antes de escribir, cambio de configuración durante conexión y fallo durante envío sin reintento. Identidad es.brasa.local, versionCode 11, firma anterior comprobada. Pruebas instrumentadas compiladas, no ejecutadas: no hay tablet ADB conectada.

Pendiente hardware: imprimir desde esta APK en HONOR y Samsung; verificar permiso rechazado/aceptado, HOIN apagada/fuera de alcance, PC sin ocupar la impresora, apagado durante envío, reconexión, reimpresión y USB OTG tras cambio de transporte. La prueba anterior por Bluetooth de Windows no certifica Android.

Referencias de Android: https://developer.android.com/develop/connectivity/bluetooth/bt-permissions y https://developer.android.com/develop/connectivity/bluetooth/connect-bluetooth-devices
