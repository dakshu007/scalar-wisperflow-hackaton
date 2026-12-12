package app.unisay;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The home screen widgets: "Today at home", "This month" and "Talk".
 * The app writes what they show (plain text, worked out in the web layer) with UnisayNative.setWidgets;
 * a tap opens the app, which reads the answer aloud (or starts listening, for Talk).
 * Nothing here may ever crash the launcher or the app.
 */
public final class Widgets {
    static final String PREFS = "unisay.widgets";
    static final String EXTRA = "app.unisay.widget";

    private Widgets() { }

    /** Saves what the widgets show and redraws every one on the home screen. */
    static void save(Context ctx, String json) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply();
        } catch (Throwable ignored) { }
        updateAll(ctx);
    }

    static void updateAll(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            if (mgr == null) return;
            draw(ctx, mgr, mgr.getAppWidgetIds(new ComponentName(ctx, TodayWidget.class)), "today");
            draw(ctx, mgr, mgr.getAppWidgetIds(new ComponentName(ctx, MonthWidget.class)), "month");
            draw(ctx, mgr, mgr.getAppWidgetIds(new ComponentName(ctx, TalkWidget.class)), "talk");
        } catch (Throwable ignored) { }
    }

    static void draw(Context ctx, AppWidgetManager mgr, int[] ids, String kind) {
        if (ids == null || ids.length == 0) return;
        for (int id : ids) {
            try {
                mgr.updateAppWidget(id, views(ctx, kind));
            } catch (Throwable ignored) { }
        }
    }

    private static JSONObject data(Context ctx) {
        try {
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String s = p.getString("data", null);
            return s == null ? new JSONObject() : new JSONObject(s);
        } catch (Throwable e) {
            return new JSONObject();
        }
    }

    private static String lines(JSONObject part) {
        JSONArray arr = part == null ? null : part.optJSONArray("lines");
        if (arr == null || arr.length() == 0) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < arr.length() && i < 4; i++) {
            String line = arr.optString(i, "");
            if (line.isEmpty()) continue;
            if (b.length() > 0) b.append('\n');
            b.append(line);
        }
        return b.toString();
    }

    static RemoteViews views(Context ctx, String kind) {
        String pkg = ctx.getPackageName();
        JSONObject all = data(ctx);
        RemoteViews v;
        if ("today".equals(kind)) {
            v = new RemoteViews(pkg, R.layout.widget_today);
            JSONObject t = all.optJSONObject("today");
            if (t != null) {
                v.setTextViewText(R.id.widget_date, t.optString("date", ""));
                String l = lines(t);
                if (!l.isEmpty()) v.setTextViewText(R.id.widget_lines, l);
            }
        } else if ("month".equals(kind)) {
            v = new RemoteViews(pkg, R.layout.widget_month);
            JSONObject m = all.optJSONObject("month");
            if (m != null) {
                String title = m.optString("title", "");
                if (!title.isEmpty()) v.setTextViewText(R.id.widget_title, title);
                String total = m.optString("total", "");
                if (!total.isEmpty()) v.setTextViewText(R.id.widget_total, total);
                String l = lines(m);
                if (!l.isEmpty()) v.setTextViewText(R.id.widget_lines, l);
            }
        } else {
            v = new RemoteViews(pkg, R.layout.widget_talk);
        }
        v.setOnClickPendingIntent(R.id.widget_root, open(ctx, kind));
        return v;
    }

    /** Opens the app with what the tap asked for: "today" and "month" are read aloud, "talk" starts listening. */
    private static PendingIntent open(Context ctx, String kind) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setAction("app.unisay.WIDGET_" + kind);
        i.putExtra(EXTRA, kind);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int code = "today".equals(kind) ? 41 : "month".equals(kind) ? 42 : 43;
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
