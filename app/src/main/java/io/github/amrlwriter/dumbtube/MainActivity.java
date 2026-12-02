package io.github.amrlwriter.dumbtube;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInfo;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {

    static final String REPO = "amrl-writer/dumbtube";
    static final String HOME = "https://m.youtube.com/";
    static final String SUBS = "https://m.youtube.com/feed/subscriptions";
    static final String LOGIN = "https://accounts.google.com/ServiceLogin?service=youtube"
            + "&continue=https%3A%2F%2Fm.youtube.com%2Ffeed%2Fsubscriptions";
    static final int[] LIMITS = {10, 15, 25, 50, 0};

    private SharedPreferences prefs;
    private String script;
    private DumbWebView web;
    private LinearLayout chrome;      // barra + webview
    private FrameLayout fullscreen;   // vídeo em tela cheia
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;
    private Switch algoSwitch;
    private boolean injectedThisPage = false;
    private final Handler ui = new Handler(Looper.getMainLooper());

    // ------------------------------------------------------------------ ciclo de vida

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("dumb", MODE_PRIVATE);
        script = readAsset("dumb.js");
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.setFitsSystemWindows(true);

        chrome = new LinearLayout(this);
        chrome.setOrientation(LinearLayout.VERTICAL);
        chrome.addView(buildTopBar(), new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(56)));

        web = new DumbWebView(this);
        setupWebView();
        chrome.addView(web, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(chrome, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        fullscreen = new FrameLayout(this);
        fullscreen.setBackgroundColor(Color.BLACK);
        fullscreen.setVisibility(View.GONE);
        root.addView(fullscreen, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        updateAlgoButton();

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(startUrl(getIntent()));
        }
        checkForUpdate();
        IntentFilter f = new IntentFilter();
        f.addAction(PlaybackService.CMD_PLAY);
        f.addAction(PlaybackService.CMD_PAUSE);
        f.addAction(PlaybackService.CMD_TOGGLE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(mediaButtons, f, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(mediaButtons, f);
        if (!prefs.getBoolean("hint_wl", false)) {
            prefs.edit().putBoolean("hint_wl", true).apply();
            Toast.makeText(this, "Dica: segure o dedo num vídeo pra salvar em Assistir mais tarde", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String url = urlFromIntent(intent);
        if (url != null) web.loadUrl(url);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        // De propósito NÃO pausamos a WebView: é isso que deixa o vídeo tocar em segundo plano.
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onDestroy() {
        stopService(new Intent(this, PlaybackService.class));
        try { unregisterReceiver(mediaButtons); } catch (Exception ignored) { }
        if (web != null) web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (customView != null) {
            exitFullscreen();
        } else if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    // ------------------------------------------------------------------ interface

    private View buildTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.BLACK);
        bar.setPadding(dp(20), 0, dp(6), 0);

        TextView title = new TextView(this);
        title.setText("dumbtube");
        title.setTextColor(Color.parseColor("#F2F2F2"));
        title.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 19);
        title.setOnClickListener(v -> web.loadUrl(prefs.getBoolean("noalgo", true) ? SUBS : HOME));
        bar.addView(title, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        // Interruptor discreto: "algoritmo" + chave
        algoSwitch = new Switch(this);
        algoSwitch.setText("algoritmo");
        algoSwitch.setTextColor(Color.parseColor("#8A8A8A"));
        algoSwitch.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        algoSwitch.setSwitchPadding(dp(8));
        algoSwitch.setBackground(null);
        int[][] states = {{android.R.attr.state_checked}, {}};
        algoSwitch.setThumbTintList(new ColorStateList(states,
                new int[]{Color.parseColor("#F2F2F2"), Color.parseColor("#7A7A7A")}));
        algoSwitch.setTrackTintList(new ColorStateList(states,
                new int[]{Color.parseColor("#6A6A6A"), Color.parseColor("#2A2A2A")}));
        algoSwitch.setOnClickListener(v -> toggleAlgorithm());
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp.rightMargin = dp(6);
        bar.addView(algoSwitch, sp);

        bar.addView(iconButton(R.drawable.ic_search, "Buscar", v -> showSearch()),
                new LinearLayout.LayoutParams(dp(44), dp(44)));
        bar.addView(iconButton(R.drawable.ic_more, "Menu", this::showMenu),
                new LinearLayout.LayoutParams(dp(44), dp(44)));
        return bar;
    }

    private ImageButton iconButton(int icon, String label, View.OnClickListener click) {
        ImageButton b = new ImageButton(this);
        b.setImageResource(icon);
        b.setContentDescription(label);
        b.setScaleType(ImageView.ScaleType.CENTER);
        TypedValue tv = new TypedValue();
        getTheme().resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, tv, true);
        b.setBackgroundResource(tv.resourceId);
        b.setOnClickListener(click);
        return b;
    }

    private void updateAlgoButton() {
        algoSwitch.setChecked(!prefs.getBoolean("noalgo", true));
    }

    private void showSearch() {
        EditText input = new EditText(this);
        input.setHint("Buscar no YouTube");
        input.setSingleLine(true);
        input.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        FrameLayout box = new FrameLayout(this);
        box.setPadding(dp(20), dp(8), dp(20), 0);
        box.addView(input);
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setView(box)
                .setPositiveButton("Buscar", (d, w) -> search(input.getText().toString()))
                .setNegativeButton("Cancelar", null)
                .create();
        input.setOnEditorActionListener((v, actionId, ev) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                search(input.getText().toString());
                dialog.dismiss();
                return true;
            }
            return false;
        });
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        dialog.show();
        input.requestFocus();
    }

    private void search(String q) {
        q = q.trim();
        if (q.isEmpty()) return;
        try {
            web.loadUrl("https://m.youtube.com/results?search_query=" + URLEncoder.encode(q, "UTF-8"));
        } catch (Exception ignored) {
        }
    }

    private void toggleAlgorithm() {
        boolean off = prefs.getBoolean("noalgo", true);
        if (!off) {
            // Desligar é instantâneo.
            setAlgorithmOff(true);
            return;
        }
        // Ligar tem uma pequena fricção de propósito.
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Ligar o algoritmo?")
                .setMessage("Volta a página Início, os vídeos recomendados e o autoplay.")
                .setPositiveButton("Ligar", (d, w) -> setAlgorithmOff(false))
                .setNegativeButton("Deixa desligado", null)
                .create();
        dialog.setOnDismissListener(d -> updateAlgoButton());
        dialog.setOnShowListener(d -> {
            Button ok = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
            ok.setEnabled(false);
            countdown(ok, 3);
        });
        dialog.show();
    }

    private void countdown(Button b, int seconds) {
        if (seconds <= 0) {
            b.setText("Ligar");
            b.setEnabled(true);
            return;
        }
        b.setText("Ligar (" + seconds + ")");
        ui.postDelayed(() -> countdown(b, seconds - 1), 1000);
    }

    private void setAlgorithmOff(boolean off) {
        prefs.edit().putBoolean("noalgo", off).apply();
        updateAlgoButton();
        applyConfig();
        if (off) {
            String url = web.getUrl();
            if (url == null || Uri.parse(url).getPath() == null || "/".equals(Uri.parse(url).getPath())) {
                web.loadUrl(SUBS);
            }
        }
    }

    private void showMenu(View anchor) {
        PopupMenu pm = new PopupMenu(this, anchor);
        int limit = prefs.getInt("limit", 15);
        pm.getMenu().add(0, 10, 0, "Assistir mais tarde");
        pm.getMenu().add(0, 1, 0, "Entrar / trocar de conta");
        pm.getMenu().add(0, 2, 1, prefs.getBoolean("thumbs", false) ? "Esconder miniaturas" : "Mostrar miniaturas");
        pm.getMenu().add(0, 3, 2, "Limite por tela: " + (limit == 0 ? "sem limite" : limit + " vídeos"));
        pm.getMenu().add(0, 4, 3, prefs.getBoolean("nocomments", false) ? "Mostrar comentários" : "Esconder comentários");
        pm.getMenu().add(0, 5, 4, prefs.getBoolean("gray", false) ? "Tela colorida" : "Tela em preto e branco");
        pm.getMenu().add(0, 8, 5, prefs.getBoolean("retro", true) ? "Visual normal do YouTube" : "Visual minimalista");
        pm.getMenu().add(0, 6, 6, "Recarregar");
        pm.getMenu().add(0, 9, 7, "Enviar diagnóstico desta tela");
        pm.getMenu().add(0, 7, 8, "Sobre / código-fonte");
        pm.setOnMenuItemClickListener(item -> {
            switch (item.getItemId()) {
                case 1: web.loadUrl(LOGIN); break;
                case 2: flip("thumbs", false); break;
                case 3: chooseLimit(); break;
                case 4: flip("nocomments", false); break;
                case 5: flip("gray", false); break;
                case 6: web.reload(); break;
                case 7: openExternal(Uri.parse("https://github.com/" + REPO)); break;
                case 8: flip("retro", true); web.reload(); break;
                case 9: shareDiagnostics(); break;
                case 10: web.loadUrl("https://m.youtube.com/playlist?list=WL"); break;
            }
            return true;
        });
        pm.show();
    }

    /** Compartilha o esqueleto da página (só nomes de elementos e classes, sem textos nem links). */
    private void shareDiagnostics() {
        web.evaluateJavascript("window.__dumb ? window.__dumb.skeleton() : ''", value -> {
            try {
                String text = new JSONArray("[" + value + "]").getString(0);
                if (text.isEmpty()) return;
                if (text.length() > 90000) text = text.substring(0, 90000);
                Intent send = new Intent(Intent.ACTION_SEND)
                        .setType("text/plain")
                        .putExtra(Intent.EXTRA_SUBJECT, "Diagnóstico DumbTube")
                        .putExtra(Intent.EXTRA_TEXT, "Diagnóstico DumbTube v" + localVersion() + "\n" + text);
                startActivity(Intent.createChooser(send, "Enviar diagnóstico"));
            } catch (Exception e) {
                Toast.makeText(this, "Não consegui gerar o diagnóstico", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void flip(String key, boolean def) {
        prefs.edit().putBoolean(key, !prefs.getBoolean(key, def)).apply();
        applyConfig();
    }

    private void chooseLimit() {
        String[] labels = {"10 vídeos", "15 vídeos", "25 vídeos", "50 vídeos", "Sem limite"};
        int current = prefs.getInt("limit", 15);
        int checked = 1;
        for (int i = 0; i < LIMITS.length; i++) if (LIMITS[i] == current) checked = i;
        new AlertDialog.Builder(this)
                .setTitle("Vídeos por tela")
                .setSingleChoiceItems(labels, checked, (d, which) -> {
                    prefs.edit().putInt("limit", LIMITS[which]).apply();
                    applyConfig();
                    d.dismiss();
                })
                .show();
    }

    // ------------------------------------------------------------------ WebView

    private void setupWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportMultipleWindows(false);
        // O Google recusa login em WebView pelo marcador "wv". Usamos o user agent do Chrome comum.
        String ua = s.getUserAgentString()
                .replace("; wv", "")
                .replaceAll("Version/[\\d.]+ ", "");
        s.setUserAgentString(ua);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.setBackgroundColor(Color.BLACK);
        web.addJavascriptInterface(new Bridge(), "DumbBridge");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new ChromeClient());
        // o toque longo fica com o script (salvar em Assistir mais tarde), não com a seleção de texto
        web.setOnLongClickListener(v -> true);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
    }

    private String configJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("noalgo", prefs.getBoolean("noalgo", true));
            o.put("thumbs", prefs.getBoolean("thumbs", false));
            o.put("gray", prefs.getBoolean("gray", false));
            o.put("nocomments", prefs.getBoolean("nocomments", false));
            o.put("limit", prefs.getInt("limit", 15));
            o.put("retro", prefs.getBoolean("retro", true));
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    private void inject() {
        if (script == null) return;
        String url = web.getUrl();
        if (url == null || !isYouTube(Uri.parse(url).getHost())) return;
        web.evaluateJavascript("window.__DUMB_CFG=" + configJson() + ";" + script, null);
    }

    private void applyConfig() {
        web.evaluateJavascript("window.__DUMB_CFG=" + configJson() + ";"
                + "if(window.__dumb){window.__dumb.apply(window.__DUMB_CFG);}", null);
        inject();
    }

    private static boolean isYouTube(String host) {
        if (host == null) return false;
        return host.equals("youtube.com") || host.endsWith(".youtube.com") || host.equals("youtu.be");
    }

    private static boolean isGoogleAuth(String host) {
        if (host == null) return false;
        return host.startsWith("accounts.google.") || host.equals("accounts.youtube.com")
                || host.endsWith(".gstatic.com") || host.endsWith(".googleusercontent.com")
                || host.equals("myaccount.google.com") || host.equals("consent.google.com")
                || host.equals("www.google.com") || host.equals("google.com")
                || host.matches("(www\\.)?google\\.com\\.[a-z]{2}") || host.matches("(www\\.)?google\\.[a-z]{2,3}");
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String scheme = u.getScheme();
            String host = u.getHost();
            if ("vnd.youtube".equals(scheme)) {
                String id = u.getSchemeSpecificPart().replace("//", "");
                view.loadUrl("https://m.youtube.com/watch?v=" + id);
                return true;
            }
            if ("intent".equals(scheme)) {
                return true; // nunca abre o app oficial do YouTube
            }
            if ("youtu.be".equals(host)) {
                view.loadUrl(normalize(u));
                return true;
            }
            if (isYouTube(host) || isGoogleAuth(host)) return false;
            if ("http".equals(scheme) || "https".equals(scheme)) {
                openExternal(u);
                return true;
            }
            return true;
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            injectedThisPage = false;
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            inject();
            injectedThisPage = true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            inject();
            injectedThisPage = true;
            CookieManager.getInstance().flush();
        }
    }

    private class ChromeClient extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            if (!injectedThisPage && newProgress >= 30) {
                injectedThisPage = true;
                inject();
            }
        }

        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            if (customView != null) {
                callback.onCustomViewHidden();
                return;
            }
            customView = view;
            customCallback = callback;
            fullscreen.addView(view, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            fullscreen.setVisibility(View.VISIBLE);
            chrome.setVisibility(View.GONE);
            setFullscreenUi(true);
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        }

        @Override
        public void onHideCustomView() {
            exitFullscreen();
        }
    }

    private void exitFullscreen() {
        if (customView == null) return;
        fullscreen.removeView(customView);
        fullscreen.setVisibility(View.GONE);
        chrome.setVisibility(View.VISIBLE);
        customView = null;
        if (customCallback != null) customCallback.onCustomViewHidden();
        customCallback = null;
        setFullscreenUi(false);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
    }

    @SuppressWarnings("deprecation")
    private void setFullscreenUi(boolean on) {
        View decor = getWindow().getDecorView();
        if (on) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    /** Chamado pelo script quando um vídeo começa ou para. */
    private boolean serviceOn = false;
    // pausado: a notificação com o botão "Tocar" fica 10 min antes de sumir
    private final Runnable stopPlayback = () -> {
        stopService(new Intent(this, PlaybackService.class));
        serviceOn = false;
    };

    private void updatePlayback(boolean playing) {
        ui.removeCallbacks(stopPlayback);
        String title = web.getTitle();
        if (title != null) title = title.replaceFirst("\\s*-\\s*YouTube$", "");
        Intent i = new Intent(this, PlaybackService.class)
                .setAction(PlaybackService.ACTION_UPDATE)
                .putExtra("playing", playing)
                .putExtra("title", title == null || title.isEmpty() ? "DumbTube" : title);
        try {
            if (serviceOn) {
                startService(i);              // já está em primeiro plano: só atualiza
            } else if (playing) {
                startForegroundService(i);
                serviceOn = true;
                askNotificationPermissionOnce();
            }
        } catch (Exception ignored) {
            // Android pode recusar com o app em segundo plano; o vídeo segue mesmo assim.
        }
        if (!playing && serviceOn) ui.postDelayed(stopPlayback, 10 * 60 * 1000);
    }

    private void askNotificationPermissionOnce() {
        if (Build.VERSION.SDK_INT < 33 || prefs.getBoolean("asked_notif", false)) return;
        prefs.edit().putBoolean("asked_notif", true).apply();
        if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
        }
    }

    /** Botões da notificação / tela de bloqueio / fone de ouvido. */
    private final BroadcastReceiver mediaButtons = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent intent) {
            String js;
            if (PlaybackService.CMD_PLAY.equals(intent.getAction())) js = "v.play()";
            else if (PlaybackService.CMD_PAUSE.equals(intent.getAction())) js = "v.pause()";
            else js = "(v.paused ? v.play() : v.pause())";
            web.evaluateJavascript("(function(){var v=document.querySelector('video');if(v){" + js + ";}})()", null);
        }
    };

    private class Bridge {
        @JavascriptInterface
        public void playing(boolean playing) {
            ui.post(() -> updatePlayback(playing));
        }

        @JavascriptInterface
        public void toast(String message) {
            ui.post(() -> Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface
        public void haptic() {
            ui.post(() -> web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS));
        }
    }

    // ------------------------------------------------------------------ links

    private String startUrl(Intent intent) {
        String url = urlFromIntent(intent);
        if (url != null) return url;
        return prefs.getBoolean("noalgo", true) ? SUBS : HOME;
    }

    private String urlFromIntent(Intent intent) {
        if (intent == null) return null;
        Uri data = intent.getData();
        if (data != null) return normalize(data);
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null) {
                Matcher m = Pattern.compile("https?://\\S+").matcher(text);
                if (m.find()) {
                    Uri u = Uri.parse(m.group());
                    if (isYouTube(u.getHost())) return normalize(u);
                }
            }
        }
        return null;
    }

    static String normalize(Uri u) {
        String host = u.getHost() == null ? "" : u.getHost();
        String path = u.getPath() == null ? "/" : u.getPath();
        if (host.equals("youtu.be")) {
            String id = path.replaceFirst("^/", "");
            return "https://m.youtube.com/watch?v=" + id;
        }
        if (path.startsWith("/shorts/")) {
            return "https://m.youtube.com/watch?v=" + path.substring("/shorts/".length());
        }
        String q = u.getEncodedQuery();
        return "https://m.youtube.com" + path + (q != null ? "?" + q : "");
    }

    private void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (Exception e) {
            Toast.makeText(this, "Nenhum navegador encontrado", Toast.LENGTH_SHORT).show();
        }
    }

    // ------------------------------------------------------------------ atualização automática

    private void checkForUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(
                        "https://api.github.com/repos/" + REPO + "/releases/latest").openConnection();
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                if (c.getResponseCode() != 200) return;
                JSONObject release = new JSONObject(readAll(c.getInputStream()));
                long remote = Long.parseLong(release.getString("tag_name").replaceAll("\\D", ""));
                long local = localVersion();
                if (remote <= local) return;
                String apk = null;
                JSONArray assets = release.optJSONArray("assets");
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject a = assets.getJSONObject(i);
                        if (a.getString("name").endsWith(".apk")) apk = a.getString("browser_download_url");
                    }
                }
                final String link = apk != null ? apk : release.getString("html_url");
                ui.post(() -> {
                    if (isFinishing()) return;
                    new AlertDialog.Builder(this)
                            .setTitle("Nova versão do DumbTube")
                            .setMessage("Tem uma atualização disponível. Baixar agora?")
                            .setPositiveButton("Baixar", (d, w) -> openExternal(Uri.parse(link)))
                            .setNegativeButton("Depois", null)
                            .show();
                });
            } catch (Exception ignored) {
            }
        }).start();
    }

    @SuppressWarnings("deprecation")
    private long localVersion() throws Exception {
        PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    // ------------------------------------------------------------------ util

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            return readAll(in);
        } catch (Exception e) {
            return null;
        }
    }

    private static String readAll(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
