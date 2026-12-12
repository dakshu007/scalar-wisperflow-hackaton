package app.unisay;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.OpenableColumns;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.util.Base64;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/**
 * Small native bridge for the parts of the app the web layer cannot do well:
 * crisp haptics, status/navigation bar colours that follow the in-app theme,
 * and handing a note (with its voice file) straight to a person's WhatsApp chat.
 */
@CapacitorPlugin(name = "UnisayNative")
public class UnisayNative extends Plugin {

    private Vibrator vibrator() {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager manager = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return manager != null ? manager.getDefaultVibrator() : null;
        }
        return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void haptic(PluginCall call) {
        String kind = call.getString("kind", "tick");
        getActivity().runOnUiThread(() -> {
            try {
                Vibrator v = vibrator();
                if (v != null && v.hasVibrator() && Build.VERSION.SDK_INT >= 29) {
                    int effect;
                    switch (kind) {
                        case "light": effect = VibrationEffect.EFFECT_CLICK; break;
                        case "medium": case "heavy": effect = VibrationEffect.EFFECT_HEAVY_CLICK; break;
                        case "success": effect = VibrationEffect.EFFECT_DOUBLE_CLICK; break;
                        default: effect = VibrationEffect.EFFECT_TICK;
                    }
                    v.vibrate(VibrationEffect.createPredefined(effect));
                } else {
                    View view = getBridge().getWebView();
                    int constant = "medium".equals(kind) || "heavy".equals(kind) ? HapticFeedbackConstants.LONG_PRESS
                        : "tick".equals(kind) ? HapticFeedbackConstants.CLOCK_TICK : HapticFeedbackConstants.VIRTUAL_KEY;
                    view.performHapticFeedback(constant);
                }
            } catch (Exception ignored) {
                // Haptics are a nicety; never fail the call.
            }
            call.resolve();
        });
    }

    private static final int MAX_SHARED_BYTES = 12 * 1024 * 1024;
    private static final String TAKEN = "app.unisay.taken";

