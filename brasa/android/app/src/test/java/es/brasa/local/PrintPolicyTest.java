package es.brasa.local;
import org.junit.Test;import static org.junit.Assert.*;
public class PrintPolicyTest {
 @Test public void noNeverQueuesAutomaticPaper(){assertEquals("skipped",PrintPolicy.automaticState(false,true,0,0));assertEquals("skipped",PrintPolicy.automaticState(true,false,0,0));}
 @Test public void reactivatingDoesNotPrintAnEarlierGeneration(){assertEquals("skipped",PrintPolicy.automaticState(true,true,0,1));assertEquals("waiting",PrintPolicy.automaticState(true,true,1,1));}
 @Test public void manualPrintingAlsoRequiresYes(){try{PrintPolicy.requireManualEnabled(false);fail();}catch(IllegalStateException expected){}PrintPolicy.requireManualEnabled(true);}
}
