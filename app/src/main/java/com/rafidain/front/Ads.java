package com.rafidain.front;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.nativead.MediaView;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdOptions;
import com.google.android.gms.ads.nativead.NativeAdView;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import java.util.concurrent.atomic.AtomicBoolean;

// إعلانات «جبهة الرافدين» (القسم 10): بمكافأة (اختياري)، بيني بمكافأة (فواصل طبيعية فقط بشاشة تمهيد وتخطٍّ)،
// ومدمج مع المحتوى (بالقوائم ونتيجة المعركة فقط، لا أثناء اللعب). موافقة المستخدم UMP قبل أي طلب.
// النسخ التجريبية تستعمل وحدات Google الاختبارية؛ الوحدات الحقيقية تُفعَّل فقط ببناء ADS_REAL.
public class Ads {
    private static final String T_RW = "ca-app-pub-3940256099942544/5224354917";
    private static final String T_RI = "ca-app-pub-3940256099942544/5354046379";
    private static final String T_NA = "ca-app-pub-3940256099942544/2247696110";
    private static final String R_RW = "ca-app-pub-5772143835741279/8783579703";
    private static final String R_RI = "ca-app-pub-5772143835741279/1779187656";
    private static final String R_NA = "ca-app-pub-5772143835741279/1669834455";

    private final Activity act; private final FrameLayout root; private final WebView web;
    private final String uRw, uRi, uNa;
    private RewardedAd rw; private RewardedInterstitialAd ri; private NativeAd na; private NativeAdView naView;
    private boolean loadingRw, loadingRi, loadingNa, ready;
    private final AtomicBoolean started = new AtomicBoolean(false);
    private int rwFail = 0, riFail = 0;

    public Ads(Activity a, FrameLayout root, WebView web) {
        this.act = a; this.root = root; this.web = web;
        boolean real = BuildConfig.ADS_REAL;
        uRw = real ? R_RW : T_RW; uRi = real ? R_RI : T_RI; uNa = real ? R_NA : T_NA;
    }
    public boolean isReal() { return BuildConfig.ADS_REAL; }

