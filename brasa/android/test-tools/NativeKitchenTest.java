package es.brasa.local;
/** Legacy entrypoint kept as a pointer to the expanded offline QR + HTTP tests. */
public final class NativeKitchenTest {public static void main(String[] args){org.junit.runner.Result result=org.junit.runner.JUnitCore.runClasses(LanProtocolTest.class);if(!result.wasSuccessful())throw new AssertionError(result.getFailures().toString());System.out.println("OK: "+result.getRunCount()+" pruebas nativas QR/HTTP/ESC-POS. Ejecutar desde Gradle testDebugUnitTest para usar el classpath completo.");}}
