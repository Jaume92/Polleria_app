package es.brasa.local;
import java.util.concurrent.*;
import java.util.function.BiConsumer;
/** A slow printer must not delay order synchronization. Each lane remains serial. */
public final class ServiceWorkers implements AutoCloseable {
 private final ScheduledExecutorService network=Executors.newSingleThreadScheduledExecutor();
 private final ScheduledExecutorService printer=Executors.newSingleThreadScheduledExecutor();
 public void start(Runnable sync,Runnable print,BiConsumer<String,Exception> error){
  network.scheduleWithFixedDelay(guard("red",sync,error),0,1,TimeUnit.SECONDS);
  printer.scheduleWithFixedDelay(guard("impresora",print,error),0,1,TimeUnit.SECONDS);
 }
 private static Runnable guard(String lane,Runnable action,BiConsumer<String,Exception> error){return ()->{try{action.run();}catch(Exception e){error.accept(lane,e);}};}
 public void close(){network.shutdownNow();printer.shutdownNow();}
}
