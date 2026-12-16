package es.brasa.local;
import org.junit.Test;import static org.junit.Assert.*;import org.json.*;import java.util.*;
public class ReceiptLayoutTest {
 JSONObject order(long price)throws Exception{return new JSONObject().put("id",1234).put("status",3).put("name","María López").put("date","2026-11-01").put("time","13:30").put("lines",new JSONArray().put(new JSONObject().put("name","Producto de prueba").put("qty",1).put("price",price)));}
 @Test public void approvedHeaderAndTaxArithmetic()throws Exception{String text=new String(ReceiptFormatter.format(new JSONObject().put("order",order(1750)).put("settings",new JSONObject())),java.nio.charset.Charset.forName("windows-1252"));for(String label:new String[]{"BUEN PROVECHO","Pollos asados","y comidas caseras","9198408H","924554625","FACTURA PROFORMA","14,46 €","3,04 €","17,50 €"})assertTrue(label,text.contains(label));}
 @Test public void rowsFit58mmAndHtmlEscapesCustomerText()throws Exception{JSONObject o=order(1710).put("name","Cliente <script>");for(ReceiptFormatter.Row row:ReceiptFormatter.rows(o,new JSONObject()))assertTrue(row.text,row.text.length()<=32);String html=ReceiptFormatter.html(o,new JSONObject());assertFalse(html.contains("<script>"));assertTrue(html.contains("&lt;script&gt;"));}
}
