package es.brasa.local;
import java.io.*;
import java.util.function.BooleanSupplier;
/** Failure before the first write is safely retryable; a write failure is ambiguous. */
public final class TicketSender {
 public interface Transfer extends AutoCloseable {void connect()throws Exception;OutputStream output()throws Exception;void close()throws Exception;}
 public static final class BeforeSendException extends IOException{public BeforeSendException(String message){super(message);}}
 public interface Sleeper {void pause(long milliseconds)throws InterruptedException;}
 public static void send(Transfer transfer,byte[] bytes,BooleanSupplier stillAllowed)throws Exception{
  sendChunks(transfer,bytes,stillAllowed,Math.max(1,bytes.length),0,0,Thread::sleep);
 }
 public static void sendBluetooth(Transfer transfer,byte[] bytes,BooleanSupplier stillAllowed,Sleeper sleeper)throws Exception{
  sendChunks(transfer,bytes,stillAllowed,128,150,2000,sleeper);
 }
 private static void sendChunks(Transfer transfer,byte[] bytes,BooleanSupplier stillAllowed,int chunk,long interval,long settle,Sleeper sleeper)throws Exception{
  boolean started=false;
  try{transfer.connect();if(!stillAllowed.getAsBoolean())throw new IOException("Configuración de impresora modificada antes del envío");OutputStream out=transfer.output();for(int offset=0;offset<bytes.length;offset+=chunk){started=true;out.write(bytes,offset,Math.min(chunk,bytes.length-offset));out.flush();if(interval>0&&offset+chunk<bytes.length)sleeper.pause(interval);}if(settle>0)sleeper.pause(settle);}
  catch(Exception e){if(e instanceof InterruptedException)Thread.currentThread().interrupt();if(!started)throw new BeforeSendException("No se ha enviado el ticket. Comprueba conexión, impresora encendida y que otro dispositivo no la esté usando: "+e.getMessage());throw new IOException("Envío sin confirmar. Revisa el papel antes de reimprimir",e);}
  finally{try{transfer.close();}catch(Exception ignored){}}
 }
}
