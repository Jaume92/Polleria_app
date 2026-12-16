# Resultados · Buen Provecho 2.0.1 · 01/11/2026

- 54 pruebas Node/SQLite aprobadas: conservación, precios, PIN, dos estados, bolsa manual y ticket proforma con redondeo de IVA incluido.
- 13 pruebas JVM Android aprobadas: QR, HTTP, revisiones, formato ESC/POS, cabecera, IVA, escape y política Sí/No sin recuperar automáticamente tickets omitidos.
- assembleDebug, testDebugUnitTest, lintDebug y assembleDebugAndroidTest correctos. Lint sin errores.
- 8 pruebas de instrumentación Android compiladas; NO ejecutadas por no haber tablets ADB conectadas. Incluyen reintentos, SQLite, cola, omisión con No y conservación al reactivar.
- Android y Windows generan exactamente los mismos bytes ESC/POS para el ejemplo aprobado.
- Ticket físico #90002, BUEN PROVECHO, total 17,10 €, base 14,13 € e IVA 2,97 € enviado por Bluetooth desde Windows a HOIN: el usuario confirmó que se lee bien, incluido el símbolo €.
- Siguen pendientes las pruebas físicas entre tablets por RJ45, hub con carga, USB OTG de HOIN y ejecución prolongada en Samsung Galaxy Tab A11+. El formato validado por Bluetooth no certifica OTG.
- La APK mantiene es.brasa.local y la firma anterior; Windows conserva su esquema y sus datos, sin migrarlo al servidor Android.
