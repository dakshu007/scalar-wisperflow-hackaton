package app.unisay;

import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(UnisayNative.class);
        // Rebuilt by Android after it closed the app in the background: the share that first opened
        // the app was already handled, and must not be offered a second time.
        try {
            if (savedInstanceState != null && getIntent() != null) getIntent().putExtra("app.unisay.taken", true);
        } catch (Throwable ignored) { }
        super.onCreate(savedInstanceState);

        // Edge-to-edge apps don't get adjustResize for free: lift the app above the
        // on-screen keyboard so the field you're typing in stays visible.
        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.navigationBars());
            int lift = Math.max(0, ime.bottom - bars.bottom);
            if (v.getPaddingBottom() != lift) v.setPadding(0, 0, 0, lift);
            return insets;
        });
    }
}
