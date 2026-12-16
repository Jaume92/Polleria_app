# Buen Provecho 2.0.1 · revisión y decisión de arquitectura

## Estado encontrado
Android contiene dos Activities y la UI HTML/CSS existente. MainActivity usa SQLite local y guarda snapshots completos desde JavaScript. KitchenActivity consulta un servidor Node/Electron del ordenador cada 2 s; no hay servidor Android, cola USB ni control de concurrencia del snapshot. Los siete estados están repartidos entre dominio, SQLite, contadores, filtros y API. La bolsa se añade en freshDraft mediante withDefaultBag.

## Diseño elegido
La misma APK conserva el applicationId de BRASA (es.brasa.local), permite elegir Pedidos/Cocina al inicio y cambiar desde Ajustes. La tablet Pedidos mantiene SQLite como autoridad y sirve una API HTTP autenticada por token en la LAN. Un servicio foreground connectedDevice mantiene el servidor o la conexión de cocina. Las llamadas usan preferentemente la red Ethernet aunque no tenga Internet. No hay nube ni dependencia de Windows.

Las escrituras de mostrador usan revisión de base de datos + identificador de operación. Una escritura obsoleta se rechaza y la UI vuelve a aplicar su operación sobre datos nuevos. Cocina persiste comandos antes de transmitir; el servidor confirma cada entrega y crea su evento de impresión en la misma transacción. Repetir el mismo identificador no vuelve a cambiar el pedido ni crea otro evento. Solo se permite Pendiente (ID 0) → Entregado (ID 3); se conserva el ID 3 para evitar reinterpretar entregas anteriores.

Cocina mantiene caché, comandos pendientes y trabajos de impresión duraderos. Al recibir un evento guarda el trabajo antes de acusar recibo. La cola USB deduplica por evento. Un envío interrumpido o cuyo resultado es desconocido no se repite automáticamente; se muestra para revisión y reimpresión manual. No es posible garantizar exactamente una hoja física ante un corte de alimentación durante la transferencia porque ESC/POS no ofrece una confirmación transaccional del papel.

## Migración y conservación
Se conservan catálogo, categorías, clientes, precios históricos, PIN, tickets e historial. Los intermedios pasan a Pendiente; Entregado conserva ID 3. Cancelados/no recogidos previos se archivan con una marca de exclusión, sin incorporarlos a la facturación ni crear trabajos de impresión. Antes de migrar se guarda una copia de los registros originales. La bolsa permanece como producto; ningún pedido nuevo la recibe automáticamente.

## Android / hardware
Servicio visible y reiniciable, wakelock durante la operación, persistencia al cambiar orientación. Android puede detener la app por cierre forzado o políticas del fabricante: se debe reabrirla; no se promete ejecución tras un force-stop. USB host requiere permiso y un hub OTG con Ethernet, alimentación y puerto USB para la HOIN. La compatibilidad de adaptadores, alimentación simultánea y USB bulk de la impresora exige prueba física.

Documentación consultada: https://developer.android.com/develop/background-work/services/fgs/service-types ; https://developer.android.com/develop/connectivity/usb/host ; https://www.samsung.com/uk/tablets/galaxy-tab-a/galaxy-tab-a11-plus-silver-128gb-wi-fi-sm-x230nzsreub/

## Etapas
1. Dos estados, migración y bolsa manual.
2. API local Android, persistencia, modo y red Ethernet.
3. Cocina, reconexión, comandos y cola de impresión USB.
4. Pruebas, compilación y protocolo de aceptación con hardware.


## Tickets aprobados y opción Sí / No (2.0.1)
Cabecera: BUEN PROVECHO; Pollos asados / y comidas caseras; CIF 9198408H; LOPEZ ASME 28, ZAFRA-BADAJOZ; TELF 924554625. Se usa FACTURA PROFORMA, el número real de pedido, estado, cliente, recogida, unidades, productos, base, cuota y total. El IVA global del 21 % ha sido confirmado por el usuario y se extrae del precio incluido: no se vuelve a añadir al total. Los datos de cabecera y porcentaje se editan en Configuración.

En Cocina hay un botón visible Impresora: Sí/No. También se accede por Ajustes → Impresora HOIN USB / cola / reimpresión. Seleccionar/autorizar USB NO activa por sí solo la impresión. Al elegir No se omiten los trabajos que no se han enviado y las entregas de ese periodo; al volver a Sí no se imprimen atrasados. Con Sí, una avería o desconexión USB conserva los trabajos para reconectar. El estado queda persistido. Una transferencia ya enviada al dispositivo no puede retirarse del papel.

Instala esta misma versión en ambas tablets: el protocolo LAN es ahora 3 para transportar la preferencia de impresión junto con cada entrega. No mezclar Cocina 2.0.0 de BRASA blanco con Pedidos 2.0.1 de Buen Provecho. Ajusta la misma fecha/hora y zona horaria en ambas tablets.

Windows conserva la aplicación anterior y sus datos; se actualizan sus tickets y PDF, su opción Sí/No existente y la bolsa manual. El sistema nuevo de dos tablets utiliza la APK, sin necesitar Windows.
