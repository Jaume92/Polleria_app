package es.brasa.local;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import com.google.zxing.integration.android.IntentIntegrator;
import com.google.zxing.integration.android.IntentResult;
import org.json.*;
import java.io.ByteArrayInputStream;
import java.util.concurrent.*;

/** Local bundled kitchen UI, with a narrowly scoped native LAN connection. */
public class KitchenActivity extends Activity {
    WebView web;ExecutorService worker=Executors.newSingleThreadExecutor();volatile KitchenHttpClient client;
    android.content.SharedPreferences prefs;boolean verifying=false;
    @Override public void onCreate(Bundle state){super.onCreate(state);prefs=getSharedPreferences("tablet-mode",MODE_PRIVATE);BrasaRuntime.start(this);if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},805);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);getWindow().setStatusBarColor(Color.rgb(245,245,243));getWindow().setNavigationBarColor(Color.rgb(245,245,243));getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.rgb(245,245,243));
        web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(root);
        if(Build.VERSION.SDK_INT>=30)root.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;});
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setTextZoom(100);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setBackgroundColor(Color.rgb(245,245,243));web.addJavascriptInterface(new KitchenBridge(),"KitchenAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){if(request.isForMainFrame() && request.hasGesture() && "https://www.jaumerrm.dev/".equals(request.getUrl().toString())){try{startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));}catch(ActivityNotFoundException e){android.widget.Toast.makeText(KitchenActivity.this,"No hay un navegador disponible para abrir jaumerrm.dev",android.widget.Toast.LENGTH_LONG).show();}return true;}return !request.getUrl().toString().startsWith("file:///android_asset/");}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){if(!request.getUrl().toString().startsWith("file:///android_asset/"))return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));return null;}
        });
        web.setWebChromeClient(new WebChromeClient(){@Override public boolean onJsConfirm(WebView view,String url,String message,JsResult result){new AlertDialog.Builder(KitchenActivity.this).setMessage(message).setPositiveButton("Confirmar",(d,w)->result.confirm()).setNegativeButton("Cancelar",(d,w)->result.cancel()).setOnCancelListener(d->result.cancel()).show();return true;}});
        try{String link=prefs.getString("kitchen_link","");if(!link.isEmpty())client=newClient(KitchenLink.parse(link));}catch(Exception ignored){}
        web.loadUrl("file:///android_asset/kitchen.html");if(client==null)web.post(this::showConnection);
    }
    KitchenHttpClient newClient(KitchenLink link){return new KitchenHttpClient(link,BrasaRuntime.deviceId(this),url->(java.net.HttpURLConnection)LanNetworks.open(this,url));}
    void chooseMode(){ModeActivity.show(this);}
    void settings(){new AlertDialog.Builder(this).setTitle("Ajustes · Cocina").setItems(new String[]{"Vincular tablet Pedidos / QR","Impresora · Bluetooth, USB y tickets","Conexión Ethernet de Android","Cambiar modo Pedidos / Cocina"},(d,i)->{if(i==0)showConnection();else if(i==1)PrinterUi.show(this);else if(i==2)LanUi.networkSettings(this);else chooseMode();}).setNegativeButton("Cerrar",null).show();}
    void showConnection(){
        if(verifying){Toast.makeText(this,"Comprobando la conexión…",Toast.LENGTH_SHORT).show();return;}
        LinearLayout body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(32,16,32,8);TextView text=new TextView(this);text.setText("Conecta ambas tablets a la misma red Ethernet RJ45. En la tablet Pedidos abre Ajustes → Conexión Ethernet y QR.\n\nEscanea su QR una sola vez. La app recordará la tablet Pedidos y reconectará automáticamente.");body.addView(text);
        String stored=prefs.getString("kitchen_link","");if(!stored.isEmpty()){TextView current=new TextView(this);try{current.setText("\nTablet Pedidos vinculada: "+KitchenLink.parse(stored).origin);}catch(Exception ignored){current.setText("\nEs necesario vincular de nuevo.");}body.addView(current);}
        new AlertDialog.Builder(this).setTitle("Vincular tablet Pedidos").setView(body).setPositiveButton("Escanear QR",(d,w)->scan()).setNeutralButton("Pegar enlace",(d,w)->manualLink()).setNegativeButton("Cerrar",null).show();
    }
    void scan(){
        if(!getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_CAMERA_ANY)){message("Este dispositivo no tiene cámara. Usa Pegar enlace para vincularlo.");return;}
        if(checkSelfPermission(android.Manifest.permission.CAMERA)!=android.content.pm.PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.CAMERA},806);return;}
        try{new IntentIntegrator(this).setDesiredBarcodeFormats(IntentIntegrator.QR_CODE).setPrompt("Escanea el QR de BRASA de la tablet Pedidos").setBeepEnabled(false).setOrientationLocked(false).initiateScan();}
        catch(RuntimeException|LinkageError error){android.util.Log.e("BRASA","No se pudo iniciar el escáner",error);message("No se pudo abrir el escáner. Puedes vincular la tablet Pedidos con Pegar enlace.");}
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);if(request==807){PrinterUi.bluetoothPermissionResult(this,results);return;}if(request==806){if(results.length>0&&results[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)scan();else message("Para escanear el QR, permite el acceso a la cámara. También puedes usar Pegar enlace sin cámara.");}}
    void manualLink(){EditText input=new EditText(this);input.setSingleLine(false);input.setHint("Pega el enlace completo del QR");input.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);input.setPadding(28,16,28,16);new AlertDialog.Builder(this).setTitle("Enlace de la tablet Pedidos").setView(input).setPositiveButton("Conectar",(d,w)->pair(input.getText().toString())).setNegativeButton("Cancelar",null).show();}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);IntentResult scan=IntentIntegrator.parseActivityResult(request,result,data);if(scan!=null&&scan.getContents()!=null)pair(scan.getContents());}
    void pair(String link){
        final KitchenLink parsed;try{parsed=KitchenLink.parse(link);}catch(Exception e){message(e.getMessage());return;}if(verifying)return;verifying=true;Toast.makeText(this,"Comprobando la tablet Pedidos…",Toast.LENGTH_SHORT).show();
        worker.execute(()->{try{KitchenHttpClient candidate=newClient(parsed);KitchenHttpClient.Response r=candidate.request("/api/kitchen",null);JSONObject state=new JSONObject(r.body);if(r.status!=200)throw new Exception(state.optString("error","No se puede conectar al ordenador."));if(state.optInt("protocol")!=3)throw new Exception("Servidor antiguo. Usa la misma APK 2.0.1 en ambas tablets.");if(!(state.opt("orders") instanceof JSONArray))throw new Exception("La respuesta no es de BRASA.");
            prefs.edit().putString("kitchen_link",link.trim()).putString("mode","kitchen").putString("paired_server",state.getString("serverId")).commit();BrasaRuntime.store(this).receive(state);client=candidate;runOnUiThread(()->{verifying=false;if(!isFinishing()){Toast.makeText(this,"Tablet Pedidos vinculada",Toast.LENGTH_SHORT).show();web.reload();}});
        }catch(Exception e){runOnUiThread(()->{verifying=false;message("No se ha vinculado: "+e.getMessage()+"\nComprueba Ethernet, las IP y que BRASA esté en modo Pedidos en la otra tablet.");});}});
    }
    void message(String text){if(!isFinishing())new AlertDialog.Builder(this).setTitle("Conexión con Pedidos").setMessage(text).setPositiveButton("Aceptar",null).show();}
    public class KitchenBridge {
        @JavascriptInterface public void request(String id,String action,String payload){if(id==null||id.length()>24)return;worker.execute(()->{try{
            NativeStore store=BrasaRuntime.store(KitchenActivity.this);
            if("load".equals(action)){JSONObject cached=store.kitchenCache();cached.put("connected",LanService.online).put("connectionText",LanService.connection).put("lastSyncAt",LanService.lastSuccessfulSync).put("printerStatus",new ThermalPrinter(KitchenActivity.this).status()).put("printerEnabled",store.printingEnabled()).put("printerTransport",new ThermalPrinter(KitchenActivity.this).bluetooth()?"Bluetooth":"USB");reply(id,cached,null);return;}
            if("connection-settings".equals(action)){reply(id,new JSONObject().put("ok",true),null);runOnUiThread(()->showConnection());return;}
            if("kitchen-settings".equals(action)){reply(id,new JSONObject().put("ok",true),null);runOnUiThread(()->settings());return;}
            if("printer-settings".equals(action)){reply(id,new JSONObject().put("ok",true),null);runOnUiThread(()->PrinterUi.show(KitchenActivity.this));return;}
            KitchenHttpClient c=client;if(c==null)throw new Exception("Vincula la tablet Pedidos desde Ajustes");
            if(payload==null||payload.length()>4096)throw new Exception("Petición inválida");JSONObject p=new JSONObject(payload);
            if("status".equals(action)){JSONObject cached=store.kitchenCache();if(p.getInt("status")!=3||!p.getString("revision").matches("[a-f0-9]{64}"))throw new Exception("Solo se permite Pendiente → Entregado");p.put("serverId",cached.getString("serverId"));if(!p.getString("serverId").equals(prefs.getString("paired_server","")))throw new Exception("Espera a recibir los pedidos de la tablet vinculada");store.queueCommand(p,KitchenLink.parse(prefs.getString("kitchen_link","")).origin);reply(id,store.kitchenCache().put("connected",LanService.online).put("connectionText","Entrega guardada; pendiente de confirmar por Pedidos"),null);return;}
            if("reprint".equals(action)){KitchenHttpClient.Response response=c.request("/api/receipt",new JSONObject().put("id",p.getInt("id")).toString());if(response.status!=200)throw new Exception(new JSONObject(response.body).optString("error","Ticket no disponible"));JSONObject receipt=new JSONObject(response.body);if(!receipt.getString("serverId").equals(prefs.getString("paired_server","")))throw new Exception("Ticket de otro servidor");store.queueManualReceipt(receipt);reply(id,new JSONObject().put("queued",true),null);return;}
            throw new Exception("Operación no disponible");
        }catch(Exception e){reply(id,null,e.getMessage()==null?"La tablet Pedidos no responde.":e.getMessage());}});}
    }
    void reply(String id,Object data,String error){runOnUiThread(()->{if(isFinishing()||isDestroyed())return;try{JSONObject r=new JSONObject().put("ok",error==null);if(error==null)r.put("data",data);else r.put("error",error);web.evaluateJavascript("window.BrasaKitchenResponse("+JSONObject.quote(id)+","+r+")",null);}catch(Exception ignored){}});}
    @Override public void onBackPressed(){web.evaluateJavascript("Boolean(window.returnToKitchenOrders && window.returnToKitchenOrders())",result->{if(!"true".equals(result))confirmClose();});}
    void confirmClose(){new AlertDialog.Builder(this).setTitle("¿Cerrar cocina?").setMessage("La vinculación se conservará para la próxima apertura.").setPositiveButton("Cerrar",(d,w)->finish()).setNegativeButton("Seguir",null).show();}
    @Override protected void onDestroy(){web.removeJavascriptInterface("KitchenAndroid");web.destroy();worker.shutdownNow();super.onDestroy();}
}