    /**
     * Something was shared into Unisay from another app: a helper's WhatsApp reply, as text
     * or as one audio file (her voice note). Capacitor hands the launch intent here too, so a
     * share that opens the app from cold arrives the same way. The web layer gets a "share"
     * event, kept until it is listening. Nothing here may ever crash the app.
     */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        // A tap on a home screen widget: the web layer reads the answer aloud, or starts listening.
        try {
            String widget = intent == null ? null : intent.getStringExtra(Widgets.EXTRA);
            if (widget != null
                && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0
                && !intent.getBooleanExtra(TAKEN, false)) {
                intent.putExtra(TAKEN, true);
                JSObject w = new JSObject();
                w.put("action", widget);
                notifyListeners("widget", w, true);
                return;
            }
        } catch (Throwable ignored) { }
        try {
            if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
            // Reopened from the recent-apps list: the old share must not arrive a second time.
            if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
            if (intent.getBooleanExtra(TAKEN, false)) return;
            intent.putExtra(TAKEN, true);
            final CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            @SuppressWarnings("deprecation")
            final Uri uri = (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM);
            final String type = intent.getType();
            new Thread(() -> readShare(text, uri, type)).start();
        } catch (Throwable ignored) {
            // A share we cannot read is dropped.
        }
    }

    private void readShare(CharSequence text, Uri uri, String type) {
        try {
            final JSObject out = new JSObject();
            if (text != null && text.length() > 0) out.put("text", text.toString());
            // Only a file another app hands over through its own provider: never a raw path, never Unisay's own files.
            boolean ours = uri != null && (getContext().getPackageName() + ".fileprovider").equals(uri.getAuthority());
            if (uri != null && "content".equals(uri.getScheme()) && !ours) {
                String mime = type;
                try {
                    String resolved = getContext().getContentResolver().getType(uri);
                    if (resolved != null) mime = resolved;
                } catch (Throwable ignored) { }
                String name = "";
                try (Cursor c = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        String n = c.getString(0);
                        if (n != null) name = n;
                    }
                } catch (Throwable ignored) { }
                boolean audio = (mime != null && (mime.startsWith("audio/") || mime.equals("application/ogg")))
                    || name.toLowerCase().matches(".*\\.(opus|ogg|oga|m4a|mp3|amr|wav|aac)$");
                if (audio) {
                    try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                        if (in != null) {
                            ByteArrayOutputStream buf = new ByteArrayOutputStream();
                            byte[] chunk = new byte[16384];
                            int n;
                            boolean tooBig = false;
                            while ((n = in.read(chunk)) > 0) {
                                if (buf.size() + n > MAX_SHARED_BYTES) { tooBig = true; break; }
                                buf.write(chunk, 0, n);
                            }
                            if (!tooBig && buf.size() > 0) {
                                out.put("audio", Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP));
                                out.put("mime", mime != null ? mime : "");
                                out.put("name", name);
                            }
                        }
                    }
                }
            }
            if (!out.has("text") && !out.has("audio")) return;
            if (getActivity() == null) return;
            getActivity().runOnUiThread(() -> {
                try {
                    notifyListeners("share", out, true);
                } catch (Throwable ignored) { }
            });
        } catch (Throwable ignored) {
            // A share we cannot read is dropped.
        }
    }

    private boolean installed(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    /**
     * Opens WhatsApp on one person's chat with the note ready to send.
     * With "audio" (a base64 MP3) the voice note is attached as a file; without it the text
     * is pre-filled. "phone" is digits with the country code; empty lets the user pick a chat.
     */
    @PluginMethod
    public void shareWhatsApp(PluginCall call) {
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        String audio = call.getString("audio", "");
        String name = call.getString("name", "Unisay-note.mp3");
        try {
            Context ctx = getContext();
            String pkg = installed("com.whatsapp") ? "com.whatsapp" : installed("com.whatsapp.w4b") ? "com.whatsapp.w4b" : null;
            if (pkg == null) {
                call.reject("WhatsApp is not installed");
                return;
            }
            boolean withAudio = audio != null && !audio.isEmpty();
            Intent intent;
            if (withAudio) {
                File dir = new File(ctx.getCacheDir(), "notes");
                if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("no cache folder");
                // Every send gets its own file: a later note to the same person must never overwrite a file
                // WhatsApp may still be reading. Files older than two days are cleared.
                try {
                    File[] old = dir.listFiles();
                    long cutoff = System.currentTimeMillis() - 2L * 24 * 60 * 60 * 1000;
                    if (old != null) for (File f : old) if (f.lastModified() < cutoff) f.delete();
                } catch (Exception ignored) { }
                String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
                int dot = safe.lastIndexOf('.');
                String stamp = "-" + (System.currentTimeMillis() / 1000);
                safe = dot > 0 ? safe.substring(0, dot) + stamp + safe.substring(dot) : safe + stamp + ".mp3";
                File file = new File(dir, safe);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(Base64.decode(audio, Base64.DEFAULT));
                }
                Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", file);
                intent = new Intent(Intent.ACTION_SEND);
                intent.setType("audio/mpeg");
                intent.putExtra(Intent.EXTRA_STREAM, uri);
                intent.putExtra(Intent.EXTRA_TEXT, text);
                if (phone != null && !phone.isEmpty()) intent.putExtra("jid", phone + "@s.whatsapp.net");
                intent.setClipData(ClipData.newRawUri("Unisay voice note", uri));
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                Uri uri = Uri.parse("https://wa.me/" + (phone == null ? "" : phone) + "?text=" + Uri.encode(text));
                intent = new Intent(Intent.ACTION_VIEW, uri);
            }
            intent.setPackage(pkg);
            getActivity().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("audio", withAudio);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not open WhatsApp", e);
        }
    }

    /** What the home screen widgets show: { today: { date, lines[] }, month: { title, total, lines[] } }. */
    @PluginMethod
    public void setWidgets(PluginCall call) {
        try {
            JSObject data = call.getData();
            Widgets.save(getContext(), data == null ? "{}" : data.toString());
        } catch (Throwable ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void setChrome(PluginCall call) {
        String color = call.getString("color", "#F4F3EF");
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        getActivity().runOnUiThread(() -> {
            try {
                int c = Color.parseColor(color);
                Window window = getActivity().getWindow();
                window.getDecorView().setBackgroundColor(c);
                window.setStatusBarColor(c);
                window.setNavigationBarColor(c);
                WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
                bars.setAppearanceLightStatusBars(!dark);
                bars.setAppearanceLightNavigationBars(!dark);
            } catch (Exception ignored) {
                // Keep the current colours if the value is invalid.
            }
            call.resolve();
        });
    }
}
