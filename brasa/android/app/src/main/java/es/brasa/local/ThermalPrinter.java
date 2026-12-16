package es.brasa.local;
import android.content.Context;
import java.io.IOException;
/** Both transports use the same durable queue and ESC/POS receipt. */
public final class ThermalPrinter {
 private final Context context;
 public ThermalPrinter(Context c){context=c.getApplicationContext();}
 public boolean bluetooth(){return "bluetooth".equals(context.getSharedPreferences("printer-usb",0).getString("transport","usb"));}
 public String status(){return bluetooth()?new BluetoothThermalPrinter(context).status():new UsbThermalPrinter(context).status();}
 public boolean ready(){return bluetooth()?new BluetoothThermalPrinter(context).ready():new UsbThermalPrinter(context).ready();}
 public void send(byte[] bytes)throws Exception{if(bluetooth())new BluetoothThermalPrinter(context).send(bytes);else new UsbThermalPrinter(context).send(bytes);}
}
