package es.brasa.local;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.text.Html;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    WebView web;NativeStore store;ExecutorService worker=Executors.newSingleThreadExecutor();long ownerUntil=0;
    String pendingId,pendingType;JSONObject pendingRestore;
    @Override public void onCreate(Bundle state){super.onCreate(state);if("kitchen".equals(getSharedPreferences("tablet-mode",MODE_PRIVATE).getString("mode",""))){startActivity(new Intent(this,KitchenActivity.class));finish();return;}store=BrasaRuntime.store(this);BrasaRuntime.start(this);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},805);
        getWindow().setStatusBarColor(Color.rgb(245,245,243));getWindow().setNavigationBarColor(Color.rgb(245,245,243));getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        FrameLayout frame=new FrameLayout(this);frame.setBackgroundColor(Color.rgb(245,245,243));web=new WebView(this);frame.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(frame);
        if(Build.VERSION.SDK_INT>=30)frame.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;});
        WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setAllowFileAccess(true);settings.setAllowContentAccess(false);settings.setAllowFileAccessFromFileURLs(false);settings.setAllowUniversalAccessFromFileURLs(false);settings.setTextZoom(100);settings.setBuiltInZoomControls(false);settings.setSupportZoom(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setBackgroundColor(Color.rgb(245,245,243));web.addJavascriptInterface(new NativeBridge(),"AndroidBrasa");
        web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){if(request.isForMainFrame() && request.hasGesture() && "https://www.jaumerrm.dev/".equals(request.getUrl().toString())){try{startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));}catch(ActivityNotFoundException e){android.widget.Toast.makeText(MainActivity.this,"No hay un navegador disponible para abrir jaumerrm.dev",android.widget.Toast.LENGTH_LONG).show();}return true;}return !request.getUrl().toString().startsWith("file:///android_asset/");}});
        web.setWebChromeClient(new WebChromeClient(){@Override public boolean onConsoleMessage(ConsoleMessage m){android.util.Log.d("BRASA",m.message());return true;}});
        web.loadUrl("file:///android_asset/index.html");
        
    }
    void chooseMode(){ModeActivity.show(this);}
    public class NativeBridge {
        @JavascriptInterface public void request(String id,String action,String payload){
            worker.execute(()->{try{JSONObject data=payload==null||payload.equals("null")?new JSONObject():new JSONObject(payload);handle(id,action,data);}catch(Exception e){reply(id,null,e.getMessage());}});
        }
    }
    void reply(String id,Object data,String error){runOnUiThread(()->{try{JSONObject result=new JSONObject().put("ok",error==null);if(error==null)result.put("data",data==null?JSONObject.NULL:data);else result.put("error",error);web.evaluateJavascript("window.BrasaAndroidResponse("+JSONObject.quote(id)+","+result+")",null);}catch(Exception ignored){}});}
    void owner()throws Exception{if(System.currentTimeMillis()>ownerUntil)throw new Exception("Desbloquea con el PIN de propietario");}
    void handle(String id,String action,JSONObject p)throws Exception{
        switch(action){
            case "revision": reply(id,new JSONObject().put("dbRevision",store.meta("dbRevision",0)).put("lan",LanNetworks.info(this).put("message",LanService.connection).put("serverOnline",LanService.online)),null);break;
            case "lan-settings": reply(id,true,null);runOnUiThread(()->LanUi.show(this));break;
            case "tablet-mode": reply(id,true,null);runOnUiThread(this::chooseMode);break;
            case "load": {JSONObject s=store.state();if(s.getJSONArray("products").length()==0&&s.getJSONArray("orders").length()==0&&!Boolean.TRUE.equals(store.meta("initialCatalogLoaded",false))){try(InputStream input=getAssets().open("desktop/demo-state.json")){ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buffer=new byte[8192];int read;while((read=input.read(buffer))!=-1)out.write(buffer,0,read);s=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));JSONArray orders=s.getJSONArray("orders");java.time.LocalDate anchor=java.time.LocalDate.MIN;for(int i=0;i<orders.length();i++){java.time.LocalDate d=java.time.LocalDate.parse(orders.getJSONObject(i).getString("date"));if(d.isAfter(anchor))anchor=d;}long days=orders.length()==0?0:java.time.temporal.ChronoUnit.DAYS.between(anchor,java.time.LocalDate.now());for(int i=0;i<orders.length();i++){JSONObject order=orders.getJSONObject(i);order.put("date",java.time.LocalDate.parse(order.getString("date")).plusDays(days).toString());order.put("created",java.time.Instant.parse(order.getString("created")).plus(days,java.time.temporal.ChronoUnit.DAYS).toString());JSONArray history=order.getJSONArray("history");for(int j=0;j<history.length();j++){JSONObject h=history.getJSONObject(j);h.put("at",java.time.Instant.parse(h.getString("at")).plus(days,java.time.temporal.ChronoUnit.DAYS).toString());}}store.save(s,null,false);}}store.put("initialCatalogLoaded",true);s.put("lan",LanNetworks.info(this).put("message",LanService.connection).put("serverOnline",LanService.online)).put("native",true).put("platform","android").put("databasePath",getDatabasePath("brasa.sqlite").getAbsolutePath()).put("pinConfigured",store.hasPin());reply(id,s,null);break;}
            case "saveState": {if(p.optString("operation").equals("deleteDemo"))owner();JSONObject saved=store.saveExpected(p.getJSONObject("state"),p.getLong("baseRevision"),p.getString("operationId"),p.getString("operation"),p.getString("arguments"));reply(id,saved,null);break;}
            case "owner": {if(p.optString("mode").equals("setup"))store.setPin(p.getString("pin"),p.optString("oldPin"));else if(!store.checkPin(p.getString("pin")))throw new Exception("PIN incorrecto");ownerUntil=System.currentTimeMillis()+300000;reply(id,true,null);break;}
            case "lock": ownerUntil=0;reply(id,true,null);break;
            case "clear-records": {JSONObject result=store.clearRecords(p.getString("pin"),p.getString("confirmation"),p.getLong("baseRevision"));ownerUntil=0;reply(id,result,null);break;}
            case "backup": owner();chooseDocument(id,"backup","application/json","BRASA-copia-"+java.time.LocalDate.now()+".json");break;
            case "chooseRestore": owner();chooseDocument(id,"restore","application/json",null);break;
            case "restore": {
                owner();if(pendingRestore==null)throw new Exception("Selecciona una copia válida");File folder=new File(getFilesDir(),"backups");if(!folder.exists()&&!folder.mkdirs())throw new Exception("No se puede crear copia preventiva");File preventive=new File(folder,"BRASA-antes-restaurar-"+System.currentTimeMillis()+".json");try(FileOutputStream out=new FileOutputStream(preventive)){out.write(store.backup().toString(2).getBytes(StandardCharsets.UTF_8));out.getFD().sync();}
                JSONObject next=pendingRestore.getJSONObject("state"),old=store.state();for(String key:new String[]{"nextOrder","nextProduct","nextCustomer"})next.put(key,Math.max(next.getLong(key),old.getLong(key)));store.save(next,pendingRestore.optJSONObject("security"),true);runOnUiThread(()->{stopService(new Intent(this,LanService.class));BrasaRuntime.start(this);});pendingRestore=null;ownerUntil=0;reply(id,preventive.getAbsolutePath(),null);break;
            }
            case "folder": reply(id,null,"En Android elige la ubicación al guardar la copia o el PDF.");break;
            case "ticket": {int orderId=p.getInt("id");JSONObject s=store.state();JSONObject order=null;for(int i=0;i<s.getJSONArray("orders").length();i++){JSONObject o=s.getJSONArray("orders").getJSONObject(i);if(o.getInt("id")==orderId){order=o;break;}}if(order==null)throw new Exception("Pedido no encontrado");String html=receipt(order,s.getJSONObject("settings"));runOnUiThread(()->printTicket(id,orderId,html));break;}
            default: throw new Exception("Operación no disponible en Android");
        }
    }
    void chooseDocument(String id,String type,String mime,String name)throws Exception{
        if(pendingId!=null)throw new Exception("Ya hay una selección de archivo abierta");pendingId=id;pendingType=type;
        runOnUiThread(()->{try{Intent intent=new Intent(type.equals("backup")?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType(mime);if(name!=null)intent.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(intent,100);}catch(Exception e){pendingId=null;reply(id,null,e.getMessage());}});
    }
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request!=100||pendingId==null)return;final String id=pendingId,type=pendingType;pendingId=null;pendingType=null;if(result!=RESULT_OK||data==null){reply(id,null,null);return;}final Uri uri=data.getData();worker.execute(()->{try{
        if(type.equals("backup")){try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new IOException("No se puede escribir en esa ubicación");out.write(store.backup().toString(2).getBytes(StandardCharsets.UTF_8));}reply(id,"Documento guardado",null);}
        else{String text;try(InputStream input=getContentResolver().openInputStream(uri);ByteArrayOutputStream bytes=new ByteArrayOutputStream()){if(input==null)throw new IOException("Archivo no disponible");byte[] buffer=new byte[8192];int count;while((count=input.read(buffer))!=-1){if(bytes.size()+count>50*1024*1024)throw new IOException("Copia demasiado grande (máximo 50 MB)");bytes.write(buffer,0,count);}text=bytes.toString("UTF-8");}pendingRestore=store.validateBackup(text);reply(id,new JSONObject().put("orders",pendingRestore.getJSONObject("state").getJSONArray("orders").length()).put("date",pendingRestore.optString("exportedAt")),null);}
    }catch(Exception e){reply(id,null,e.getMessage());}});}
    String escape(String text){return Html.escapeHtml(text==null?"":text).replace("\n","<br>");}
    String receipt(JSONObject order,JSONObject settings)throws Exception{return ReceiptFormatter.html(order,settings);}
    void printTicket(String id,int orderId,String html){
        WebView printView=new WebView(this);printView.getSettings().setJavaScriptEnabled(true);printView.setWebViewClient(new WebViewClient(){boolean started=false;@Override public void onPageFinished(WebView v,String url){if(started)return;started=true;v.evaluateJavascript("document.body.scrollHeight",value->{try{int height=(int)Math.max(354,Integer.parseInt(value));PrintAttributes.MediaSize paper=new PrintAttributes.MediaSize("BRASA_58","Ticket de 58 mm",2283,(int)Math.ceil((height+30)/96.0*1000));PrintDocumentAdapter delegate=v.createPrintDocumentAdapter("BRASA-"+orderId);PrintDocumentAdapter adapter=new PrintDocumentAdapter(){@Override public void onStart(){delegate.onStart();}@Override public void onLayout(PrintAttributes oldA,PrintAttributes newA,CancellationSignal signal,LayoutResultCallback cb,Bundle extras){delegate.onLayout(oldA,newA,signal,cb,extras);}@Override public void onWrite(PageRange[] ranges,ParcelFileDescriptor destination,CancellationSignal signal,WriteResultCallback cb){delegate.onWrite(ranges,destination,signal,cb);}@Override public void onFinish(){delegate.onFinish();v.destroy();}};PrintManager manager=(PrintManager)getSystemService(PRINT_SERVICE);manager.print("BRASA-"+orderId,adapter,new PrintAttributes.Builder().setMediaSize(paper).setMinMargins(new PrintAttributes.Margins(118,118,118,118)).build());reply(id,true,null);}catch(Exception e){v.destroy();reply(id,null,e.getMessage());}});}});printView.loadDataWithBaseURL("file:///android_asset/",html,"text/html","UTF-8",null);
    }
    @Override public void onBackPressed(){web.evaluateJavascript("document.querySelector('dialog[open]') ? document.querySelector('dialog[open]').close() : document.querySelector('[data-action=leave-editor], [data-action=nav][data-view=orders]')?.click()",null);}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("AndroidBrasa");web.destroy();}worker.shutdown();super.onDestroy();}
}


