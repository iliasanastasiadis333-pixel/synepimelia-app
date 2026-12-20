package com.synepimelia.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup.MarginLayoutParams;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private boolean booting;
    private int statusBarColor;
    private int navigationBarColor;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BootPlugin.class);
        super.onCreate(savedInstanceState);
        showBootColors();

        // Από το Android 15 το Capacitor αφήνει χώρο μόνο για τις μπάρες του κινητού, όχι για το
        // πληκτρολόγιο, που έτσι σκέπαζε το πεδίο γραφής. Εδώ μετράει και το πληκτρολόγιο.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return;

        View webView = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()
            );
            MarginLayoutParams params = (MarginLayoutParams) view.getLayoutParams();
            params.setMargins(insets.left, insets.top, insets.right, insets.bottom);
            view.setLayoutParams(params);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(webView);
    }

    // Όσο φορτώνει η σελίδα, όλη η οθόνη (και πίσω από τις μπάρες) έχει τα χρώματα του λογότυπου.
    private void showBootColors() {
        booting = true;
        Window window = getWindow();
        window.setBackgroundDrawableResource(R.drawable.boot_background);
        // Αλλιώς το κενό WebView είναι άσπρο ώσπου να ζωγραφιστεί η σελίδα.
        getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            statusBarColor = window.getStatusBarColor();
            navigationBarColor = window.getNavigationBarColor();
            window.setStatusBarColor(getColor(R.color.bootTop));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) window.setNavigationBarColor(getColor(R.color.bootBottom));
        }
        // Αν η σελίδα δεν απαντήσει (π.χ. χωρίς internet), γυρίζουμε μόνοι μας στο κανονικό.
        new Handler(Looper.getMainLooper()).postDelayed(this::endBootColors, 8000);
    }

    void endBootColors() {
        if (!booting) return;
        booting = false;
        Window window = getWindow();
        window.setBackgroundDrawableResource(R.color.appBackground);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            window.setStatusBarColor(statusBarColor);
            window.setNavigationBarColor(navigationBarColor);
        }
    }
}
