# appgestionBuenprovecho · tablets 2.2.0

Misma APK con modos Pedidos y Cocina, servidor en Pedidos, dos estados (Pendiente/Entregado), bolsa manual y conexión LAN sin ordenador ni Internet.

La cabecera y el diseño de proforma han sido aprobados por el usuario. Los importes mantienen el precio original; el 21 % se desglosa como IVA incluido. Cocina tiene una opción visible Impresora: Sí/No. No omite tickets sin acumularlos para otro día; Sí conserva la cola ante una desconexión USB.

- [Instalación, uso y pruebas físicas](docs/INSTALACION-Y-PRUEBAS.md)
- [Resultados](docs/RESULTADOS.md)
- [Arquitectura](docs/ARQUITECTURA.md)

La actualización Android conserva applicationId es.brasa.local para instalar encima de Buen Provecho. Una instalación nueva carga la carta sin pedidos ficticios. La herramienta de desarrollo Electron usa datos separados. Windows operativo se conserva y recibe la nueva plantilla de tickets sin cambiar su base de datos.

## Pantalla de preparación para Android TV

La APK 2.2.0 añade una página web de solo lectura para mostrar cantidades pendientes del día, ordenadas por cantidad y excluyendo los pollos enteros y sus porciones. La página se actualiza cada cinco segundos y reduce las cantidades al marcar un pedido como entregado.

1. En Pedidos, abre **Conectar móvil / tablet** o **Conexión local** en Ajustes.
2. Usa el enlace **Android TV · consulta de cantidades** que aparece en pantalla.
3. Conecta la TV a la misma red wifi o Ethernet de la tablet de Pedidos y abre el enlace en su navegador. No hace falta Internet.

La pantalla TV solo recibe cantidades agregadas y fecha; no recibe nombres, teléfonos ni observaciones de clientes. Se puede usar también con el servidor local de Windows en `http://IP_DEL_ORDENADOR:8149/tv`.

## Capturas para presentación

- [Pedidos en tablet](docs/screenshots/pedidos-tablet.png)
- [Cocina en tablet](docs/screenshots/cocina-tablet.png)
