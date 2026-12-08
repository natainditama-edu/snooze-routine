package com.snoozeroutine.app;

import android.Manifest;
import android.app.Activity;
import android.app.AppOpsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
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
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import org.json.JSONException;
import org.json.JSONObject;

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
    public void getDeviceIdentifier(PluginCall call) {
        Context ctx = getContext();
        String rawAndroidId = Settings.Secure.getString(
            ctx.getContentResolver(),
            Settings.Secure.ANDROID_ID
        );
        JSObject res = new JSObject();
        if (rawAndroidId == null || rawAndroidId.trim().isEmpty()) {
            res.put("deviceId", JSONObject.NULL);
            call.resolve(res);
            return;
        }
        String scoped = rawAndroidId.trim() + ":" + ctx.getPackageName();
        res.put("deviceId", sha256Hex(scoped));
        call.resolve(res);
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
        result.put("notificationsGranted", hasNotificationPermission(ctx));
        result.put("serviceRunning", SnoozeLockerService.isServiceRunning());
        result.put("interceptCount", SnoozeLockerService.getInterceptCount());
        result.put("lastBlockedPackage", SnoozeLockerService.getLastBlockedPackage());
        call.resolve(result);
    }

    @PluginMethod
    public void requestUsageAccess(PluginCall call) {
        launchSettingsOnUiThread(
            call,
            new Intent[] {
                new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).setData(
                    Uri.parse("package:" + getContext().getPackageName())
                ),
                new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS),
                new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName())
                ),
            }
        );
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        launchSettingsOnUiThread(
            call,
            new Intent[] {
                new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName())
                ),
                new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION),
                new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName())
                ),
            }
        );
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
        launchSettingsOnUiThread(
            call,
            new Intent[] {
                new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName())
                ),
            }
        );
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

    private void launchSettingsOnUiThread(PluginCall call, Intent[] candidates) {
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("opened", false);
            call.resolve(res);
            return;
        }

        activity.runOnUiThread(() -> {
            boolean launched = false;
            for (Intent intent : candidates) {
                try {
                    activity.startActivity(intent);
                    launched = true;
                    break;
                } catch (Exception ignored) {
                    // Try next fallback Settings intent
                }
            }
            JSObject res = new JSObject();
            res.put("opened", launched);
            call.resolve(res);
        });
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ignored) {
            return null;
        }
    }

    private boolean hasNotificationPermission(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return (
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
            );
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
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
