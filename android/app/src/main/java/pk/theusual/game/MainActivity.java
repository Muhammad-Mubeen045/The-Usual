package pk.theusual.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String ASSETS = "appassets.androidplatform.net";
    private static final String HOME = "https://" + ASSETS + "/";
    private static final int PICK_IMAGE = 40;
    private WebView browser;
    private boolean development, showingError;
    private String onlineHost;
    private ValueCallback<Uri[]> selection;

    private boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && ASSETS.equals(uri.getEncodedAuthority());
    }
    private boolean allowed(Uri uri) {
        return local(uri) || ("https".equals(uri.getScheme()) && onlineHost!=null &&
            onlineHost.equals(uri.getEncodedAuthority())) || (development && "http".equals(uri.getScheme()) &&
            "127.0.0.1:8787".equals(uri.getEncodedAuthority()));
    }
    private WebResourceResponse forbidden() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",
            new HashMap<>(),new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse assets(Uri uri) {
        String path=uri.getPath();
        if ("/".equals(path)) path="/index.html";
        if (path==null || !path.matches("/[A-Za-z0-9_-]+[.](html|js|css|svg|webp|wav)")) return forbidden();
        String type=path.endsWith(".wav")?"audio/wav":path.endsWith(".html")?"text/html":path.endsWith(".css")?"text/css":
            path.endsWith(".js")?"text/javascript":path.endsWith(".svg")?"image/svg+xml":"image/webp";
        Map<String,String> headers=new HashMap<>();
        headers.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Cache-Control","no-store");
        try {
            return new WebResourceResponse(type,"UTF-8",200,"OK",headers,getAssets().open(path.substring(1)));
        } catch(IOException e) { return forbidden(); }
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        development=getPackageName().endsWith(".playtest");
        try {
            Bundle meta=getPackageManager().getApplicationInfo(getPackageName(),PackageManager.GET_META_DATA).metaData;
            String host=meta==null?null:meta.getString("pk.theusual.game.ONLINE_HOST");
            if (host!=null && host.matches("[a-z0-9.-]+[.][a-z]{2,}")) onlineHost=host;
        } catch(PackageManager.NameNotFoundException ex) { throw new IllegalStateException(ex); }
        if(Build.VERSION.SDK_INT>=33) Api33.register(this);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
        FrameLayout root=new FrameLayout(this);
        browser=new WebView(this);
        root.addView(browser,new FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT>=35) {
            root.setOnApplyWindowInsetsListener((v,insets)->{
                Insets pad=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        browser.setBackgroundColor(0xff151629);
        WebSettings settings=browser.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setSafeBrowsingEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(browser,false);
        WebView.setWebContentsDebuggingEnabled(false);
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                return !request.isForMainFrame() || !allowed(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                Uri uri=request.getUrl();
                if(local(uri))return assets(uri);
                return allowed(uri)?null:forbidden();
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){
                if(!request.isForMainFrame()||showingError||isFinishing())return;
                showingError=true;
                new AlertDialog.Builder(MainActivity.this).setTitle("Connection unavailable")
                    .setMessage("Check the USB link and laptop server, or return to practice.")
                    .setPositiveButton("Practice",(d,w)->browser.loadUrl(HOME))
                    .setNegativeButton("Retry",(d,w)->browser.reload())
                    .setCancelable(false).setOnDismissListener(d->showingError=false).show();
            }
        });
        browser.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(selection!=null)selection.onReceiveValue(null);
                selection=callback;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/png","image/jpeg","image/webp"});
                try {startActivityForResult(pick,PICK_IMAGE);}
                catch(android.content.ActivityNotFoundException ex){selection.onReceiveValue(null);selection=null;}
                return true;
            }
        });
        browser.loadUrl(onlineHost==null?HOME:"https://"+onlineHost+"/");
    }
    private static final class Api33 {
        static void register(MainActivity owner) {
            owner.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, owner::handleNavigation);
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code!=PICK_IMAGE||selection==null)return;
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        selection.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
        selection=null;
    }
    @Override public void onBackPressed(){handleNavigation();}
    private void handleNavigation(){
        browser.evaluateJavascript("(function(){const d=[...document.querySelectorAll('dialog[open]')];if(!d.length)return false;(document.getElementById('sheet')?.open?document.getElementById('sheet'):d.pop()).close();return true;})()",
            result->{if(!"true".equals(result)){if(browser.canGoBack())browser.goBack();else finish();}});
    }
    @Override protected void onPause(){browser.onPause();CookieManager.getInstance().flush();super.onPause();}
    @Override protected void onResume(){super.onResume();browser.onResume();}
    @Override protected void onDestroy(){
        if(selection!=null)selection.onReceiveValue(null);
        ((FrameLayout)browser.getParent()).removeView(browser);
        browser.destroy();super.onDestroy();
    }
}
