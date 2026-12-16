package es.brasa.local;
import org.junit.Test;import static org.junit.Assert.*;import java.io.*;
public class TicketSenderTest {
 static class Fake implements TicketSender.Transfer{int writes,closed,connects;boolean connectFailure,writeFailure;ByteArrayOutputStream bytes=new ByteArrayOutputStream();public void connect()throws Exception{connects++;if(connectFailure)throw new IOException("offline");}public OutputStream output(){return new OutputStream(){public void write(int b)throws IOException{writes++;if(writeFailure)throw new IOException("lost after byte");bytes.write(b);}};}public void close(){closed++;}}
 @Test public void successfulTicketWritesExactBytesOnceAndCloses()throws Exception{Fake f=new Fake();byte[] ticket={27,64,65,(byte)128,10};TicketSender.send(f,ticket,()->true);assertArrayEquals(ticket,f.bytes.toByteArray());assertEquals(1,f.connects);assertEquals(1,f.closed);}
 @Test public void noConnectionIsSafelyRetryableWithoutWriting()throws Exception{Fake f=new Fake();f.connectFailure=true;try{TicketSender.send(f,new byte[]{1},()->true);fail();}catch(TicketSender.BeforeSendException expected){}assertEquals(0,f.writes);assertEquals(1,f.closed);}
 @Test public void disablingWhileConnectingPreventsSending()throws Exception{Fake f=new Fake();try{TicketSender.send(f,new byte[]{1},()->false);fail();}catch(TicketSender.BeforeSendException expected){}assertEquals(0,f.writes);assertEquals(1,f.closed);}
 @Test public void writeFailureIsUncertainAndIsNeverReconnectedOrRetried()throws Exception{Fake f=new Fake();f.writeFailure=true;try{TicketSender.send(f,new byte[]{1,2},()->true);fail();}catch(TicketSender.BeforeSendException wrong){fail("Must not retry a possibly printed ticket");}catch(IOException expected){}assertEquals(1,f.connects);assertEquals(1,f.writes);assertEquals(1,f.closed);}

 @Test public void pacedBluetoothPreservesFullLongReceiptAndWaitsBeforeClosing()throws Exception{
  org.json.JSONArray lines=new org.json.JSONArray();for(int i=0;i<40;i++)lines.put(new org.json.JSONObject().put("name","Producto "+i).put("qty",2).put("price",1150));
  org.json.JSONObject order=new org.json.JSONObject().put("id",90004).put("name","PRUEBA LARGA").put("date","2026-11-01").put("time","13:30").put("lines",lines);
  byte[] ticket=ReceiptFormatter.format(new org.json.JSONObject().put("order",order).put("settings",new org.json.JSONObject().put("ticketPrice",true)));
  ByteArrayOutputStream received=new ByteArrayOutputStream();int[] buffered={0},closed={0};long[] lastPause={0};
  TicketSender.Transfer transfer=new TicketSender.Transfer(){public void connect(){}public OutputStream output(){return new OutputStream(){public void write(int b){received.write(b);}public void write(byte[] b,int offset,int length)throws IOException{if(buffered[0]+length>128)throw new IOException("printer receive buffer full");received.write(b,offset,length);buffered[0]+=length;}};}public void close(){assertEquals(2000,lastPause[0]);closed[0]++;}};
  TicketSender.sendBluetooth(transfer,ticket,()->true,millis->{buffered[0]=0;lastPause[0]=millis;});assertArrayEquals(ticket,received.toByteArray());assertEquals(1,closed[0]);String paper=new String(received.toByteArray(),java.nio.charset.Charset.forName("windows-1252"));assertTrue(paper.contains("Recogida:"));assertTrue(paper.contains("Producto 39"));assertTrue(paper.contains("TOTAL (IMP. INCL.)"));assertTrue(ticket.length>2048);
 }
 @Test public void bluetoothWriteFailureDoesNotResendEarlierChunks()throws Exception{
  int[] writes={0},closes={0};TicketSender.Transfer f=new TicketSender.Transfer(){public void connect(){}public OutputStream output(){return new OutputStream(){public void write(int b){}public void write(byte[] b,int off,int len)throws IOException{if(++writes[0]==2)throw new IOException("lost");}};}public void close(){closes[0]++;}};
  try{TicketSender.sendBluetooth(f,new byte[600],()->true,millis->{});fail();}catch(TicketSender.BeforeSendException wrong){fail("partial receipt must not be retried");}catch(IOException expected){}assertEquals(2,writes[0]);assertEquals(1,closes[0]);
 }
}
