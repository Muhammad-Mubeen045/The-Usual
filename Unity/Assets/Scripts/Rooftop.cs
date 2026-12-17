using System;
using System.Linq;
using UnityEngine;

namespace Usual {
    public partial class Rooftop : MonoBehaviour {
        [Tooltip("Use HTTPS for external servers. Loopback works in the Editor and development builds.")]
        public string serverOrigin="http://127.0.0.1:8787";
        [Range(2,6)] public int practiceSeats=3;
        readonly string[] bots={"You","Zain","Sana","Daniyal","Iqra","Hamza"};
        readonly int[] spots={0,2,4,1,5,3};
        readonly RoofArt.Walker[] people=new RoofArt.Walker[6];
        readonly long[] waves=new long[6];
        readonly RoofArt art=new RoofArt();
        RoomClient client;
        Room room;
        TableView table;
        Bluff local;
        Camera cam;
        AudioSource audioOut;
        AudioClip tap;
        string user="",panel="",note="",nickname="",pass="",code="",message="",recovery="";
        bool atTable,busy,fetching,sound,haptics,motion,eco;
        int localLook,seat,dragCard=-1,version;
        float pollAt,walkAt,botAt,notifyUntil,flight=-1f;
        Vector2 joystick,startPointer,cardPointer,from;
        Vector3? destination;
        string Self=>room==null?"You":user;
        int Count=>room!=null?room.players.Length:practiceSeats;
        string Name(int index)=>room==null?bots[index]:room.players[index].name;
        static Vector3 Position(int x,int y)=>new Vector3((x-600)/83f,0,(628-y)/63f);
        void Awake(){
            Application.targetFrameRate=60;
            sound=Pref("sound",true);motion=Pref("motion",true);eco=Pref("eco",false);haptics=Pref("haptics",false);
            localLook=Mathf.Clamp(PlayerPrefs.GetInt("outfit",0),0,5);
            Quality();
            cam=new GameObject("Rooftop camera").AddComponent<Camera>();
            cam.gameObject.tag="MainCamera";cam.gameObject.AddComponent<AudioListener>();
            cam.clearFlags=CameraClearFlags.SolidColor;cam.backgroundColor=RoofArt.Paint("211e43");
            cam.fieldOfView=64;cam.farClipPlane=100;cam.nearClipPlane=.15f;
            cam.transform.position=new Vector3(0,5.2f,-9.2f);cam.transform.rotation=Quaternion.Euler(21,0,0);
            audioOut=gameObject.AddComponent<AudioSource>();
            tap=AudioClip.Create("Card tap",3200,1,32000,false);
            float[] samples=new float[3200];
            for(int i=0;i<samples.Length;i++)samples[i]=Mathf.Sin(i*.084f)*Mathf.Exp(-i*.0016f)*.18f;
            tap.SetData(samples,0);
            art.Build(transform);
            for(int i=0;i<6;i++)people[i]=art.Character(transform,i);
            Practice();
            try {client=new RoomClient(serverOrigin,Application.isEditor||Debug.isDebugBuild);}
            catch(Exception){Note("Private rooms need a configured HTTPS server.");}
        }
        static bool Pref(string key,bool fallback)=>PlayerPrefs.GetInt(key,fallback?1:0)!=0;
        void Quality(){Application.targetFrameRate=eco?30:60;QualitySettings.antiAliasing=eco?0:2;}
        void Ping(){
            if(sound)audioOut.PlayOneShot(tap);
            if(haptics&&Application.platform==RuntimePlatform.Android) {
                try {
                    using(var unity=new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
                    using(var activity=unity.GetStatic<AndroidJavaObject>("currentActivity")){
                        var host=activity;
                        host.Call("runOnUiThread",new AndroidJavaRunnable(()=>{
                            using(var player=new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
                            using(var current=player.GetStatic<AndroidJavaObject>("currentActivity"))
                            using(var window=current.Call<AndroidJavaObject>("getWindow"))
                            using(var view=window.Call<AndroidJavaObject>("getDecorView")){
                                view.Call<bool>("performHapticFeedback",1);
                            }
                        }));
                    }
                } catch(AndroidJavaException){haptics=false;}
            }
        }
        void Note(string text){note=text;notifyUntil=Time.unscaledTime+3.5f;}
        void Practice(){
            room=null;table=null;local=null;atTable=false;seat=0;destination=null;dragCard=-1;
            for(int i=0;i<6;i++){
                var p=people[i];p.root.gameObject.SetActive(i<practiceSeats);
                float theta=(practiceSeats==2?i*3:spots[i])*Mathf.PI/3;
                var pos=new Vector3(-Mathf.Sin(theta)*2.48f,.09f,-Mathf.Cos(theta)*2.42f);
                p.goal=pos;p.root.localPosition=pos;p.root.forward=-new Vector3(pos.x,0,pos.z);
                if(i==0)p.root.forward=Vector3.back;
                p.Dress(art,i==0?localLook:i);
            }
        }
        void Apply(Room next){
            if(next?.players==null||next.players.Length==0){
                if(room!=null){Practice();panel="";Note("Back on your practice roof.");}
                return;
            }
            int mine=Array.FindIndex(next.players,v=>v.name==user);
            if(mine<0||next.players.Length>6)return;
            bool joined=room==null;
            bool reposition=joined||next.players.Length!=room.players.Length;
            if(joined){local=null;table=null;destination=null;atTable=false;}
            room=next;seat=mine;
            for(int i=0;i<6;i++){
                var p=people[i];p.root.gameObject.SetActive(i<Count);
                if(i>=Count)continue;
                var other=room.players[i];
                p.Dress(art,other.look);
                var pos=Position(other.x,other.y);pos.y=.09f;
                if(reposition)p.root.localPosition=pos;
                if(i!=seat)p.goal=pos;
                if(!reposition&&waves[i]!=other.wave)p.waveUntil=Time.time+1.6f;
                waves[i]=other.wave;
            }
            if(next.game?.names!=null&&next.game.names.Length>0){
                bool fresh=table==null||next.game.round!=table.round;
                if(fresh||table.seq!=next.game.seq){
                    table=next.game;dragCard=-1;
                    if(fresh){panel="";atTable=true;}
                    else if(table.Choosing&&table.@event.actor!=user){
                        from=new Vector2(W/2,126);flight=Time.time;
                        people[table.claim.seat].throwUntil=Time.time+.38f;
                    }
                }
            }else if(table!=null){table=null;atTable=false;Note("Table closed.");}
        }
        async void Poll(){
            if(client==null||fetching||busy||user=="")return;
            fetching=true;int check=version;pollAt=Time.unscaledTime+.7f;
            var res=await client.Send("session");
            if(!this)return;
            fetching=false;
            if(check!=version)return;
            if(!string.IsNullOrEmpty(res.error)){Note(res.error);pollAt=Time.unscaledTime+3;return;}
            if(user!=res.name){user="";Practice();Note("Session ended. Sign in again.");return;}
            Apply(res.room);
        }
        async void Post(string command,Request data=null){
            if(busy)return;
            if(client==null){Note("Server not configured for this build.");return;}
            busy=true;version++;
            var res=await client.Send(command,data??new Request());
            if(!this)return;
            if(!string.IsNullOrEmpty(res.error)){busy=false;Note(res.error);return;}
            if(command=="logout"||command=="delete"){
                user=pass=recovery=message=code="";panel="";Practice();busy=false;return;
            }
            if(command=="login"||command=="signup"||command=="recover"){
                user=res.name;pass=code="";recovery=res.recovery??"";
                panel=recovery.Length>0?"Recovery code":"Friends";
            }
            if(command=="chat")message="";
            if(command=="join"||command=="create")panel="Friends";
            if(command=="report")Note("Message reported.");
            var updated=await client.Send("session");
            if(!this)return;
            busy=false;
            if(!string.IsNullOrEmpty(updated.error)){Note(updated.error);return;}
            Apply(updated.room);
        }
        void StartTable(){
            joystick=Vector2.zero;destination=null;panel="";
            if(table!=null&&!table.Done){atTable=true;return;}
            if(room!=null){
                if(!room.host){Note("Only the host can deal.");return;}
                if(Count<2){panel="Friends";Note("Invite a friend before dealing.");return;}
                Post("start");return;
            }
            local=new Bluff(bots.Take(practiceSeats).ToArray(),Environment.TickCount);
            table=local.View();atTable=true;dragCard=-1;flight=-1f;Ping();
        }
        void Act(string action,int card=-1){
            if(table==null||busy||table.Done||table.names[table.turn]!=Self)return;
            var g=table;
            if(room!=null)Post("move",new Request{action=action,card=card,seq=g.seq,round=g.round});
            else{
                if(!local.Act(0,action,card))return;
                table=local.View();botAt=Time.time+1.2f;
            }
            if(action=="play"){flight=Time.time;people[seat].throwUntil=Time.time+.38f;}
            Ping();
        }
        void Update(){
            if(Input.GetKeyDown(KeyCode.Escape)&&panel!="Recovery code"){
                if(panel!=""){panel="";pass="";}else atTable=false;
            }
            if(Time.unscaledTime>=pollAt&&user!="")Poll();
            if(atTable&&local!=null&&!table.Done&&table.turn!=0&&Time.time>=botAt&&panel==""){
                int who=table.turn;local.Bot();table=local.View();botAt=Time.time+1.25f;
                if(table.Choosing){
                    flight=Time.time;from=new Vector2(W*(who+.5f)/Count,108);
                    people[who].throwUntil=Time.time+.38f;
                }
            }
            var player=people[seat].root;
            var axis=Vector3.zero;
            if(panel==""&&!atTable){
                axis=new Vector3(joystick.x,0,-joystick.y);
                if(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow))axis.z++;
                if(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow))axis.z--;
                if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow))axis.x--;
                if(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow))axis.x++;
                if(axis.magnitude>.06f)destination=null;
                else if(destination.HasValue){
                    var delta=destination.Value-player.localPosition;delta.y=0;
                    if(delta.magnitude<.07f)destination=null;else axis=delta.normalized;
                }
            }else joystick=Vector2.zero;
            for(int i=0;i<Count;i++){
                var p=people[i];var pos=p.root.localPosition;
                var next=pos;
                if(i==seat){
                    next+=Vector3.ClampMagnitude(axis,1)*Time.deltaTime*3.25f;
                    next.x=Mathf.Clamp(next.x,-4.25f,4.25f);next.z=Mathf.Clamp(next.z,-3.5f,2.74f);next.y=.09f;
                    var horizontal=new Vector3(next.x,0,next.z);
                    if(horizontal.magnitude<1.77f){
                        next=horizontal.normalized*1.77f+Vector3.up*.09f;
                        if((next-pos).sqrMagnitude<.00001f)destination=null;
                    }
                }else if(room!=null)next=Vector3.MoveTowards(pos,p.goal,Time.deltaTime*4.5f);
                bool moving=(next-pos).sqrMagnitude>.000001f;
                if(moving)p.root.forward=(next-pos).normalized;
                p.root.localPosition=next;p.Animate(moving,Time.time);
                if(i==seat&&room!=null&&moving&&Time.time>walkAt&&!busy){
                    walkAt=Time.time+.28f;
                    Post("walk",new Request{x=Mathf.RoundToInt(600+83*next.x),y=Mathf.RoundToInt(628-63*next.z)});
                }
            }
            float aspect=Mathf.Min(cam.aspect,1);
            var target=atTable?new Vector3(0,5.4f,-4.1f):
                new Vector3(player.position.x*.74f,5.2f,-9.2f-Mathf.Max(0,.53f-aspect)*8);
            float f=motion?1-Mathf.Exp(-Time.deltaTime*7):1;
            cam.transform.position=Vector3.Lerp(cam.transform.position,target,f);
            cam.transform.rotation=Quaternion.Lerp(cam.transform.rotation,Quaternion.Euler(atTable?48:21,0,0),f);
        }
        void OnDestroy(){
            client?.Dispose();art.Dispose();
            if(tap)Destroy(tap);
            if(cam)Destroy(cam.gameObject);
            if(rounded)Destroy(rounded);
        }
    }
}
