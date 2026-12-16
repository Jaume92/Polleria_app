package es.brasa.local;
import org.junit.Test;import static org.junit.Assert.*;import java.util.concurrent.*;import java.util.concurrent.atomic.*;
public class ServiceWorkersTest {
 @Test public void blockedPrinterDoesNotBlockHeartbeatsAndPrintsNeverOverlap()throws Exception{
  CountDownLatch printerStarted=new CountDownLatch(1),release=new CountDownLatch(1),heartbeats=new CountDownLatch(3);AtomicInteger active=new AtomicInteger(),maximum=new AtomicInteger();
  try(ServiceWorkers workers=new ServiceWorkers()){
   workers.start(heartbeats::countDown,()->{int now=active.incrementAndGet();maximum.accumulateAndGet(now,Math::max);printerStarted.countDown();try{release.await(6,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();}finally{active.decrementAndGet();}},(lane,error)->{});
   assertTrue(printerStarted.await(2,TimeUnit.SECONDS));assertTrue("network stalled behind printer",heartbeats.await(4,TimeUnit.SECONDS));assertEquals(1,active.get());assertEquals(1,maximum.get());release.countDown();
  }finally{release.countDown();}
 }
 @Test public void unexpectedTaskFailureDoesNotCancelFutureRetries()throws Exception{
  AtomicInteger calls=new AtomicInteger();CountDownLatch error=new CountDownLatch(1),recovered=new CountDownLatch(1);
  try(ServiceWorkers workers=new ServiceWorkers()){workers.start(()->{if(calls.incrementAndGet()==1)throw new IllegalStateException("temporary");recovered.countDown();},()->{},(lane,e)->error.countDown());assertTrue(error.await(2,TimeUnit.SECONDS));assertTrue(recovered.await(3,TimeUnit.SECONDS));}
 }
}
