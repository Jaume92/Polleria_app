package es.brasa.local;
import android.content.*;
public final class BrasaRuntime {
 private static NativeStore database;
 public static synchronized NativeStore store(Context c){if(database==null)database=new NativeStore(c.getApplicationContext());return database;}
 public static void start(Context c){Intent i=new Intent(c,LanService.class);if(android.os.Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);}
 public static synchronized String deviceId(Context c){android.content.SharedPreferences p=c.getSharedPreferences("tablet-mode",0);String id=p.getString("deviceId","");if(id.isEmpty()){id=java.util.UUID.randomUUID().toString();p.edit().putString("deviceId",id).commit();}return id;}
}
