package es.brasa.local;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class KitchenHttpClient {
    public static final class Response {
        public final int status;public final String body;
        Response(int status,String body){this.status=status;this.body=body;}
    }
    public interface ConnectionFactory{HttpURLConnection open(URL url)throws Exception;}
    private final KitchenLink link;private final String device;private final ConnectionFactory factory;
    public KitchenHttpClient(KitchenLink link){this(link,"00000000-0000-0000-0000-000000000000",url->(HttpURLConnection)url.openConnection());}
    public KitchenHttpClient(KitchenLink link,String device,ConnectionFactory factory){this.link=link;this.device=device;this.factory=factory;}
    public Response request(String endpoint,String body)throws Exception{
        if(!"/api/kitchen".equals(endpoint)&&!"/api/status".equals(endpoint)&&!"/api/version".equals(endpoint)&&!"/api/ack".equals(endpoint)&&!"/api/receipt".equals(endpoint))throw new IOException("Operación no permitida en cocina.");
        if((!"/api/kitchen".equals(endpoint)&&!"/api/version".equals(endpoint))!=(body!=null))throw new IOException("Petición inválida.");
        HttpURLConnection c=factory.open(new URL(link.origin+endpoint));
        c.setRequestProperty("X-Kitchen-Id",device);c.setInstanceFollowRedirects(false);c.setConnectTimeout(6000);c.setReadTimeout(6000);c.setUseCaches(false);c.setRequestProperty("Authorization","Bearer "+link.token);c.setRequestProperty("Accept","application/json");
        try{
            if(body!=null){byte[] bytes=body.getBytes(StandardCharsets.UTF_8);if(bytes.length>65536)throw new IOException("Petición demasiado grande.");c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");c.setFixedLengthStreamingMode(bytes.length);try(OutputStream out=c.getOutputStream()){out.write(bytes);}}
            int status=c.getResponseCode();if(status>=300&&status<400)throw new IOException("La tablet Pedidos ha redirigido la conexión. Vuelve a escanear el QR.");
            InputStream input=status<400?c.getInputStream():c.getErrorStream();if(input==null)throw new IOException("La tablet Pedidos no ha respondido.");
            try(InputStream in=input;ByteArrayOutputStream bytes=new ByteArrayOutputStream()){byte[] buffer=new byte[8192];int n;while((n=in.read(buffer))!=-1){if(bytes.size()+n>20*1024*1024)throw new IOException("Respuesta demasiado grande.");bytes.write(buffer,0,n);}return new Response(status,bytes.toString("UTF-8"));}
        }finally{c.disconnect();}
    }
}
