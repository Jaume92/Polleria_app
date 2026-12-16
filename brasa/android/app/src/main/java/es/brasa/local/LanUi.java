package es.brasa.local;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.widget.*;
import org.json.*;

public final class LanUi {
 public static void show(Activity a){
  try{
   JSONObject info=LanNetworks.info(a);NativeStore store=BrasaRuntime.store(a);
   LinearLayout body=new LinearLayout(a);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(28,16,28,16);
   TextView intro=new TextView(a);intro.setText(LanService.connection+"\n\nConecta Pedidos y Cocina a la misma red wifi o Ethernet. No necesita Internet.\n\nPara conectar Cocina, escanea el primer QR desde Cocina → Conectar por QR. Para mostrar las cantidades en Android TV, abre el navegador de la TV y escanea o introduce el segundo enlace. No uses la red de invitados.\n");body.addView(intro);
   JSONArray addresses=info.getJSONArray("addresses");
   if(addresses.length()==0){TextView missing=new TextView(a);missing.setText("No hay dirección IPv4 local. Conecta wifi o Ethernet y revisa los ajustes de red.");body.addView(missing);}
   else{
    String ip=addresses.getString(0);addLabel(body,a,"Cocina · conectar dispositivo",true);String kitchen="http://"+ip+":8149/kitchen#"+store.serverToken();addQr(body,a,kitchen);addUrl(body,a,kitchen,"Copiar enlace de Cocina");
    addLabel(body,a,"Android TV · consulta de cantidades",true);String tv="http://"+ip+":8149/tv";addQr(body,a,tv);addUrl(body,a,tv,"Copiar enlace de Android TV");
   }
   ScrollView scroll=new ScrollView(a);scroll.addView(body);new AlertDialog.Builder(a).setTitle("Conexión local · Cocina y Android TV").setView(scroll).setPositiveButton("Cerrar",null).setNeutralButton("Ajustes de red",(d,w)->networkSettings(a)).show();
  }catch(Exception e){PrinterUi.message(a,e.getMessage());}
 }
 private static void addLabel(LinearLayout body,Activity a,String text,boolean top){TextView label=new TextView(a);label.setText(text);label.setTextSize(17);label.setTypeface(null,android.graphics.Typeface.BOLD);if(top)label.setPadding(0,20,0,8);body.addView(label);}
 private static void addQr(LinearLayout body,Activity a,String value)throws Exception{com.google.zxing.common.BitMatrix matrix=new com.google.zxing.qrcode.QRCodeWriter().encode(value,com.google.zxing.BarcodeFormat.QR_CODE,500,500);Bitmap bitmap=Bitmap.createBitmap(500,500,Bitmap.Config.RGB_565);for(int y=0;y<500;y++)for(int x=0;x<500;x++)bitmap.setPixel(x,y,matrix.get(x,y)?Color.BLACK:Color.WHITE);ImageView qr=new ImageView(a);qr.setImageBitmap(bitmap);int size=(int)(220*a.getResources().getDisplayMetrics().density);body.addView(qr,new LinearLayout.LayoutParams(size,size));}
 private static void addUrl(LinearLayout body,Activity a,String link,String title){TextView url=new TextView(a);url.setText(link);url.setTextIsSelectable(true);url.setPadding(0,4,0,2);body.addView(url);Button copy=new Button(a);copy.setText(title);copy.setOnClickListener(v->{((android.content.ClipboardManager)a.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText(title,link));Toast.makeText(a,"Enlace copiado",Toast.LENGTH_SHORT).show();});body.addView(copy);}
 public static void networkSettings(Activity a){try{a.startActivity(new Intent("android.settings.ETHERNET_SETTINGS"));}catch(Exception e){a.startActivity(new Intent(android.provider.Settings.ACTION_WIRELESS_SETTINGS));}}
}
