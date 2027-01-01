package online.eltenthor.grimoire;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private WebView web;
    private String serverOrigin;

    private static String originOf(String value) {
        try {
            Uri u = Uri.parse(value.trim());
            if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost()==null || u.getUserInfo()!=null ||
                    u.getQuery()!=null || u.getFragment()!=null) return null;
            return "https://" + u.getEncodedAuthority();
        } catch (RuntimeException error) { return null; }
    }
    private static int dp(Activity a,int value) { return Math.round(value*a.getResources().getDisplayMetrics().density); }

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        serverOrigin=getPreferences(MODE_PRIVATE).getString("server",null);
        LinearLayout layout=new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(Color.rgb(21,24,25));
        layout.setOnApplyWindowInsetsListener((view,insets)->{
            if(android.os.Build.VERSION.SDK_INT>=30) {
                android.graphics.Insets edges=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                view.setPadding(edges.left,edges.top,edges.right,edges.bottom);
            }else view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        Button configure=new Button(this);
        configure.setText("Servidor");
        configure.setAllCaps(false);
        configure.setContentDescription("Configurar endereço do servidor");
        configure.setOnClickListener(view->askServer());
        layout.addView(configure,new LinearLayout.LayoutParams(-1,dp(this,46)));
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(21,24,25));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                if(!req.isForMainFrame())return false;
                String origin=originOf(req.getUrl().toString());
                return serverOrigin==null||!serverOrigin.equals(origin);
            }
        });
        layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(layout);
        if(serverOrigin==null)askServer();else web.loadUrl(serverOrigin+"/");
    }
    private void askServer(){
        EditText address=new EditText(this);
        address.setSingleLine(true);
        address.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);
        address.setHint("https://grimoire.seudominio.com");
        if(serverOrigin!=null)address.setText(serverOrigin);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Conectar ao Grimoire")
            .setMessage("Use um endereço HTTPS do seu homelab.").setView(address)
            .setPositiveButton("Conectar",null).setNegativeButton("Cancelar",null).create();
        dialog.setOnShowListener(v->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button->{
            String value=address.getText().toString().trim();
            String origin=originOf(value);
            if(origin==null){address.setError("Informe um endereço HTTPS válido");return;}
            serverOrigin=origin;
            getPreferences(MODE_PRIVATE).edit().putString("server",origin).apply();
            web.loadUrl(origin+"/");dialog.dismiss();
        }));
        dialog.show();
    }
    @Override public void onBackPressed(){
        if(web.canGoBack()) web.goBack();else super.onBackPressed();
    }
    @Override protected void onDestroy(){
        if(web!=null){web.stopLoading();web.destroy();}
        super.onDestroy();
    }
}
