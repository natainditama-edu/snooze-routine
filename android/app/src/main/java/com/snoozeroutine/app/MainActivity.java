package com.snoozeroutine.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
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

        if (Build.VERSION.SDK_INT >= 35) {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.dark(SNOOZE_CANVAS_COLOR),
                SystemBarStyle.dark(SNOOZE_CARD_COLOR)
            );
        } else {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        }

        applyDarkSystemBars();

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(SNOOZE_CANVAS_COLOR);
            if (Build.VERSION.SDK_INT >= 35) {
                ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                    Insets sysBars = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars() |
                        WindowInsetsCompat.Type.displayCutout()
                    );
                    Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                    int bottomInset = Math.max(sysBars.bottom, ime.bottom);
                    view.setPadding(sysBars.left, sysBars.top, sysBars.right, bottomInset);
                    return WindowInsetsCompat.CONSUMED;
                });
                ViewCompat.requestApplyInsets(contentView);
            }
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

    @SuppressWarnings("deprecation")
    private void applyDarkSystemBars() {
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(SNOOZE_CANVAS_COLOR);
        window.setNavigationBarColor(SNOOZE_CARD_COLOR);

        View decorView = window.getDecorView();
        decorView.setBackgroundColor(SNOOZE_CANVAS_COLOR);

        WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(
            window,
            decorView
        );
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(false);
            insetsController.setAppearanceLightNavigationBars(false);
        }
    }
}
