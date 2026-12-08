package app.unisay;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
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
import java.io.File;
import java.io.FileOutputStream;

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
                File file = new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_"));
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
