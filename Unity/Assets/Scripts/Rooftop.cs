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
        RoofArt art;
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
        bool pendingWalk;
        string Self=>room==null?"You":user;
        int Count=>room!=null?room.players.Length:practiceSeats;
        string Name(int index)=>room==null?bots[index]:room.players[index].name;
        static Vector3 Position(float x,float y)=>RoofPlan.Limit(new Vector3((x-600)/83f,0,(628-y)/63f));
        void Awake(){
            Application.targetFrameRate=60;
            sound=Pref("sound",true);motion=Pref("motion",true);eco=Pref("eco",false);haptics=Pref("haptics",false);
            localLook=Mathf.Clamp(PlayerPrefs.GetInt("outfit",0),0,5);
            styleCode=PlayerPrefs.GetString("style-code","");Quality();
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
            // Load shader resources on the main thread after scene deserialization.
            art=new RoofArt();art.Build(transform);MakeKite();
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
            StopKites();summary="";pendingWalk=false;room=null;table=null;local=null;atTable=false;seat=0;path.Clear();dragCard=-1;
            for(int i=0;i<6;i++){
                var p=people[i];p.root.gameObject.SetActive(i<practiceSeats);
                float theta=(practiceSeats==2?i*3:spots[i])*Mathf.PI/3;
                var pos=new Vector3(-Mathf.Sin(theta)*2.48f,.09f,-Mathf.Cos(theta)*2.42f);
                p.goal=pos;p.root.localPosition=pos;p.root.forward=-new Vector3(pos.x,0,pos.z);
                if(i==0)p.root.forward=Vector3.back;
                p.Dress(art,i==0?localLook:i);ApplyFace(p,i==0?Style.Parse(styleCode):null,i);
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
            if(joined){StopKites();local=null;table=null;path.Clear();atTable=false;}
            var before=room;room=next;seat=mine;
            for(int i=0;i<6;i++){
                var p=people[i];p.root.gameObject.SetActive(i<Count);
                if(i>=Count)continue;
                var other=room.players[i];
                p.Dress(art,other.look);
                var pos=Position(other.x,other.y);
                bool trip=reposition||before.players[i].lastTrip!=other.lastTrip;
                if(trip){
                    p.root.localPosition=pos;
                    if(i==seat){path.Clear();ResetCamera();if(panel=="City")panel="";}
                }
                ApplyFace(p,i==seat?Style.Parse(styleCode):other.avatar,i);
                if(i!=seat)p.goal=pos;
                if(!reposition&&waves[i]!=other.wave)p.waveUntil=Time.time+1.6f;
                waves[i]=other.wave;
            }
            UpdateKites(next);
            if(next.game?.names!=null&&next.game.names.Length>0){
                bool fresh=table==null||next.game.round!=table.round;
                if(fresh||table.seq!=next.game.seq){
                    table=next.game;dragCard=-1;
                    if(fresh){panel="";path.Clear();atTable=true;}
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
            if(!string.IsNullOrEmpty(res.error)){
                if(command=="walk"&&room!=null&&kitePosition.HasValue){
                    var server=room.players[seat];people[seat].root.localPosition=Position(server.x,server.y);
                    path.Clear();pendingWalk=false;
                }
                busy=false;Note(res.error);return;
            }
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
            if(kitePosition.HasValue){panel="Kite Run";return;}
            joystick=Vector2.zero;path.Clear();panel="";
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
            PollPortrait();ShowDistrict();
            var player=people[seat].root;
            float walkingSpeed=InTown?6.4f:3.9f;
            var axis=Vector3.zero;
            if(panel==""&&!atTable){
                axis=new Vector3(joystick.x,0,-joystick.y);
                if(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow))axis.z++;
                if(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow))axis.z--;
                if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow))axis.x--;
                if(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow))axis.x++;
                if(axis.magnitude>.06f){
                    path.Clear();axis=Quaternion.Euler(0,heading,0)*axis;
                }else if(path.Count>0){
                    var delta=path.Peek()-player.localPosition;delta.y=0;
                    if(delta.magnitude<.015f)path.Pop();
                    axis=Vector3.ClampMagnitude(delta/Mathf.Max(.001f,Time.deltaTime*walkingSpeed),1);
                }
            }else joystick=Vector2.zero;
            for(int i=0;i<Count;i++){
                var p=people[i];var pos=p.root.localPosition;
                var next=pos;
                if(i==seat){
                    next=RoofPlan.Limit(pos+Vector3.ClampMagnitude(axis,1)*Mathf.Min(Time.deltaTime,.12f)*walkingSpeed);
                }else if(room!=null){
                    next=Vector3.MoveTowards(pos,p.goal,Time.deltaTime*5.1f);
                    next.y=RoofPlan.Limit(next).y;
                }
                var flat=next-pos;flat.y=0;
                bool moving=flat.sqrMagnitude>.000001f;
                if(moving)p.root.forward=flat.normalized;
                p.root.localPosition=next;p.Animate(moving,Time.time);
                if(i==seat&&room!=null&&moving)pendingWalk=true;
                if(i==seat&&room!=null&&pendingWalk&&Time.time>walkAt&&!busy){
                    pendingWalk=false;
                    walkAt=Time.time+.28f;
                    Post("walk",new Request{x=Mathf.RoundToInt(600+83*next.x),y=Mathf.RoundToInt(628-63*next.z)});
                }
            }
            TickKites(player);Follow(player);
        }
        void OnDestroy(){
            client?.Dispose();art?.Dispose();
            if(tap)Destroy(tap);
            if(cam)Destroy(cam.gameObject);
            if(rounded)Destroy(rounded);
        }
    }
}
