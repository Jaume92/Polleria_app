package es.brasa.local;

import android.Manifest;
import android.bluetooth.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;

/** Classic Bluetooth SPP. Only previously paired devices; no discovery or location permission. */
public final class BluetoothThermalPrinter {
 private static final UUID SPP=UUID.fromString("00001101-0000-1000-8000-00805f9b34fb");
 private final Context context;
 public BluetoothThermalPrinter(Context c){context=c.getApplicationContext();}
 public boolean permitted(){return Build.VERSION.SDK_INT<31||context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT)==PackageManager.PERMISSION_GRANTED;}
 private BluetoothAdapter adapter(){BluetoothManager m=(BluetoothManager)context.getSystemService(Context.BLUETOOTH_SERVICE);return m==null?null:m.getAdapter();}
 public List<BluetoothDevice> devices(){try{if(!permitted())return Collections.emptyList();BluetoothAdapter a=adapter();if(a==null||!a.isEnabled())return Collections.emptyList();List<BluetoothDevice> result=new ArrayList<>(a.getBondedDevices());return result;}catch(SecurityException e){return Collections.emptyList();}}
 private BluetoothDevice selected(){String address=context.getSharedPreferences("printer-usb",0).getString("bluetooth-device","");for(BluetoothDevice d:devices())if(d.getAddress().equals(address))return d;return null;}
 public boolean ready(){try{return context.getSharedPreferences("printer-usb",0).getBoolean("enabled",false)&&selected()!=null;}catch(SecurityException e){return false;}}
 public String status(){try{if(!context.getSharedPreferences("printer-usb",0).getBoolean("enabled",false))return "Impresora desactivada";if(!permitted())return "Permite Dispositivos cercanos en Ajustes de impresora";BluetoothAdapter a=adapter();if(a==null)return "Esta tablet no dispone de Bluetooth";if(!a.isEnabled())return "Activa Bluetooth en la tablet";BluetoothDevice d=selected();return d==null?"Selecciona la HOIN Bluetooth emparejada":"Bluetooth · "+(d.getName()==null?"Impresora seleccionada":d.getName())+" · lista para intentar envío";}catch(SecurityException e){return "Falta permiso Bluetooth";}}
 public void send(byte[] bytes)throws Exception{
  BluetoothDevice device=selected();if(device==null)throw new TicketSender.BeforeSendException("Selecciona y empareja la HOIN Bluetooth");
  SharedPreferences preferences=context.getSharedPreferences("printer-usb",0);long epoch=preferences.getLong("epoch",0);String address=device.getAddress();
  BluetoothSocket socket;try{socket=device.createRfcommSocketToServiceRecord(SPP);}catch(Exception e){throw new TicketSender.BeforeSendException("No se puede abrir Bluetooth: "+e.getMessage());}
  ScheduledExecutorService timeout=Executors.newSingleThreadScheduledExecutor();ScheduledFuture<?> deadline=timeout.schedule(()->{try{socket.close();}catch(IOException ignored){}},8,TimeUnit.SECONDS);
  try{TicketSender.sendBluetooth(new TicketSender.Transfer(){public void connect()throws Exception{socket.connect();deadline.cancel(false);timeout.schedule(()->{try{socket.close();}catch(IOException ignored){}},Math.max(20000L,((bytes.length+127L)/128L)*150L+12000L),TimeUnit.MILLISECONDS);}public OutputStream output()throws Exception{return socket.getOutputStream();}public void close()throws Exception{socket.close();}},bytes,()->preferences.getBoolean("enabled",false)&&preferences.getLong("epoch",0)==epoch&&"bluetooth".equals(preferences.getString("transport","usb"))&&address.equals(preferences.getString("bluetooth-device","")),Thread::sleep);}
  finally{deadline.cancel(false);timeout.shutdownNow();}
 }
}
