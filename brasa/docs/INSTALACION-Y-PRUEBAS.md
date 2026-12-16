# Buen Provecho 2.0.1 · dos tablets sin ordenador ni Internet

## Instalar
Instala **la misma appgestionBuenprovecho.apk** en ambas tablets. Mantiene el applicationId `es.brasa.local` y aumenta versionCode a 9; sustituye BRASA Demo si la firma coincide. Esta APK sustituye la APK anterior de Buen Provecho al instalarla encima; conserva sus datos. No desinstales para actualizar: la instalación encima conserva SQLite y PIN.

En la primera tablet elige **Pedidos**; en la segunda, **Cocina**. La elección queda guardada. Se puede cambiar en Ajustes. En Pedidos también se mantienen productos, precios, categorías, altas/edición, clientes, historial de consulta, tickets/PDF, copias y estadísticas. La bolsa de 0,10 € sigue siendo un producto, pero los pedidos nuevos empiezan vacíos.

## Red RJ45
```mermaid
flowchart LR
 P[Tablet Pedidos + SQLite + servidor 8149] --- H[Hub USB-C / RJ45]
 H --- S[Switch o router LAN · sin WAN]
 S --- K[Hub USB-C con RJ45 + USB-A + alimentación PD]
 K --- C[Tablet Cocina · misma APK]
 K --- I[HOIN HOP-H58 · cable USB y fuente propia]
```

1. Usa adaptadores/hubs compatibles con USB host y Android. Cocina necesita Ethernet y el puerto USB de la HOIN simultáneamente. Para servicio continuo, prueba un hub con entrada de alimentación PD. No se presupone que cualquier hub admita carga y datos a la vez.
2. Conecta ambas tablets al mismo switch o router local. No conectes Internet/WAN. Un router con DHCP local simplifica la asignación de IP. Un switch solo no proporciona DHCP: en ese caso configura manualmente en Android, por ejemplo Pedidos `192.168.50.10/24` y Cocina `192.168.50.11/24`, sin IP duplicadas. No se necesita DNS para los enlaces numéricos.
3. En Pedidos: Configuración → **Conexión Ethernet y QR**. Crea o introduce el PIN local si lo solicita. Se muestra la IP Ethernet y el QR de acceso autenticado. El servidor se inicia al entrar en modo Pedidos.
4. En Cocina: Ajustes → **Vincular tablet Pedidos / QR**. Escanea el QR o pega el enlace completo. El enlace y la identidad del servidor quedan guardados. No hace falta escanear en cada apertura; si cambia la IP o restauras/reemplazas el servidor, vuelve a vincular.
5. Verifica el indicador **Ethernet / Conectado a Pedidos**. Se prefiere Ethernet incluso si Android indica que esa red no tiene Internet. La sincronización consulta una versión ligera cada segundo; solo descarga pedidos cuando hay cambios/eventos pendientes. La pantalla de Pedidos comprueba versiones cada 2 s.
6. Para demostrar que todo funciona por cable, desactiva Wi-Fi y datos móviles durante la aceptación. La app también admite una LAN Wi-Fi como alternativa, pero no debe usarse para dar por superada la prueba RJ45.

## Impresora de Cocina
En Cocina → Ajustes → **Impresora HOIN USB / cola / reimpresión**, selecciona y autoriza la impresora. Comprueba **Utilizar impresora: Sí**. El valor inicial es No. Con No no se acumulan impresiones automáticas para otro día: se omiten y no salen al reactivar. Se puede activar Sí y pedir expresamente una copia manual. La configuración es propia de la tablet de Cocina; el mostrador no imprime automáticamente al crear pedidos.

Al tocar **Marcar entregado**:
- Cocina guarda primero el comando local.
- Pedidos verifica que el pedido no ha cambiado y confirma la entrega en una transacción SQLite junto con el evento de impresión.
- Cocina guarda el ticket en su cola antes de acusar recibo.
- Con impresora en Sí, si USB está listo envía ESC/POS de 58 mm; si falta USB/permiso, conserva el trabajo pendiente. Con No omite la impresión de esas entregas, sin afectar al estado del pedido. Se usan los precios guardados al confirmar la entrega.
- Entregado desaparece de Pendientes. Para una copia manual usa el filtro Entregados → Reimprimir ticket, o la cola de Ajustes. No se genera otra copia si ya hay un ticket pendiente de envío para ese pedido.

