package es.brasa.local;

import java.net.URI;

/** A pairing QR identifies only an IPv4 computer on the private local network. */
public final class KitchenLink {
    public final String origin,token;
    private KitchenLink(String origin,String token){this.origin=origin;this.token=token;}
    public static KitchenLink parse(String text)throws Exception{
        if(text==null||text.length()>1024)throw new Exception("El QR no es un enlace de cocina válido.");
        URI uri=new URI(text.trim());String host=uri.getHost(),token=uri.getRawFragment();
        if(!"http".equalsIgnoreCase(uri.getScheme())||uri.getUserInfo()!=null||uri.getRawQuery()!=null||!"/kitchen".equals(uri.getPath())||host==null||!isPrivate(host)||uri.getPort()<1||uri.getPort()>65535||token==null||!token.matches("[a-f0-9]{48}"))throw new Exception("Escanea el QR de Conectar móvil de cocina en BRASA de la tablet Pedidos.");
        return new KitchenLink("http://"+host+":"+uri.getPort(),token);
    }
    public static boolean isPrivate(String host){
        String[] parts=host.split("\\.",-1);if(parts.length!=4)return false;int[] bytes=new int[4];
        try{for(int i=0;i<4;i++){if(!parts[i].matches("0|[1-9][0-9]{0,2}"))return false;bytes[i]=Integer.parseInt(parts[i]);if(bytes[i]>255)return false;}}catch(Exception e){return false;}
        return (bytes[0]==169&&bytes[1]==254)||bytes[0]==10||(bytes[0]==172&&bytes[1]>=16&&bytes[1]<=31)||(bytes[0]==192&&bytes[1]==168);
    }
}
