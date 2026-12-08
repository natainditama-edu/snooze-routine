package com.snoozeroutine.app;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int SNOOZE_CANVAS_COLOR = Color.parseColor("#101014");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SnoozeLockerPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getWindow().getDecorView().setBackgroundColor(SNOOZE_CANVAS_COLOR);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(SNOOZE_CANVAS_COLOR);
        }
    }
}
