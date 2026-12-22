package com.stonewake.game;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.InputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String TAG="Stonewake";
    private static final String ORIGIN="http://stonewake.local";
    private WebView web;
    private FrameLayout root;
    private boolean safeMode=false, rendererRetried=false, shuttingDown=false;
    private String lastError="No error recorded";
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            root=new FrameLayout(this);
            root.setBackgroundColor(Color.rgb(18,30,25));
            setContentView(root);
            safeMode=getPreferences(MODE_PRIVATE).getBoolean("safeMode",false);
            root.post(new Runnable(){ public void run(){if(!shuttingDown){immersive();startWeb(safeMode);}}});
        } catch(Throwable e){fatal("Activity setup",e);}
    }
    private void startWeb(boolean safe) {
        safeMode=safe;
        getPreferences(MODE_PRIVATE).edit().putBoolean("safeMode",safe).apply();
        disposeWeb();
        try {
            root.removeAllViews();
            web=new WebView(this);
            web.setBackgroundColor(Color.rgb(18,30,25));
            WebSettings settings=web.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setAllowFileAccessFromFileURLs(false);
            settings.setAllowUniversalAccessFromFileURLs(false);
            settings.setJavaScriptCanOpenWindowsAutomatically(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setMediaPlaybackRequiresUserGesture(true);
            web.setWebChromeClient(new WebChromeClient(){
                @Override public boolean onConsoleMessage(ConsoleMessage m){
                    Log.d(TAG,"JS "+m.messageLevel()+": "+m.message()+" ("+m.lineNumber()+")");
                    if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR)lastError="JavaScript: "+m.message()+" at "+m.lineNumber();
                    return true;
                }
            });
            web.setWebViewClient(new WebViewClient(){
                @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                    Uri uri=request.getUrl();
                    if(!"http".equals(uri.getScheme())||!"stonewake.local".equals(uri.getHost()))return null;
                    String path=uri.getPath();
                    if(path==null||!path.equals("/index.html"))return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
                    try {InputStream stream=getAssets().open("index.html");return new WebResourceResponse("text/html","UTF-8",stream);}
                    catch(Exception ex){Log.e(TAG,"Asset read failed",ex);return null;}
                }
                @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                    return !"stonewake.local".equals(request.getUrl().getHost());
                }
                @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){
                    if(request.isForMainFrame()){lastError="WebView load "+error.getErrorCode()+": "+error.getDescription();Log.e(TAG,lastError);root.post(new Runnable(){ public void run(){showRecovery(lastError);}});}
                }
                @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                    lastError="Graphics/WebView renderer stopped (crashed="+detail.didCrash()+", priority="+detail.rendererPriorityAtExit()+")";
                    Log.e(TAG,lastError);
                    if(root!=null)root.removeView(view);
                    if(web==view)web=null;
                    try{view.destroy();}catch(Throwable ignored){}
                    if(!rendererRetried&&!shuttingDown){rendererRetried=true;root.post(new Runnable(){ public void run(){startWeb(true);}});}
                    else if(!shuttingDown)root.post(new Runnable(){ public void run(){showRecovery(lastError);}});
                    return true;
                }
            });
            web.setOverScrollMode(View.OVER_SCROLL_NEVER);
            root.addView(web,new FrameLayout.LayoutParams(-1,-1));
            web.loadUrl(ORIGIN+"/index.html"+(safe?"?safe=1":""));
            Log.i(TAG,"GAME_WEBVIEW_CREATED safe="+safe);
        }catch(Throwable e){fatal("WebView initialization",e);}
    }
    private void fatal(String stage,Throwable e){
        lastError=stage+": "+e.getClass().getSimpleName()+": "+e.getMessage();
        Log.e(TAG,lastError,e);
        try { if(root==null){root=new FrameLayout(this);setContentView(root);}showRecovery(lastError); }
        catch(Throwable ignored){Log.e(TAG,"Recovery UI unavailable",ignored);}
    }
    private void showRecovery(String message){
        if(shuttingDown)return;
        disposeWeb();root.removeAllViews();
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setGravity(Gravity.CENTER);
        panel.setPadding(28,24,28,24);panel.setBackgroundColor(Color.rgb(18,30,25));
        TextView title=new TextView(this);title.setText("Stonewake — recovery mode");title.setTextSize(23);title.setTextColor(Color.WHITE);panel.addView(title);
        TextView text=new TextView(this);text.setText(message+"\nTry the low-graphics launch. If it still fails, copy this diagnostic for support.");text.setTextColor(Color.LTGRAY);text.setGravity(Gravity.CENTER);panel.addView(text);
        Button retry=new Button(this);retry.setText("Launch in safe mode");retry.setOnClickListener(new View.OnClickListener(){public void onClick(View v){rendererRetried=false;startWeb(true);}});panel.addView(retry);
        Button normal=new Button(this);normal.setText("Retry normal launch");normal.setOnClickListener(new View.OnClickListener(){public void onClick(View v){rendererRetried=false;startWeb(false);}});panel.addView(normal);
        Button copy=new Button(this);copy.setText("Copy diagnostic");copy.setOnClickListener(new View.OnClickListener(){public void onClick(View v){ClipboardManager clipboard=(ClipboardManager)getSystemService(Context.CLIPBOARD_SERVICE);clipboard.setPrimaryClip(ClipData.newPlainText("Stonewake diagnostic",message+"; Android "+Build.VERSION.RELEASE+"; "+Build.MODEL));}});panel.addView(copy);
        root.addView(panel,new FrameLayout.LayoutParams(-1,-1));
    }
    private void immersive(){
        try {
            if(Build.VERSION.SDK_INT>=30){
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController c=getWindow().getInsetsController();
                if(c!=null){c.hide(WindowInsets.Type.systemBars());c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);}
            }else getWindow().getDecorView().setSystemUiVisibility(5894);
        }catch(Throwable e){Log.w(TAG,"Fullscreen unavailable",e);}
    }
    private void disposeWeb(){
        WebView old=web;web=null;if(old!=null){try{if(root!=null)root.removeView(old);old.stopLoading();old.destroy();}catch(Throwable e){Log.w(TAG,"WebView dispose",e);}}
    }
    private void evaluate(String js){if(web!=null)try{web.evaluateJavascript(js,null);}catch(Throwable e){Log.w(TAG,"JS lifecycle callback",e);}}
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus&&root!=null)root.post(new Runnable(){public void run(){immersive();}});}
    @Override public void onPause(){evaluate("if(window.Stonewake){Stonewake.save();Stonewake.pause();}");super.onPause();}
    @Override public void onBackPressed(){evaluate("if(window.Stonewake){Stonewake.pause();}");}
    @Override protected void onDestroy(){shuttingDown=true;disposeWeb();super.onDestroy();}
}
