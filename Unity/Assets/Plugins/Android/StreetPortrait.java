package pk.theusual.rooftop;

import android.app.Activity;
import android.app.Fragment;
import android.content.Intent;
import android.content.ContentResolver;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.PointF;
import android.media.FaceDetector;
import android.net.Uri;

// No storage permission. Only user-selected content is decoded, with a size cap.
// Poll for a short numeric style string instead of exposing pixel data to game code.
@SuppressWarnings("deprecation")
public final class StreetPortrait extends Fragment {
    private static volatile String result="";
    private static final String TAG="usual-portrait";
    public static void open(Activity activity){
        activity.runOnUiThread(()->{
            try {
                if(activity.getFragmentManager().findFragmentByTag(TAG)!=null)return;
                StreetPortrait fragment=new StreetPortrait();
                activity.getFragmentManager().beginTransaction().add(fragment,TAG).commitNow();
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp"});
                fragment.startActivityForResult(pick,92);
            }catch(RuntimeException e){result="error";}
        });
    }
    public static String poll(){
        String value=result;
        if(!value.isEmpty())result="";
        return value;
    }
    @Override public void onActivityResult(int code,int status,Intent data){
        if(code!=92||getActivity()==null)return;
        final ContentResolver resolver=getActivity().getApplicationContext().getContentResolver();
        final Uri uri=data==null?null:data.getData();
        getFragmentManager().beginTransaction().remove(this).commitAllowingStateLoss();
        if(status!=Activity.RESULT_OK||uri==null||!"content".equals(uri.getScheme())){result="cancel";return;}
        new Thread(()->{
            Bitmap pic=null,scaled=null;
            try {
                pic=ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver,uri),(decoder,info,src)->{
                    int w=info.getSize().getWidth(),h=info.getSize().getHeight();
                    if((long)w*h>50000000||w<100||h<100)throw new IllegalArgumentException();
                    float k=Math.min(1f,720f/Math.max(w,h));
                    decoder.setTargetSize(Math.max(2,Math.round(w*k)&~1),Math.max(2,Math.round(h*k)&~1));
                    decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                });
                scaled=pic.copy(Bitmap.Config.RGB_565,false);
                int w=scaled.getWidth(),h=scaled.getHeight();
                FaceDetector.Face[] found=new FaceDetector.Face[2];
                if(new FaceDetector(w,h,2).findFaces(scaled,found)!=1||found[0].eyesDistance()<20){result="face";return;}
                PointF point=new PointF();found[0].getMidPoint(point);
                float d=found[0].eyesDistance();
                int cheek=average(scaled,point.x-d*.56f,point.y+d*.46f,d*.12f);
                int hair=average(scaled,point.x,point.y-d*1.02f,d*.18f);
                int chin=average(scaled,point.x,point.y+d*1.3f,d*.12f);
                int tone=nearest(cheek,new int[]{0x633825,0x84472d,0xa35b38,0xb9754d,0xd28b60,0xe5a77f,0xefbf9e,0xf8d5b8});
                int hairIndex=nearest(hair,new int[]{0x201c24,0x432a26,0x663931,0x9a6139,0xdbaf6b,0xaea6b6,0x584399});
                int beard=Color.red(chin)*10<Color.red(cheek)*6?1:0;
                result=""+tone+hairIndex+"0"+beard+"02222222200";
            }catch(Exception|OutOfMemoryError e){result="error";}
            finally{if(scaled!=null)scaled.recycle();if(pic!=null)pic.recycle();}
        },"usual-portrait").start();
    }
    static int nearest(int value,int[] palette){
        int best=0,distance=Integer.MAX_VALUE;
        for(int i=0;i<palette.length;i++){
            int col=palette[i],r=Color.red(value)-Color.red(col),g=Color.green(value)-Color.green(col),b=Color.blue(value)-Color.blue(col);
            int d=r*r+g*g+b*b;if(d<distance){best=i;distance=d;}
        }
        return best;
    }
    static int average(Bitmap image,float x,float y,float radius){
        int n=0,r=0,g=0,b=0;
        for(int i=(int)(x-radius);i<=x+radius;i++)for(int j=(int)(y-radius);j<=y+radius;j++){
            if(i<0||j<0||i>=image.getWidth()||j>=image.getHeight())continue;
            int c=image.getPixel(i,j);r+=Color.red(c);g+=Color.green(c);b+=Color.blue(c);n++;
        }
        if(n==0)throw new IllegalArgumentException();
        return Color.rgb(r/n,g/n,b/n);
    }
}
