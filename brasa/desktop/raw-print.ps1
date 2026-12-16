$ErrorActionPreference='Stop'
$request=[Console]::In.ReadToEnd() | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace($request.printer)) { throw 'No se ha seleccionado una impresora.' }
$bytes=[Convert]::FromBase64String($request.data)
if ($bytes.Length -lt 1 -or $bytes.Length -gt 1048576) { throw 'Ticket inválido.' }
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class BuenProvechoRawPrinter {
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public class DocInfo { [MarshalAs(UnmanagedType.LPWStr)] public string name; [MarshalAs(UnmanagedType.LPWStr)] public string output; [MarshalAs(UnmanagedType.LPWStr)] public string dataType; }
 [DllImport("winspool.drv",EntryPoint="OpenPrinterW",SetLastError=true,CharSet=CharSet.Unicode)] static extern bool OpenPrinter(string name,out IntPtr handle,IntPtr defaults);
 [DllImport("winspool.drv",EntryPoint="StartDocPrinterW",SetLastError=true,CharSet=CharSet.Unicode)] static extern int StartDocPrinter(IntPtr handle,int level,[In] DocInfo doc);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool WritePrinter(IntPtr handle,byte[] data,int count,out int written);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool EndDocPrinter(IntPtr handle);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool ClosePrinter(IntPtr handle);
 public static int Send(string printer,byte[] bytes) {
  IntPtr h;if(!OpenPrinter(printer,out h,IntPtr.Zero))throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
  try {int job=StartDocPrinter(h,1,new DocInfo{name="Buen Provecho - Ticket",dataType="RAW"});if(job==0)throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
   try {int written;if(!WritePrinter(h,bytes,bytes.Length,out written))throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());if(written!=bytes.Length)throw new Exception("El ticket no se envió completo.");}
   finally{if(!EndDocPrinter(h))throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());}return job;
  }finally{ClosePrinter(h);}
 }
}
'@
$job=[BuenProvechoRawPrinter]::Send([string]$request.printer,$bytes)
@{jobId=$job} | ConvertTo-Json -Compress
