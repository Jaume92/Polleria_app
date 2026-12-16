package es.brasa.local;
import android.app.*;import android.content.*;import android.os.Bundle;
public class ModeActivity extends Activity {
 @Override public void onCreate(Bundle b){super.onCreate(b);String mode=getSharedPreferences("tablet-mode",0).getString("mode","");if(mode.equals("local")){mode="orders";getSharedPreferences("tablet-mode",0).edit().putString("mode",mode).commit();}if(mode.equals("orders")||mode.equals("kitchen"))go(this,mode,false);else show(this);}
 public static void show(Activity a){new AlertDialog.Builder(a).setTitle("Buen Provecho · modo de esta tablet").setItems(new String[]{"Pedidos · caja y servidor local","Cocina · preparación y entrega"},(d,index)->{String mode=index==0?"orders":"kitchen";a.getSharedPreferences("tablet-mode",0).edit().putString("mode",mode).commit();a.stopService(new Intent(a,LanService.class));go(a,mode,true);}).setCancelable(false).show();}
 private static void go(Activity a,String mode,boolean changing){Intent i=new Intent(a,mode.equals("kitchen")?KitchenActivity.class:MainActivity.class);i.addFlags(changing?Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK:Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);a.startActivity(i);a.finish();}
}