    // الموافقة ثم التهيئة
    public void start() {
        try {
            ConsentInformation ci = UserMessagingPlatform.getConsentInformation(act);
            ci.requestConsentInfoUpdate(act, new ConsentRequestParameters.Builder().build(),
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(act, err -> { if (ci.canRequestAds()) init(); }),
                err -> init());
            if (ci.canRequestAds()) init();
        } catch (Throwable t) { init(); }
    }
    private void init() {
        if (started.getAndSet(true)) return;
        new Thread(() -> MobileAds.initialize(act, st -> act.runOnUiThread(() -> { ready = true; loadRw(); loadRi(); }))).start();
    }
    private void js(String code) { act.runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    // ===== بمكافأة =====
    private void loadRw() {
        if (!ready || rw != null || loadingRw) return; loadingRw = true;
        RewardedAd.load(act, uRw, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) { rw = ad; loadingRw = false; rwFail = 0; js("window.__adState&&window.__adState()"); }
            @Override public void onAdFailedToLoad(LoadAdError e) { loadingRw = false; rwFail++; web.postDelayed(Ads.this::loadRw, Math.min(120000, 8000L << Math.min(rwFail, 4))); }
        });
    }
    private void loadRi() {
        if (!ready || ri != null || loadingRi) return; loadingRi = true;
        RewardedInterstitialAd.load(act, uRi, new AdRequest.Builder().build(), new RewardedInterstitialAdLoadCallback() {
            @Override public void onAdLoaded(RewardedInterstitialAd ad) { ri = ad; loadingRi = false; riFail = 0; }
            @Override public void onAdFailedToLoad(LoadAdError e) { loadingRi = false; riFail++; web.postDelayed(Ads.this::loadRi, Math.min(180000, 10000L << Math.min(riFail, 4))); }
        });
    }
    public boolean has(String kind) { return "ri".equals(kind) ? ri != null : rw != null; }

    // يعرض الإعلان ثم ينادي window.__adDone(tag, حصل_على_المكافأة)
    public void show(String kind, String tag) {
        act.runOnUiThread(() -> {
            final boolean[] got = { false };
            final String t = tag.replace("'", "");
            FullScreenContentCallback cb = new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() { js("window.__adDone&&window.__adDone('" + t + "'," + got[0] + ")"); if ("ri".equals(kind)) { ri = null; loadRi(); } else { rw = null; loadRw(); } }
                @Override public void onAdFailedToShowFullScreenContent(com.google.android.gms.ads.AdError e) { js("window.__adDone&&window.__adDone('" + t + "',false)"); if ("ri".equals(kind)) { ri = null; loadRi(); } else { rw = null; loadRw(); } }
            };
            if ("ri".equals(kind) && ri != null) { ri.setFullScreenContentCallback(cb); ri.show(act, r -> got[0] = true); }
            else if (rw != null) { rw.setFullScreenContentCallback(cb); rw.show(act, r -> got[0] = true); }
            else { js("window.__adDone&&window.__adDone('" + t + "',false)"); loadRw(); }
        });
    }

    // ===== مدمج مع المحتوى: بطاقة أندرويد فوق الويب بمكان تحدده الصفحة (بكسلات CSS) =====
    private int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, act.getResources().getDisplayMetrics()); }
    public void nativeShow(float x, float y, float w, float h) {
        act.runOnUiThread(() -> {
            if (!ready) return;
            if (na == null) { loadNative(() -> nativeShow(x, y, w, h)); return; }
            if (naView == null) build();
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(w), dp(h)); lp.leftMargin = dp(x); lp.topMargin = dp(y); lp.gravity = Gravity.TOP | Gravity.LEFT;
            naView.setLayoutParams(lp); naView.setVisibility(View.VISIBLE); naView.bringToFront();
        });
    }
    public void nativeHide() { act.runOnUiThread(() -> { if (naView != null) naView.setVisibility(View.GONE); }); }
    // يتجدّد الإعلان المدمج كل مرّة تُفتح القائمة (بحد أدنى 60 ثانية بين الطلبات)
    private long naT = 0;
    public void nativeRefresh() { act.runOnUiThread(() -> { if (System.currentTimeMillis() - naT > 60000 && na != null) { na.destroy(); na = null; if (naView != null) { root.removeView(naView); naView = null; } } }); }
    private void loadNative(Runnable then) {
        if (loadingNa) return; loadingNa = true; naT = System.currentTimeMillis();
        AdLoader l = new AdLoader.Builder(act, uNa).forNativeAd(ad -> { loadingNa = false; if (act.isDestroyed()) { ad.destroy(); return; } na = ad; if (then != null) then.run(); })
            .withAdListener(new AdListener() { @Override public void onAdFailedToLoad(LoadAdError e) { loadingNa = false; } })
            .withNativeAdOptions(new NativeAdOptions.Builder().setAdChoicesPlacement(NativeAdOptions.ADCHOICES_TOP_LEFT).build()).build();
        l.loadAd(new AdRequest.Builder().build());
    }
    private void build() {
        NativeAdView v = naView = new NativeAdView(act);
        GradientDrawable bg = new GradientDrawable(); bg.setColor(Color.argb(235, 22, 24, 28)); bg.setCornerRadius(dp(12)); bg.setStroke(dp(1), Color.argb(120, 240, 176, 74));
        v.setBackground(bg); v.setPadding(dp(8), dp(6), dp(8), dp(6));
        LinearLayout row = new LinearLayout(act); row.setOrientation(LinearLayout.HORIZONTAL); row.setGravity(Gravity.CENTER_VERTICAL);
        MediaView media = new MediaView(act); LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(dp(120), ViewGroup.LayoutParams.MATCH_PARENT); mp.rightMargin = dp(8); row.addView(media, mp); v.setMediaView(media);
        LinearLayout col = new LinearLayout(act); col.setOrientation(LinearLayout.VERTICAL); row.addView(col, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1));
        LinearLayout top = new LinearLayout(act); top.setOrientation(LinearLayout.HORIZONTAL); top.setGravity(Gravity.CENTER_VERTICAL);
        TextView badge = new TextView(act); badge.setText("إعلان"); badge.setTextColor(Color.BLACK); badge.setTextSize(10); badge.setPadding(dp(4), 0, dp(4), 0);
        GradientDrawable bb = new GradientDrawable(); bb.setColor(Color.rgb(240, 176, 74)); bb.setCornerRadius(dp(3)); badge.setBackground(bb); top.addView(badge);
        ImageView icon = new ImageView(act); LinearLayout.LayoutParams ip = new LinearLayout.LayoutParams(dp(22), dp(22)); ip.leftMargin = dp(6); top.addView(icon, ip); v.setIconView(icon);
        TextView head = new TextView(act); head.setTextColor(Color.WHITE); head.setTextSize(13); head.setTypeface(Typeface.DEFAULT_BOLD); head.setMaxLines(1); head.setPadding(dp(6), 0, 0, 0);
        top.addView(head, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); v.setHeadlineView(head); col.addView(top);
        TextView body = new TextView(act); body.setTextColor(Color.argb(200, 255, 255, 255)); body.setTextSize(11); body.setMaxLines(2); col.addView(body, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1)); v.setBodyView(body);
        Button cta = new Button(act); cta.setTextSize(12); cta.setAllCaps(false); cta.setTextColor(Color.BLACK); GradientDrawable cb = new GradientDrawable(); cb.setColor(Color.rgb(240, 176, 74)); cb.setCornerRadius(dp(8)); cta.setBackground(cb);
        col.addView(cta, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(30))); v.setCallToActionView(cta);
        v.addView(row, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        head.setText(na.getHeadline()); body.setText(na.getBody() == null ? "" : na.getBody());
        cta.setText(na.getCallToAction() == null ? "افتح" : na.getCallToAction()); cta.setVisibility(na.getCallToAction() == null ? View.GONE : View.VISIBLE);
        if (na.getIcon() != null) icon.setImageDrawable(na.getIcon().getDrawable()); else icon.setVisibility(View.GONE);
        if (na.getMediaContent() != null) media.setMediaContent(na.getMediaContent());
        v.setNativeAd(na); v.setVisibility(View.GONE);
        root.addView(v);
    }
    public void destroy() { if (na != null) na.destroy(); }
}