Un envío interrumpido se marca **Revisar resultado** y NO se repite automáticamente. Mira si salió papel antes de reimprimir. «Enviado por USB» indica transferencia completada, no confirmación del papel. ESC/POS no permite garantizar exactamente una hoja ante un corte durante el envío. Un permiso USB puede caducar al desenchufar el cable; vuelve a autorizar en Ajustes si hace falta.

## Conservación y migración
La base Android sube a versión 3; se conserva el ID 3 para Entregado. Los IDs 1, 2 y 6 anteriores pasan a Pendiente. Cancelados/no recogidos anteriores se archivan con `legacyExcluded`, sin sumar ventas, sin aparecer como pendientes y sin provocar impresión. Una auditoría conserva el valor anterior; antes de migrar se guardan todos los registros originales, incluidos ajustes y PIN protegido mediante hash, en `files/backups/antes-dos-estados-*.json`. Es una copia técnica preventiva, no una nueva entrega ni una copia portable para restaurar con un solo toque.

Las copias portables anteriores siguen admitidas y se migran al importar. Usa la función de copia de seguridad antes de cambiar dispositivos. Para trasladar un catálogo de Windows a la tablet, exporta una copia desde el mostrador anterior y restáurala en Pedidos. Windows no es necesario para operar después. La carpeta Windows anterior queda conservada; no es el servidor de esta arquitectura Android. La herramienta Electron del nuevo proyecto usa %APPDATA%/BRASA Tablets Dev para no migrar accidentalmente la base de la demo Windows anterior.

Los datos ficticios de una instalación BRASA Demo se mantienen identificados como DEMO; no se imprimen entregas históricas al actualizar. Antes de usar datos reales, revisa la inclusión de demo en estadísticas y elimina los ejemplos desde Configuración con tu PIN si procede.

## Reinicios y reconexión
Los comandos, caché y trabajos se guardan en SQLite. Tras pérdida de cable/red se reintenta automáticamente con espera gradual hasta 10 s. Si un pedido se editó mientras estaba sin conexión, la entrega se rechaza para que el trabajador revise los ingredientes y confirme de nuevo. No se marca Entregado hasta que Pedidos lo acepta.

El servidor/cocina funcionan en un servicio Android visible de tipo connectedDevice. Mantén la notificación permitida y, si el fabricante corta la ejecución, configura BRASA sin restricciones de batería. No se pide acceso root ni se cambian ajustes del sistema silenciosamente. Android puede detener una app por cierre forzado: tras forzar cierre o reiniciar la tablet debes abrir BRASA; se recuperará el modo y la vinculación. No se promete autoarranque tras force-stop.

## Pruebas físicas de aceptación · PENDIENTES
No había ninguna tablet Android conectada por ADB al implementar esta versión. No se ha certificado todavía la Galaxy Tab A11+, los hubs ni el enlace USB OTG de la HOIN.

