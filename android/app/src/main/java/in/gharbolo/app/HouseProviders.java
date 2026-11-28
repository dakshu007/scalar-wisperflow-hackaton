package in.gharbolo.app;

import android.app.AlertDialog;
import android.graphics.Color;
import android.os.Build;
import android.text.InputType;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "HouseProviders")
public class HouseProviders extends Plugin {
    private final ExecutorService io = Executors.newFixedThreadPool(2);
    private ProviderVault vault;

    @Override public void load() { vault = new ProviderVault(getContext()); }
    @Override protected void handleOnDestroy() { io.shutdownNow(); }

    private String provider(PluginCall call) {
        String value = call.getString("provider", "");
        if (value.equals("chat") || value.equals("voice")) return value;
        call.reject("Unknown provider.");
        return null;
    }

    @PluginMethod public void status(PluginCall call) {
        call.resolve(new JSObject().put("chat", vault.has("chat")).put("voice", vault.has("voice")));
    }

    private String error(Exception ex) {
        if (ex instanceof ProviderClient.ProviderError) return ex.getMessage();
        if (ex instanceof java.net.SocketTimeoutException) return "The connection timed out. Try again.";
        if (ex instanceof java.io.IOException) return "Connection failed. Check your network and try again.";
        return "Could not open this connection. Check your credentials in Settings.";
    }

    @PluginMethod public void remove(PluginCall call) {
        String p = provider(call);
        if (p != null) io.execute(() -> {
            try { vault.remove(p); call.resolve(); }
            catch (Exception ex) { call.reject(error(ex)); }
        });
    }

    @PluginMethod public void test(PluginCall call) {
        String p = provider(call);
        if (p != null) io.execute(() -> {
            try { ProviderClient.test(p, vault.load(p)); call.resolve(); }
            catch (Exception ex) { call.reject(error(ex)); }
        });
    }

    @PluginMethod public void request(PluginCall call) {
        String p = provider(call);
        if (p != null) io.execute(() -> {
            try {
                JSONObject credentials = vault.load(p);
                if (p.equals("voice")) call.resolve(ProviderClient.voice(credentials));
                else call.resolve(ProviderClient.chat(credentials, call.getArray("messages"), call.getString("mode", "chat")));
            } catch (Exception ex) { call.reject(error(ex)); }
        });
    }

    @PluginMethod public void configure(PluginCall call) {
        String p = provider(call);
        if (p == null) return;
        io.execute(() -> {
            try {
                JSONObject existing = vault.load(p);
                getActivity().runOnUiThread(() -> openEditor(call, p, existing));
            } catch (Exception ex) { call.reject(error(ex)); }
        });
    }

    private int dp(int n) { return Math.round(n * getContext().getResources().getDisplayMetrics().density); }

    private void openEditor(PluginCall call, String p, JSONObject existing) {
        boolean voice = p.equals("voice");
        LinearLayout form = new LinearLayout(getActivity());
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(24), dp(12), dp(24), dp(4));
        EditText key = field(form, "API key", true);
        key.setHint(existing.has("key") ? "Leave blank to keep saved key" : "Paste your API key");
        EditText detail = field(form, voice ? "Agent ID" : "Claude model", false);
        detail.setText(existing.optString("detail", voice ? "" : ProviderClient.DEFAULT_MODEL));
        if (voice) detail.setHint("agent_…");
        TextView feedback = new TextView(getActivity());
        feedback.setTextColor(Color.LTGRAY);
        feedback.setPadding(0, dp(10), 0, 0);
        feedback.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        form.addView(feedback);
        AlertDialog dialog = new AlertDialog.Builder(getActivity(), AlertDialog.THEME_DEVICE_DEFAULT_DARK)
            .setTitle(voice ? "ElevenLabs voice" : "Claude chat")
            .setMessage(voice ? "Check your agent by requesting a voice session link." : "Test the key and model with a short Claude reply.")
            .setView(form).setPositiveButton("Test & save", null)
            .setNegativeButton("Cancel", (d, w) -> call.resolve(new JSObject().put("saved", false)))
            .setOnCancelListener(d -> call.resolve(new JSObject().put("saved", false))).create();
        dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String typed = key.getText().toString().trim();
            String secret = typed.isEmpty() ? existing.optString("key") : typed;
            String id = detail.getText().toString().trim();
            if (secret.isEmpty() || id.isEmpty()) { feedback.setText("Enter the API key and " + (voice ? "agent ID." : "model.")); return; }
            v.setEnabled(false);
            key.setEnabled(false);
            detail.setEnabled(false);
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(false);
            dialog.setCancelable(false);
            feedback.setText("Testing connection…");
            io.execute(() -> {
                try {
                    JSONObject credentials = new JSONObject().put("key", secret).put("detail", id);
                    ProviderClient.test(p, credentials);
                    vault.save(p, credentials);
                    getActivity().runOnUiThread(() -> { dialog.dismiss(); call.resolve(new JSObject().put("saved", true)); });
                } catch (Exception ex) {
                    getActivity().runOnUiThread(() -> {
                        feedback.setText(error(ex)); v.setEnabled(true); key.setEnabled(true); detail.setEnabled(true);
                        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true); dialog.setCancelable(true);
                    });
                }
            });
        });
    }

    private EditText field(LinearLayout form, String label, boolean secret) {
        TextView title = new TextView(getActivity());
        title.setText(label);
        title.setTextColor(Color.LTGRAY);
        title.setPadding(0, dp(10), 0, dp(2));
        EditText input = new EditText(getActivity());
        input.setId(View.generateViewId());
        title.setLabelFor(input.getId());
        input.setSingleLine(true);
        input.setTextColor(Color.WHITE);
        input.setHintTextColor(Color.GRAY);
        input.setInputType(InputType.TYPE_CLASS_TEXT | (secret ? InputType.TYPE_TEXT_VARIATION_PASSWORD : InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS));
        input.setSaveEnabled(false);
        if (Build.VERSION.SDK_INT >= 26) input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        form.addView(title); form.addView(input);
        return input;
    }

    @PluginMethod public void feedback(PluginCall call) {
        String kind = call.getString("kind", "select");
        int effect = HapticFeedbackConstants.CLOCK_TICK;
        if ("confirm".equals(kind)) effect = Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.VIRTUAL_KEY;
        if ("voice".equals(kind)) effect = HapticFeedbackConstants.LONG_PRESS;
        int selected = effect;
        getActivity().runOnUiThread(() -> {
            getBridge().getWebView().performHapticFeedback(selected);
            call.resolve();
        });
    }
}
