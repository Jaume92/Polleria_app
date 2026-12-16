# Pantalla de preparación para Android TV · 2.2.0

La tablet Pedidos sirve `/tv` en el puerto local 8149. La página lee `/api/tv`, que entrega solo cantidades agregadas de pedidos pendientes del día, nombre del producto y fecha. No expone identificadores, nombres, teléfonos ni notas de clientes.

La vista se actualiza cada cinco segundos y omite productos de pollo entero o porciones identificadas por el nombre (pollo, medio pollo, 1/2 pollo, cuarto de pollo). Los demás productos se agrupan por nombre y se ordenan de mayor a menor cantidad. Al entregar un pedido, sus unidades dejan de contar en la siguiente actualización.

## Uso

- Conecta Android TV y Pedidos a la misma red wifi o Ethernet.
- Abre en el navegador de Android TV la URL local que aparece en Pedidos → Conexión local, bajo «Android TV · consulta de cantidades».
- Si el navegador lo permite, pulsa Pantalla completa. La actualización sigue en segundo plano cada cinco segundos.

La pantalla no permite cambiar estados ni imprimir. Para Windows, el servidor de Cocina sirve la misma página en `http://IP_DEL_ORDENADOR:8149/tv`.

## Validación física pendiente

Probar la URL en el navegador del Android TV del cliente y confirmar que el router permite la comunicación local entre dispositivos. El modo aislamiento de clientes Wi-Fi puede bloquearla; en ese caso se debe usar la misma red privada sin aislamiento o Ethernet.
