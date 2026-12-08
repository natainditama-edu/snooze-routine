package com.snoozeroutine.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public class SnoozeLockerService extends Service {

    public static final String ACTION_START = "com.snoozeroutine.app.START_LOCK";
    public static final String ACTION_STOP = "com.snoozeroutine.app.STOP_LOCK";
    public static final String EXTRA_LOCKED_APPS = "locked_apps";
    public static final String EXTRA_NOTIF_TITLE = "notif_title";
    public static final String EXTRA_NOTIF_BODY = "notif_body";

    public interface InterceptListener {
        void onIntercept(String packageName, String appId, int count, long timestamp);
    }

    private static final String CHANNEL_ID = "snooze_night_locker_channel";
    private static final int NOTIFICATION_ID = 2301;
    private static final long POLL_INTERVAL_MS = 600L;

    private static volatile boolean isRunning = false;
    private static volatile int interceptCount = 0;
    private static volatile String lastBlockedPackage = null;
    private static volatile InterceptListener interceptListener = null;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> blockedPackages = new HashSet<>();
    private final Map<String, String> packageToAppId = new HashMap<>();
    private long lastInterceptTimeMs = 0L;

    private final Runnable checkForegroundTask = new Runnable() {
        @Override
        public void run() {
            if (!isRunning) {
                return;
            }
            inspectForegroundApp();
            handler.postDelayed(this, POLL_INTERVAL_MS);
        }
    };

    public static boolean isServiceRunning() {
        return isRunning;
    }

    public static int getInterceptCount() {
        return interceptCount;
    }

    public static String getLastBlockedPackage() {
        return lastBlockedPackage;
    }

    public static void setInterceptListener(InterceptListener listener) {
        interceptListener = listener;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopEnforcement();
            return START_NOT_STICKY;
        }

        ArrayList<String> appIds = intent != null
            ? intent.getStringArrayListExtra(EXTRA_LOCKED_APPS)
            : null;
        String title = intent != null && intent.getStringExtra(EXTRA_NOTIF_TITLE) != null
            ? intent.getStringExtra(EXTRA_NOTIF_TITLE)
            : "SnoozeRoutine Sleep Lock Active";
        String body = intent != null && intent.getStringExtra(EXTRA_NOTIF_BODY) != null
            ? intent.getStringExtra(EXTRA_NOTIF_BODY)
            : "Social media apps are locked during your bedtime schedule.";

        rebuildBlockedPackageSet(appIds);

        Notification notification = buildForegroundNotification(title, body);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        isRunning = true;
        handler.removeCallbacks(checkForegroundTask);
        handler.post(checkForegroundTask);

        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        handler.removeCallbacks(checkForegroundTask);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void stopEnforcement() {
        isRunning = false;
        handler.removeCallbacks(checkForegroundTask);
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void rebuildBlockedPackageSet(ArrayList<String> appIds) {
        blockedPackages.clear();
        packageToAppId.clear();

        Set<String> activeIds = new HashSet<>();
        if (appIds == null || appIds.isEmpty()) {
            activeIds.add("tiktok");
            activeIds.add("instagram");
            activeIds.add("youtube");
            activeIds.add("x");
            activeIds.add("threads");
            activeIds.add("facebook");
            activeIds.add("reddit");
            activeIds.add("snapchat");
            activeIds.add("pinterest");
            activeIds.add("twitch");
        } else {
            activeIds.addAll(appIds);
        }

        if (activeIds.contains("tiktok")) {
            registerBlocked("com.zhiliaoapp.musically", "tiktok");
            registerBlocked("com.ss.android.ugc.trill", "tiktok");
            registerBlocked("com.zhiliaoapp.musically.go", "tiktok");
        }
        if (activeIds.contains("instagram")) {
            registerBlocked("com.instagram.android", "instagram");
            registerBlocked("com.instagram.lite", "instagram");
        }
        if (activeIds.contains("youtube")) {
            registerBlocked("com.google.android.youtube", "youtube");
        }
        if (activeIds.contains("x")) {
            registerBlocked("com.twitter.android", "x");
            registerBlocked("com.twitter.android.lite", "x");
        }
        if (activeIds.contains("threads")) {
            registerBlocked("com.instagram.barcelona", "threads");
        }
        if (activeIds.contains("facebook")) {
            registerBlocked("com.facebook.katana", "facebook");
            registerBlocked("com.facebook.lite", "facebook");
        }
        if (activeIds.contains("reddit")) {
            registerBlocked("com.reddit.frontpage", "reddit");
        }
        if (activeIds.contains("snapchat")) {
            registerBlocked("com.snapchat.android", "snapchat");
        }
        if (activeIds.contains("pinterest")) {
            registerBlocked("com.pinterest", "pinterest");
        }
        if (activeIds.contains("twitch")) {
            registerBlocked("tv.twitch.android.app", "twitch");
        }
        if (activeIds.contains("whatsapp")) {
            registerBlocked("com.whatsapp", "whatsapp");
            registerBlocked("com.whatsapp.w4b", "whatsapp");
        }
        if (activeIds.contains("telegram")) {
            registerBlocked("org.telegram.messenger", "telegram");
            registerBlocked("org.telegram.messenger.web", "telegram");
        }
        if (activeIds.contains("discord")) {
            registerBlocked("com.discord", "discord");
        }
        if (activeIds.contains("line")) {
            registerBlocked("jp.naver.line.android", "line");
        }
    }

    private void registerBlocked(String pkg, String appId) {
        blockedPackages.add(pkg);
        packageToAppId.put(pkg, appId);
    }

    private void inspectForegroundApp() {
        UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
        if (usm == null) {
            return;
        }

        long now = System.currentTimeMillis();
        UsageEvents events = usm.queryEvents(now - 5000L, now);
        if (events == null) {
            return;
        }

        UsageEvents.Event event = new UsageEvents.Event();
        String latestForegroundPkg = null;
        long latestTimestamp = 0L;

        while (events.hasNextEvent()) {
            events.getNextEvent(event);
            int type = event.getEventType();
            if (
                type == UsageEvents.Event.ACTIVITY_RESUMED ||
                type == UsageEvents.Event.MOVE_TO_FOREGROUND
            ) {
                if (event.getTimeStamp() >= latestTimestamp) {
                    latestTimestamp = event.getTimeStamp();
                    latestForegroundPkg = event.getPackageName();
                }
            }
        }

        if (
            latestForegroundPkg != null &&
            !latestForegroundPkg.equals(getPackageName()) &&
            blockedPackages.contains(latestForegroundPkg)
        ) {
            if (now - lastInterceptTimeMs < 1200L) {
                return;
            }
            lastInterceptTimeMs = now;
            lastBlockedPackage = latestForegroundPkg;
            interceptCount += 1;

            Intent lockIntent = new Intent(this, MainActivity.class);
            lockIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT |
                Intent.FLAG_ACTIVITY_CLEAR_TOP
            );
            lockIntent.putExtra("intercepted_package", latestForegroundPkg);
            startActivity(lockIntent);

            InterceptListener listener = interceptListener;
            if (listener != null) {
                String mappedId = packageToAppId.get(latestForegroundPkg);
                listener.onIntercept(
                    latestForegroundPkg,
                    mappedId != null ? mappedId : "unknown",
                    interceptCount,
                    now
                );
            }
        }
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "SnoozeRoutine Night Locker",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps Sleep Mode lock active against late-night scrolling.");
            channel.setShowBadge(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildForegroundNotification(String title, String body) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(body)
            .setSmallIcon(R.drawable.ic_stat_snooze)
            .setColor(0xFF5E6AD2)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(pendingIntent)
            .build();
    }
}
