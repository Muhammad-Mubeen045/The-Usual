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
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.util.Base64;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String ASSETS = "appassets.androidplatform.net";
    private static final String HOME = "https://" + ASSETS + "/";
    private static final int PICK_IMAGE = 40;
    private static final int PORTRAIT=41, SAVE_MEDIA=42;
    private static final int MAX_WAV=44+24000*2*120;
    private WebMessagePort port;
    private ByteArrayOutputStream upload;
    private int expected;
    private boolean video;
    private byte[] pendingFile;
    private boolean picking, writing;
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
    // The message channel is transferred to the exact trusted main origin only.
    // The page never provides a destination path or receives a provider URI.
    private void releasePort(){
        if(port!=null)try{port.close();}catch(IllegalStateException ignored){}
        upload=null;port=null;
    }
    private void answer(WebMessagePort target,String reply){
        if(target!=null&&target==port)try{target.postMessage(new WebMessage(reply));}catch(IllegalStateException ignored){}
    }
    private void attach(WebView view,String url){
        Uri uri=Uri.parse(url);
        if(!allowed(uri)||!"/".equals(uri.getPath())||!url.equals(view.getUrl())||port!=null)return;
        WebMessagePort[] channels=view.createWebMessageChannel();
        port=channels[0];
        final WebMessagePort endpoint=port;
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
            @Override public void onMessage(WebMessagePort source,WebMessage msg){
                if(endpoint!=port)return;
                source=endpoint;
                String text=msg.getData();
                if(text==null||text.length()>49160||pendingFile!=null||picking||writing){
                    answer(source,"error:Phone picker is busy.");return;
                }
                try{
                    if("photo".equals(text)&&upload==null){
                        Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("image/*");
                        picking=true;startActivityForResult(pick,PORTRAIT);return;
                    }
                    if(upload==null&&(text.startsWith("wav:")||text.startsWith("vid:"))){
                        video=text.startsWith("vid:");
                        int count=Integer.parseInt(text.substring(4));
                        if(count<46||(video?count>8388608:(count>MAX_WAV||count%2!=0)))throw new IllegalArgumentException();
                        expected=count;upload=new ByteArrayOutputStream(count);answer(source,"ready");return;
                    }
                    if(text.startsWith("pcm:")&&upload!=null){
                        byte[] bytes=Base64.decode(text.substring(4),Base64.NO_WRAP);
                        if(bytes.length==0||upload.size()+bytes.length>expected)throw new IllegalArgumentException();
                        upload.write(bytes,0,bytes.length);answer(source,"ready");return;
                    }
                    if("finish".equals(text)&&upload!=null&&upload.size()==expected){
                        byte[] payload=upload.toByteArray();upload=null;
                        ByteBuffer h=ByteBuffer.wrap(payload).order(ByteOrder.LITTLE_ENDIAN);
                        if(video){
                            if(h.getInt(0)!=0xa3df451a || !new String(payload,0,Math.min(128,expected),
                                java.nio.charset.StandardCharsets.ISO_8859_1).contains("webm"))throw new IllegalArgumentException();
                        }else if(h.getInt(0)!=0x46464952||h.getInt(4)!=expected-8||h.getInt(8)!=0x45564157
                            ||h.getInt(12)!=0x20746d66||h.getInt(16)!=16||h.getShort(20)!=1||h.getShort(22)!=1
                            ||h.getInt(24)!=24000||h.getInt(28)!=48000||h.getShort(32)!=2||h.getShort(34)!=16
                            ||h.getInt(36)!=0x61746164||h.getInt(40)!=expected-44)throw new IllegalArgumentException();
                        Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        save.addCategory(Intent.CATEGORY_OPENABLE);save.setType(video?"video/webm":"audio/wav");
                        save.putExtra(Intent.EXTRA_TITLE,"The-Usual-"+System.currentTimeMillis()+(video?".webm":".wav"));
                        pendingFile=payload;startActivityForResult(save,SAVE_MEDIA);return;
                    }
                    throw new IllegalArgumentException();
                }catch(RuntimeException ex){
                    picking=false;pendingFile=null;upload=null;answer(source,"error:Cannot open this file. Try again.");
                }
            }
        });
        Uri origin=Uri.parse(uri.getScheme()+"://"+uri.getEncodedAuthority());
        view.postWebMessage(new WebMessage("usual-media-v1",new WebMessagePort[]{channels[1]}),origin);
    }
    private void portrait(WebMessagePort target,Uri uri){
        new Thread(()->{
            Bitmap bmp=null;
            try{
                ImageDecoder.Source input=ImageDecoder.createSource(getContentResolver(),uri);
                bmp=ImageDecoder.decodeBitmap(input,(decoder,info,src)->{
                    int w=info.getSize().getWidth(),h=info.getSize().getHeight();
                    if(w<=0||h<=0||w>16000||h>16000||(long)w*h>80000000L)throw new IllegalArgumentException();
                    double ratio=Math.min(1.0,1280.0/Math.max(w,h));
                    decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    decoder.setTargetSize(Math.max(1,(int)(ratio*w)),Math.max(1,(int)(ratio*h)));
                });
                ByteArrayOutputStream data=new ByteArrayOutputStream();
                if(!bmp.compress(Bitmap.CompressFormat.JPEG,92,data))throw new IOException();
                String encoded=Base64.encodeToString(data.toByteArray(),Base64.NO_WRAP);
                runOnUiThread(()->{
                    picking=false;
                    for(int i=0;i<encoded.length();i+=32768)answer(target,"jpg:"+encoded.substring(i,Math.min(i+32768,encoded.length())));
                    answer(target,"done");
                });
            }catch(Exception|OutOfMemoryError ex){
                runOnUiThread(()->{picking=false;answer(target,"error:Choose a smaller, clear portrait.");});
            }finally{if(bmp!=null)bmp.recycle();}
        },"usual-image").start();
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
            @Override public void onPageStarted(WebView v,String url,Bitmap icon){releasePort();}
            @Override public void onPageFinished(WebView v,String url){attach(v,url);}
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
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        final WebMessagePort target=port;
        if(code==PORTRAIT){
            if(uri==null||!picking){picking=false;answer(target,"cancel");return;}
            portrait(target,uri);return;
        }
        if(code==SAVE_MEDIA){
            final byte[] bytes=pendingFile;pendingFile=null;
            if(uri==null||bytes==null){answer(target,"cancel");return;}
            final Uri dest=uri;writing=true;
            new Thread(()->{
                boolean ok=true;
                try(OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    if(out==null)throw new IOException();
                    out.write(bytes);out.flush();
                }catch(Exception ex){ok=false;}
                final String status=ok?"saved":"error:Could not write the file. Pick a different folder.";
                runOnUiThread(()->{writing=false;answer(target,status);});
            },"usual-export").start();
            return;
        }
        if(code!=PICK_IMAGE||selection==null)return;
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
        releasePort();pendingFile=null;
        if(selection!=null)selection.onReceiveValue(null);
        ((FrameLayout)browser.getParent()).removeView(browser);
        browser.destroy();super.onDestroy();
    }
}
