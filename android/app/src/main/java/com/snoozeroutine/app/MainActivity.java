package com.snoozeroutine.app;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int SNOOZE_CANVAS_COLOR = Color.parseColor("#101014");
    private static final int SNOOZE_CARD_COLOR = Color.parseColor("#1B1B25");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SnoozeLockerPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(SNOOZE_CANVAS_COLOR),
            SystemBarStyle.dark(SNOOZE_CARD_COLOR)
        );

        applyDarkSystemBars();

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(SNOOZE_CANVAS_COLOR);
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() |
                    WindowInsetsCompat.Type.displayCutout() |
                    WindowInsetsCompat.Type.ime()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentView);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(SNOOZE_CANVAS_COLOR);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applyDarkSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyDarkSystemBars();
        }
    }

    private void applyDarkSystemBars() {
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(SNOOZE_CANVAS_COLOR);
        WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(
            getWindow(),
            decorView
        );
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(false);
            insetsController.setAppearanceLightNavigationBars(false);
        }
    }
}