| Prueba | Procedimiento / criterio | Estado |
|---|---|---|
| Galaxy Tab A11+ | Instalar, probar horizontal/vertical, teclado, 11 pulgadas, giro y cambio de modo sin pérdida de pedidos guardados | Pendiente |
| Ethernet sin Internet | Dos adaptadores + switch, Wi-Fi/datos/WAN apagados; crear 20 pedidos y comprobar que aparecen en Cocina y la entrega vuelve a Pedidos | Pendiente |
| Cable desconectado | Crear pedidos en Pedidos; confirmar desde caché en Cocina; reconectar y comprobar mismo ID, una entrega, una entrada de impresión | Pendiente |
| Edición concurrente | Desconectar Cocina, editar notas/alergias en Pedidos, confirmar desde caché, reconectar: debe exigir revisar, no imprimir versión antigua | Pendiente |
| Reinicio / cierre forzado | En ambos modos, reiniciar con operaciones pendientes, abrir y comprobar recuperación e IDs únicos | Pendiente |
| USB HOIN OTG | Registrar VID/PID, clase/interfaz, endpoint bulk OUT, permiso; entregar un pedido y comprobar una hoja legible con precio correcto | Pendiente |
| No / USB ausente | Con No no sale papel ni se acumulan tickets para cuando se reactive. Con Sí y sin USB los tickets esperan; al conectar y autorizar se envían una vez | Pendiente |
| Corte durante impresión | Cortar USB durante un ticket: resultado incierto visible, sin reintento automático; revisión y copia manual | Pendiente |
| Alimentación / calor | Hub Ethernet + HOIN + carga simultánea; turno de 4–8 horas y temperatura del emplazamiento, sin desconexiones ni ahorro agresivo | Pendiente |
| Formato ESC/POS HOIN | Código ReceiptFormatter de esta APK ejecutado en JVM; bytes enviados por Bluetooth desde Windows, ticket #90001 de 27,00 EUR; usuario confirmó legibilidad el 01/11/2026 | Superada solo para formato/papel; NO valida OTG |

El puerto USB-C/USB 2.0 de la A11+ no basta para certificar un adaptador concreto. La validación real requiere el modelo exacto de tablet/hub/cable y firmware. Referencias oficiales: [USB host Android](https://developer.android.com/develop/connectivity/usb/host), [servicios foreground](https://developer.android.com/develop/background-work/services/fgs/service-types), [ficha Samsung A11+](https://www.samsung.com/uk/tablets/galaxy-tab-a/galaxy-tab-a11-plus-silver-128gb-wi-fi-sm-x230nzsreub/).

## Pruebas reproducibles del proyecto
- Node: `node --test test/*.test.cjs`.
- Android: en `android`, `gradlew.bat assembleDebug testDebugUnitTest lintDebug assembleDebugAndroidTest`.
- Instrumentación SQLite/cola (8 casos, compilados pero no ejecutados): con una tablet de pruebas conectada, `gradlew.bat connectedDebugAndroidTest`. Las pruebas crean bases `brasa-test-UUID.sqlite`, no borran la base operativa.
- Alternativa ADB: instalar la APK y el APK de pruebas generado en `android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk`, después `adb shell am instrument -w es.brasa.local.test/androidx.test.runner.AndroidJUnitRunner`.

Consulta RESULTADOS.md para distinguir las pruebas realizadas de las pendientes. No usar la primera compilación en un turno real sin superar la aceptación de Ethernet y USB en el equipo del local.


## Tickets aprobados y opción Sí / No (2.0.1)
Cabecera: BUEN PROVECHO; Pollos asados / y comidas caseras; CIF 9198408H; LOPEZ ASME 28, ZAFRA-BADAJOZ; TELF 924554625. Se usa FACTURA PROFORMA, el número real de pedido, estado, cliente, recogida, unidades, productos, base, cuota y total. El IVA global del 21 % ha sido confirmado por el usuario y se extrae del precio incluido: no se vuelve a añadir al total. Los datos de cabecera y porcentaje se editan en Configuración.

En Cocina hay un botón visible Impresora: Sí/No. También se accede por Ajustes → Impresora HOIN USB / cola / reimpresión. Seleccionar/autorizar USB NO activa por sí solo la impresión. Al elegir No se omiten los trabajos que no se han enviado y las entregas de ese periodo; al volver a Sí no se imprimen atrasados. Con Sí, una avería o desconexión USB conserva los trabajos para reconectar. El estado queda persistido. Una transferencia ya enviada al dispositivo no puede retirarse del papel.

Instala esta misma versión en ambas tablets: el protocolo LAN es ahora 3 para transportar la preferencia de impresión junto con cada entrega. No mezclar Cocina 2.0.0 de BRASA blanco con Pedidos 2.0.1 de Buen Provecho. Ajusta la misma fecha/hora y zona horaria en ambas tablets.

Windows conserva la aplicación anterior y sus datos; se actualizan sus tickets y PDF, su opción Sí/No existente y la bolsa manual. El sistema nuevo de dos tablets utiliza la APK, sin necesitar Windows.
