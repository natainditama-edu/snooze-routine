package com.snoozeroutine.app;

import android.Manifest;
import android.app.AppOpsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import org.json.JSONException;

@CapacitorPlugin(
    name = "SnoozeNativeLocker",
    permissions = {
        @Permission(
            alias = "camera",
            strings = { Manifest.permission.CAMERA }
        ),
        @Permission(
            alias = "microphone",
            strings = {
                Manifest.permission.RECORD_AUDIO,
                Manifest.permission.MODIFY_AUDIO_SETTINGS
            }
        )
    }
)
public class SnoozeLockerPlugin extends Plugin {

    @Override
    public void load() {
        super.load();
        SnoozeLockerService.setInterceptListener(
            (packageName, appId, count, timestamp) -> {
                JSObject payload = new JSObject();
                payload.put("packageName", packageName);
                payload.put("appId", appId);
                payload.put("interceptCount", count);
                payload.put("timestamp", timestamp);
                notifyListeners("blockedAppIntercepted", payload);
            }
        );
    }

    @PluginMethod
    public void getNativeStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject result = new JSObject();
        result.put("isNativeAndroid", true);
        result.put("usageAccessGranted", hasUsageStatsPermission(ctx));
        result.put("overlayPermissionGranted", Settings.canDrawOverlays(ctx));
        result.put(
            "cameraGranted",
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        );
        result.put(
            "microphoneGranted",
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) ==
                PackageManager.PERMISSION_GRANTED
        );
        result.put("serviceRunning", SnoozeLockerService.isServiceRunning());
        result.put("interceptCount", SnoozeLockerService.getInterceptCount());
        result.put("lastBlockedPackage", SnoozeLockerService.getLastBlockedPackage());
        call.resolve(result);
    }

    @PluginMethod
    public void requestUsageAccess(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            intent.setData(Uri.parse("package:" + ctx.getPackageName()));
            ctx.startActivity(intent);
        } catch (Exception ignored) {
            Intent fallback = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(fallback);
        }
        JSObject res = new JSObject();
        res.put("opened", true);
        call.resolve(res);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:" + ctx.getPackageName())
        );
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);
        JSObject res = new JSObject();
        res.put("opened", true);
        call.resolve(res);
    }

    @PluginMethod
    public void requestMediaPermissions(PluginCall call) {
        if (
            getPermissionState("camera") == PermissionState.GRANTED &&
            getPermissionState("microphone") == PermissionState.GRANTED
        ) {
            JSObject res = new JSObject();
            res.put("cameraGranted", true);
            res.put("microphoneGranted", true);
            call.resolve(res);
            return;
        }
        requestPermissionForAliases(
            new String[] { "camera", "microphone" },
            call,
            "mediaPermissionsCallback"
        );
    }

    @PermissionCallback
    private void mediaPermissionsCallback(PluginCall call) {
        JSObject res = new JSObject();
        res.put("cameraGranted", getPermissionState("camera") == PermissionState.GRANTED);
        res.put("microphoneGranted", getPermissionState("microphone") == PermissionState.GRANTED);
        call.resolve(res);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.parse("package:" + ctx.getPackageName())
        );
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);
        JSObject res = new JSObject();
        res.put("opened", true);
        call.resolve(res);
    }

    @PluginMethod
    public void startLockEnforcement(PluginCall call) {
        Context ctx = getContext();
        JSArray rawApps = call.getArray("lockedApps");
        ArrayList<String> appList = new ArrayList<>();
        if (rawApps != null) {
            for (int i = 0; i < rawApps.length(); i++) {
                try {
                    String val = rawApps.getString(i);
                    if (val != null && !val.isEmpty()) {
                        appList.add(val);
                    }
                } catch (JSONException ignored) {}
            }
        }

        String title = call.getString("notificationTitle", "SnoozeRoutine Sleep Lock");
        String body = call.getString(
            "notificationBody",
            "Night social media blocker is active."
        );

        Intent serviceIntent = new Intent(ctx, SnoozeLockerService.class);
        serviceIntent.setAction(SnoozeLockerService.ACTION_START);
        serviceIntent.putStringArrayListExtra(SnoozeLockerService.EXTRA_LOCKED_APPS, appList);
        serviceIntent.putExtra(SnoozeLockerService.EXTRA_NOTIF_TITLE, title);
        serviceIntent.putExtra(SnoozeLockerService.EXTRA_NOTIF_BODY, body);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ctx.startForegroundService(serviceIntent);
        } else {
            ctx.startService(serviceIntent);
        }

        JSObject res = new JSObject();
        res.put("started", true);
        res.put("serviceRunning", true);
        call.resolve(res);
    }

    @PluginMethod
    public void stopLockEnforcement(PluginCall call) {
        Context ctx = getContext();
        Intent stopIntent = new Intent(ctx, SnoozeLockerService.class);
        stopIntent.setAction(SnoozeLockerService.ACTION_STOP);
        ctx.stopService(stopIntent);

        JSObject res = new JSObject();
        res.put("stopped", true);
        call.resolve(res);
    }

    private boolean hasUsageStatsPermission(Context context) {
        AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
        if (appOps == null) {
            return false;
        }
        int mode;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            mode = appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.getPackageName()
            );
        } else {
            mode = appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.getPackageName()
            );
        }
        return mode == AppOpsManager.MODE_ALLOWED;
    }
}
