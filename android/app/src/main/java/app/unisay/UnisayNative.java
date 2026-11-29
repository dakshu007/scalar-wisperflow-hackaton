package app.unisay;

import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small native bridge for the parts of the app feel that the web layer cannot do well:
 * crisp haptics and status/navigation bar colours that follow the in-app theme.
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
