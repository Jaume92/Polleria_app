package es.brasa.local;
/** Explicit No is a business choice, not a temporary USB failure. */
public final class PrintPolicy {
 public static String automaticState(boolean enabled,boolean requested,long eventEpoch,long currentEpoch){return enabled&&requested&&eventEpoch==currentEpoch?"waiting":"skipped";}
 public static void requireManualEnabled(boolean enabled){if(!enabled)throw new IllegalStateException("Activa Utilizar impresora: Sí antes de reimprimir");}
}
