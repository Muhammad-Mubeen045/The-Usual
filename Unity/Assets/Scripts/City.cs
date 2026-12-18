using System;
using UnityEngine;
using static UnityEngine.PrimitiveType;

namespace Usual {
    [Serializable] public class Style {
        public int tone,hair,cut,beard,glasses,width,chin,eyes,nose,mouth,brows,build,height,top,extra;
        public static Style Parse(string code){
            const string max="765324444444433";
            if(code==null||code.Length!=max.Length)return null;
            int[] a=new int[15];
            for(int i=0;i<a.Length;i++){
                if(code[i]<'0'||code[i]>max[i])return null;
                a[i]=code[i]-'0';
            }
            return new Style{tone=a[0],hair=a[1],cut=a[2],beard=a[3],glasses=a[4],width=a[5],
                chin=a[6],eyes=a[7],nose=a[8],mouth=a[9],brows=a[10],build=a[11],height=a[12],top=a[13],extra=a[14]};
        }
    }
    public partial class Rooftop {
        string styleCode="";
        bool picking;
        float nextPortraitPoll;
        void PickPhoto(){
            if(Application.platform!=RuntimePlatform.Android){Note("Use an Android build or enter your Avatar code.");return;}
            try{
                using(var player=new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
                using(var host=player.GetStatic<AndroidJavaObject>("currentActivity"))
                using(var picker=new AndroidJavaClass("pk.theusual.rooftop.StreetPortrait")){
                    picker.CallStatic("open",host);picking=true;
                }
            }catch(AndroidJavaException){Note("The gallery could not open.");}
        }
        void PollPortrait(){
            if(!picking||Time.unscaledTime<nextPortraitPoll)return;
            nextPortraitPoll=Time.unscaledTime+.3f;
            try{
                using(var picker=new AndroidJavaClass("pk.theusual.rooftop.StreetPortrait")){
                    var value=picker.CallStatic<string>("poll");if(string.IsNullOrEmpty(value))return;
                    picking=false;
                    if(value=="cancel")return;
                    if(Style.Parse(value)==null){Note("Try one clear, front-facing portrait.");return;}
                    styleCode=value;SavePortrait();
                }
            }catch(AndroidJavaException){picking=false;Note("Portrait unavailable.");}
        }
        void SavePortrait(){
            if(styleCode!=""&&Style.Parse(styleCode)==null){Note("Enter all 15 digits from Avatar.");return;}
            PlayerPrefs.SetString("style-code",styleCode);
            ApplyFace(people[seat],Style.Parse(styleCode),seat);panel="";
        }
        static readonly string[] tones={"633825","84472d","a35b38","b9754d","d28b60","e5a77f","efbf9e","f8d5b8"};
        static readonly string[] hairs={"201c24","432a26","663931","9a6139","dbaf6b","aea6b6","584399"};
        void ApplyFace(RoofArt.Walker w,Style style,int index){
            string key=style==null?"":JsonUtility.ToJson(style);
            if(w.identity==key)return;
            w.identity=key;
            Transform old=w.head;
            if(w.original==null)w.original=old;
            if(old!=w.original)Destroy(old.gameObject);
            w.original.gameObject.SetActive(style==null);
            foreach(var hand in w.hands)art.SetTint(hand,style==null?RoofArt.Skin[index]:tones[Mathf.Clamp(style.tone,0,7)]);
            w.head=w.original;w.root.localScale=Vector3.one;
            if(style==null)return;
            var a=style;var skin=tones[Mathf.Clamp(a.tone,0,7)];var hair=hairs[Mathf.Clamp(a.hair,0,6)];
            var face=art.Group("My character",w.torso,Vector3.up*.82f);w.head=face;
            w.root.localScale=new Vector3(1+.05f*(a.build-2),1+.04f*(a.height-2),1);
            face.localScale=new Vector3(1+.05f*(a.width-2),1,1);
            void Piece(PrimitiveType type,float x,float y,float z,float u,float v,float d,string c){
                art.Part(face,type,x,y,z,u,v,d,c);
            }
            Piece(Sphere,0,.01f,0,.515f,.612f,.5f,skin);
            Piece(Sphere,0,-.102f,.033f,.414f+(a.chin-2)*.024f,.38f,.413f,skin);
            if(a.cut!=5){
                Piece(Sphere,0,.24f,-.046f,.552f,.26f,.525f,hair);
                Piece(Cube,0,.14f,-.18f,.45f,.315f,.17f,hair);
                if(a.cut==2||a.cut==4)Piece(Cube,0,-.11f,-.21f,.55f,.654f,.19f,hair);
                if(a.cut==4)Piece(Sphere,0,.279f,-.269f,.33f,.34f,.32f,hair);
                if(a.cut==1)Piece(Cube,0,.211f,.182f,.581f,.08f,.398f,"2e3652");
                if(a.cut==3)for(int j=0;j<8;j++)Piece(Sphere,.18f*Mathf.Cos(j*2.4f),.29f,.16f*Mathf.Sin(j*2.4f),.2f,.17f,.22f,hair);
            }
            if(a.beard==1||a.beard==2)Piece(Sphere,0,-.233f,.051f,.4f,a.beard==2?.254f:.15f,.331f,hair);
            if(a.beard>=2)Piece(Cube,0,-.128f,.248f,.18f,.029f,.022f,hair);
            for(int side=-1;side<=1;side+=2){
                float x=side*(.089f+.008f*(a.eyes-2));
                Piece(Sphere,x,.005f,.236f,.052f,.06f,.024f,"23172b");
                Piece(Cube,x,.077f+.01f*(a.brows-2),.218f,.093f,.018f,.03f,hair);
                if(a.glasses>0)Piece(Cube,x,.005f,.255f,.17f,.115f,.024f,a.glasses==2?"25334b":"644635");
                if(a.extra==2)Piece(Sphere,side*.247f,0,0,.135f,.19f,.2f,"303950");
            }
            Piece(Sphere,0,-.067f,.247f,.059f+.008f*(a.nose-2),.079f,.057f,skin);
            Piece(Cube,0,-.16f,.232f,.104f+.012f*(a.mouth-2),.019f,.02f,"763532");
        }
        static readonly string[] stopIds={"square","home","chai","lounge","garage","pitch","lake","fair","course","terrace"};
        static readonly string[] stopNames={"Market Square","Apartment","Chai stop","Game lounge","Motor club","Sports ground","Canal park","Festival stage","Time trial","Back to rooftop"};
        static readonly Vector2[] points={new Vector2(0,129),new Vector2(-19,120.7f),new Vector2(-6,120.7f),
            new Vector2(7,120.7f),new Vector2(31,149.7f),new Vector2(-54,78),new Vector2(56,69),new Vector2(-57,188),new Vector2(52,190),new Vector2(0,2.5f)};
        Transform district;
        bool InTown=>people[seat].root.localPosition.z< -22;
        void Travel(int id){
            if(room!=null){Post("travel",new Request{stop=stopIds[id]});return;}
            ResetCamera();path.Clear();joystick=Vector2.zero;panel="";
            if(id==9){Practice();return;}
            for(int i=0;i<Count;i++){
                var a=points[id];
                var v=RoofPlan.Limit(new Vector3(a.x+(i==0?0:(i%2==0?-1:1)*(1+i*.56f)),0,-a.y+.54f*(i/2)));
                people[i].root.localPosition=v;people[i].goal=v;people[i].root.forward=Vector3.back;
            }
            ShowDistrict();
        }
        void ShowDistrict(){
            bool town=InTown&&!atTable;
            if(!district&&town)district=art.BuildTown(transform);
            if(district)district.gameObject.SetActive(town);
            art.deck.gameObject.SetActive(!town);art.skyline.gameObject.SetActive(!town);
            for(int i=0;i<Count;i++)people[i].root.gameObject.SetActive((people[i].root.localPosition.z< -22)==town);
        }
    }
}
