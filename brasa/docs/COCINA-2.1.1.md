# Buen Provecho 2.1.1 — Cocina compacta

- Cabecera roja con pestañas Pedidos y Productos por recogida siempre visibles.
- Piloto de conexión a la derecha: verde conectado, ámbar conectando y rojo sin conexión. Se elimina el bloque visible Red local.
- Un único engranaje agrupa conexión QR, impresora, sonido y ajustes de tablet.
- Cada cliente dispone de Ver pedido: abre un diálogo con todos los artículos, cantidades, observaciones de línea y generales, fecha, hora y estado. Se actualiza al recibir cambios.
- Se elimina la barra Android superior duplicada y los bloques de contadores para aprovechar la pantalla.
- Se mantienen Pendiente y Entregado, filtros, productos por recogida, entrega y reimpresión.

## Comprobaciones

59 pruebas Node y 23 JVM superadas. APK, lint e instrumentación compilados. Firma de actualización y recursos del APK verificados.
Pruebas funcionales con puente Android simulado: conexión/desconexión, pestañas, agregados por recogida, entrega, popup completo, notas escapadas, actualización en vivo, navegación Atrás y opciones QR/impresora.
Diseño y popup verificados a 1280×800, 800×1280 y 390×844, sin desplazamiento horizontal.

## Prueba física pendiente

Instalar sobre la versión existente sin desinstalar, abrir Cocina, comprobar el piloto con la tablet de Pedidos y probar Ver pedido con un pedido largo. Desconectar y reconectar Ethernet o wifi, entregar un pedido y comprobar la impresión HOIN. No se ha conectado hardware Android en esta comprobación; las pruebas de interfaz utilizan datos simulados. No se cambia el protocolo, la base de datos ni el transporte de impresora.
