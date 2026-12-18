using System;
using System.Linq;
using UnityEngine;

namespace Usual {
    [Serializable] public class Drop {public float x,z;}
    [Serializable] public class Score {public string name;public int points;}
    [Serializable] public class Race {
        public string id,last;
        public int caught;
        public Drop target;
        public Score[] scores;
        public bool Running=>!string.IsNullOrEmpty(id)&&caught<5&&target!=null;
    }
    public partial class Rooftop {
        Transform kite;
        Vector3? kitePosition;
        int caught;
        float began;
        string summary="";
        readonly Vector2[] drops={new Vector2(0,9.4f),new Vector2(-5.1f,4.2f),new Vector2(5.1f,4.2f),
            new Vector2(12.7f,-1.3f),new Vector2(-12.7f,-1.3f),new Vector2(-3.4f,-7.6f),
            new Vector2(3.4f,-7.6f),new Vector2(11.4f,-9.8f),new Vector2(-9.5f,6.9f),
            new Vector2(9.5f,6.9f),new Vector2(-5.4f,-1.3f),new Vector2(5.4f,-1.3f)};
        void MakeKite(){
            kite=art.Group("Kite Run",transform,Vector3.zero);
            var paper=art.Group("Folded paper",kite,Vector3.zero);
            paper.localRotation=Quaternion.Euler(0,0,45);
            art.Part(paper,PrimitiveType.Cube,0,0,0,.9f,.9f,.05f,"ffc139",1);
            art.Part(paper,PrimitiveType.Cube,0,.225f,-.036f,.89f,.43f,.03f,"ff8138",1);
            art.Part(paper,PrimitiveType.Cube,0,0,-.062f,.19f,.19f,.02f,"fff3ca",1);
            for(int j=0;j<5;j++)art.Part(kite,PrimitiveType.Cube,.08f*Mathf.Sin(j),-.7f-.144f*j,0,.066f,.19f,.022f,"ffd860",1);
            kite.gameObject.SetActive(false);
        }
        void BeginKites(){
            path.Clear();joystick=Vector2.zero;ResetCamera();pitch=36;distance=11;
            if(panel=="Kite Run"||panel=="Explore"||panel=="Friends")panel="";
            atTable=false;summary="";caught=0;began=Time.unscaledTime;
        }
        void Launch(){
            if(room!=null){
                if(!room.host||Count<2||table!=null){Note("The host needs two players and a free roof.");return;}
                Post("race");return;
            }
            BeginKites();DropAt(people[seat].root.localPosition);
        }
        void DropAt(Vector3 previousPoint){
            var options=drops.Where(q=>(q-new Vector2(previousPoint.x,previousPoint.z)).magnitude>9).ToArray();
            var point=options[UnityEngine.Random.Range(0,options.Length)];
            kitePosition=new Vector3(point.x,RoofPlan.Floor(point.y),point.y);
        }
        void StopKites(){
            kitePosition=null;path.Clear();ResetCamera();kite.gameObject.SetActive(false);
        }
        void UpdateKites(Room current){
            var run=current.race;
            if(run!=null&&run.Running){
                if(!kitePosition.HasValue)BeginKites();
                if(caught!=run.caught){
                    Ping();Note(run.last+" caught a kite!");
                    int i=Array.FindIndex(current.players,p=>p.name==run.last);
                    if(i>=0)people[i].waveUntil=Time.time+1;
                }
                caught=run.caught;
                kitePosition=new Vector3(run.target.x,RoofPlan.Floor(-run.target.z),-run.target.z);
            }else if(kitePosition.HasValue){
                StopKites();
                if(run!=null&&run.caught==5&&run.scores!=null){
                    summary=string.Join("     ",run.scores.OrderByDescending(s=>s.points).Select(s=>s.name+"  "+s.points));
                    if(panel==""||panel=="Kite Run")panel="Kite Run";
                }else Note("Kite Run ended.");
            }
        }
        void TickKites(Transform player){
            if(!kitePosition.HasValue)return;
            var delta=kitePosition.Value-player.localPosition;delta.y=0;
            if(room==null&&delta.magnitude<=1.25f){
                Ping();people[seat].waveUntil=Time.time+1;
                if(++caught==5){
                    float elapsed=Time.unscaledTime-began;
                    float best=Mathf.Min(elapsed,PlayerPrefs.GetFloat("kite-best",elapsed));
                    PlayerPrefs.SetFloat("kite-best",best);
                    summary="Five caught in "+elapsed.ToString("0.0")+" s. Best time "+best.ToString("0.0")+" s.";
                    StopKites();panel="Kite Run";return;
                }
                DropAt(kitePosition.Value);
            }
            kite.gameObject.SetActive(true);
            float swing=motion?Mathf.Sin(Time.time*3):0;
            kite.localPosition=kitePosition.Value+Vector3.up*(1.84f+.16f*swing);
            kite.localRotation=Quaternion.Euler(14,heading,swing*15);
        }
        void KiteHud(){
            var delta=kitePosition.Value-people[seat].root.localPosition;delta.y=0;
            Vector3 axis=Quaternion.Euler(0,-heading,0)*delta;
            float angle=Mathf.Atan2(axis.x,axis.z)*Mathf.Rad2Deg;
            string[] bearings={"Ahead","Up right","Right","Down right","Behind","Down left","Left","Up left"};
            string status=room==null?(Time.unscaledTime-began).ToString("0.0")+" s":
                "Score "+(room.race.scores?.FirstOrDefault(s=>s.name==Self)?.points??0);
            Box(new Rect(12,70,270,70),Ink,.91f);
            Label(new Rect(12,73,270,30),"Kite "+(caught+1)+" / 5      "+status,15,Gold,true);
            Label(new Rect(12,102,270,30),bearings[(Mathf.RoundToInt(angle/45)+8)%8]+"     "+delta.magnitude.ToString("0.0")+" m",15);
        }
    }
}
