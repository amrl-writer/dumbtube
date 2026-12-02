package io.github.amrlwriter.dumbtube;

import android.content.Context;
import android.view.View;
import android.webkit.WebView;

/**
 * WebView que continua se achando visível quando a tela bloqueia ou o app vai pro fundo.
 * Sem isso o Chromium pausa o vídeo assim que a janela some.
 */
public class DumbWebView extends WebView {

    public DumbWebView(Context context) {
        super(context);
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        if (visibility != View.GONE) super.onWindowVisibilityChanged(View.VISIBLE);
    }
}
