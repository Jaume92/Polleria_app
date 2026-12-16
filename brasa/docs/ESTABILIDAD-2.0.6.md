# Buen Provecho 2.0.6 · Estabilidad y ticket Bluetooth incompleto

El usuario confirmó enlace móvil-tablet y después informó que el ticket se detenía tras Recogida, sin apagar ni mostrar error. No se ha certificado la causa física.

Cambios: Bluetooth pasa de un envío completo con cierre inmediato a bloques de 128 bytes, pausa de 150 ms entre bloques y espera final de 2 s antes del cierre. El límite de conexión de 8 s se separa del límite de envío, calculado según tamaño del ticket. Se conservan exactamente los bytes del ticket y el formato aprobado. Un fallo después del primer bloque continúa marcado como resultado incierto: nunca se reimprime automáticamente.

La sincronización y la impresión ahora usan tareas seriales independientes, de modo que una HOIN lenta no retrase pedidos. Los cambios de red wifi/Ethernet adelantan el reintento; los intervalos usan reloj monotónico. Se muestra última sincronización confirmada y número de entregas pendientes de confirmar. Al cerrar el servidor se liberan conexiones pendientes para facilitar el reinicio.

Validación ejecutada: 54 pruebas Node/SQLite y 23 JVM, todas aprobadas. Incluyen ticket de 40 líneas íntegro con receptor limitado a bloques de 128 bytes, espera antes del cierre, fallo después de escribir sin repetición, servidor reiniciado usando el mismo cliente y credencial, 200 consultas HTTP posteriores al reinicio, cierre de sockets pendientes, impresora bloqueada mientras continúan tres pulsos de sincronización y recuperación de tarea tras fallo temporal. assembleDebug, testDebugUnitTest, lintDebug y assembleDebugAndroidTest correctos; 8 pruebas instrumentadas compiladas pero no ejecutadas por falta de dispositivo ADB. Identidad y firma conservadas, versionCode 15.

Pendiente aceptación física (no ejecutada):
1. Actualizar Pedidos y Cocina sin desinstalar. Comprobar impresión hasta productos, IVA, TOTAL y pie final mediante una reimpresión manual del pedido incompleto; revisar antes papel para evitar copias involuntarias.
2. Durante al menos 4 h en la red del local, crear y entregar pedidos; comparar cantidades, estados y tickets. No confundir esta prueba con las comprobaciones rápidas automatizadas.
3. Cortar solo wifi/Ethernet de Cocina durante 30 s y restaurar: confirmar aviso, caché y recuperación automática sin volver a escanear si IP no cambia. Repetir con una entrega guardada offline.
4. Reiniciar la app Pedidos sin borrar datos; comprobar misma vinculación, pedidos y deduplicación de entregas/tickets. El cierre forzado requiere reabrir la app.
5. Apagar y encender HOIN; verificar cola y recuperación. Si se corta durante el envío, revisar papel y reimprimir manualmente solo si corresponde.
6. Comprobar suspensión, carga, calor y restricciones de batería en HONOR/Samsung. Para evitar cambios de dirección después de reiniciar router, reservar la IP de la tablet Pedidos en el DHCP del router del local; no se ha modificado el router.

Límite: ESC/POS por Bluetooth no confirma que el papel físico terminó. La app informa envío, no certificación de impresión. Las pruebas automáticas no garantizan estabilidad de la radio o del hardware.

Referencias: https://developer.android.com/reference/android/net/ConnectivityManager.NetworkCallback ; https://developer.android.com/reference/android/os/SystemClock

## Confirmación física recibida · 01/11/2026

El usuario confirmó «Sí, ahora sale completo» tras instalar 2.0.6 en Cocina y reimprimir el ticket que se detenía en Recogida. La pregunta comprobaba productos, TOTAL y «Gracias por su visita». Se considera superada esa impresión física por Bluetooth en su HOIN. La causa concreta de la truncación anterior no ha sido medida de forma independiente. Siguen pendientes la prueba de corte/restauración de wifi, reinicios, deduplicación durante cortes y funcionamiento prolongado; esta confirmación no certifica esas condiciones.
