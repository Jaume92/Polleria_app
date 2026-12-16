package es.brasa.local;
import org.junit.Test;import static org.junit.Assert.*;import org.json.*;import java.net.*;import java.util.concurrent.*;
public class LanRecoveryTest {
 @Test public void existingClientReconnectsAfterServerRestartWithSamePairing()throws Exception{
  String token="b".repeat(48);LanHttpServer first=new LanHttpServer(0,token,(p,m,b,d)->new JSONObject().put("version",1));int port=first.port();
  KitchenHttpClient client=new KitchenHttpClient(KitchenLink.parse("http://192.168.50.10:8149/kitchen#"+token),"11111111-1111-1111-1111-111111111111",url->(HttpURLConnection)new URL("http://127.0.0.1:"+port+url.getPath()).openConnection());
  try{assertEquals(1,new JSONObject(client.request("/api/version",null).body).getInt("version"));}finally{first.close();}
  try{client.request("/api/version",null);fail("offline was accepted as successful");}catch(java.io.IOException expected){}
  try(LanHttpServer replacement=new LanHttpServer(port,token,(p,m,b,d)->new JSONObject().put("version",2))){assertEquals(2,new JSONObject(client.request("/api/version",null).body).getInt("version"));for(int i=0;i<200;i++)assertEquals(200,client.request("/api/version",null).status);}
 }
 @Test public void shuttingDownClosesClientsWaitingForHeaders()throws Exception{
  LanHttpServer server=new LanHttpServer(0,"c".repeat(48),(p,m,b,d)->new JSONObject());Socket stalled=new Socket("127.0.0.1",server.port());stalled.setSoTimeout(2000);
  try{server.close();try{assertEquals(-1,stalled.getInputStream().read());}catch(java.net.SocketException closed){}}finally{stalled.close();}
 }
}
