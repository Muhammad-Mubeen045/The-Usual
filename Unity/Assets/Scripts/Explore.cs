using UnityEngine;
using System.Collections.Generic;

namespace Usual {
    // Mirror public/space.js with Unity +Z facing the raised terrace.
    internal static class RoofPlan {
        static readonly Vector4[] Obstacles={
            new Vector4(-8,2,1.46f,1.46f),new Vector4(8,2,1.22f,1.85f),
            new Vector4(-9,-6.4f,1.45f,1.03f),new Vector4(-11.1f,-6.4f,.92f,2.8f),
            new Vector4(-9,-8.64f,2.38f,.85f),new Vector4(9,-5,2.77f,.64f),
            new Vector4(-8.9f,9,2.67f,.9f),new Vector4(8.9f,9,2.67f,.9f),
            new Vector4(-12.3f,3.3f,.84f,.84f),new Vector4(12.3f,3.3f,.84f,.84f),
            new Vector4(-5.65f,-8.8f,.76f,.76f),new Vector4(5.65f,-8.8f,.76f,.76f)
        };
        public static readonly string[] Places={"Card circle","Carrom club","Table tennis","Chai corner","Photo wall","Sky terrace"};
        public static readonly Vector3[] Stops={
            new Vector3(0,0,-2.5f),new Vector3(-8,0,-.2f),new Vector3(8,0,-.4f),
            new Vector3(-7.1f,0,-6.4f),new Vector3(9,0,-7.4f),new Vector3(0,0,9.7f)
        };
        public static readonly Vector4[] Buildings={
            new Vector4(-19,-115,5.94f,4.46f),new Vector4(-6,-115,5.94f,4.46f),
            new Vector4(7,-115,5.94f,4.46f),new Vector4(20,-115,5.94f,4.46f),
            new Vector4(31,-144,5.94f,4.46f),new Vector4(-32,-145,5.94f,4.46f),
            new Vector4(56,-54,25,12),new Vector4(-57,-182,9,3),new Vector4(0,-208,1,1),new Vector4(0,-151,2,1),
            new Vector4(38,-114,6,5),new Vector4(-57,-114,8,5),new Vector4(-74,-142,6,6),new Vector4(-25,-193,5,5),new Vector4(-76,-196,6,6),
            new Vector4(-38,-114,6,5),new Vector4(57,-114,8,5),new Vector4(74,-142,6,6),new Vector4(25,-193,5,5),new Vector4(76,-196,6,6)
        };
        public static float Floor(float z)=>Mathf.Clamp((z-5)*.55f,0,1.1f);
        public static Vector3 Limit(Vector3 v){
            bool town=v.z< -22;
            if(town){
                v.x=Mathf.Clamp(v.x,-99,99);v.z=Mathf.Clamp(v.z,-231,-33);
            }else{
            v.y=0;v.x=Mathf.Clamp(v.x,-14.5f,14.5f);v.z=Mathf.Clamp(v.z,-11.5f,11.5f);
            if(v.sqrMagnitude<1.83f*1.83f)v=v.sqrMagnitude<.00001f?Vector3.back*1.83f:v.normalized*1.83f;
            }
            for(int pass=0;pass<2;pass++)foreach(var r in town?Buildings:Obstacles){
                float dx=v.x-r.x,dz=v.z-r.y;
                float ax=r.z-Mathf.Abs(dx),az=r.w-Mathf.Abs(dz);
                if(ax<=0||az<=0)continue;
                if(ax<az)v.x=r.x+Mathf.Sign(dx)*r.z;else v.z=r.y+Mathf.Sign(dz)*r.w;
            }
            v.y=town?.072f:Floor(v.z)+.012f+.078f*Mathf.Clamp01((3-v.magnitude)*6);
            return v;
        }
        static bool Clear(Vector3 a,Vector3 b){
            int n=Mathf.CeilToInt((b-a).magnitude*10);
            for(int i=1;i<n;i++){
                var v=Vector3.Lerp(a,b,(float)i/n);
                if(v.x*v.x+v.z*v.z<1.829f*1.829f)return false;
                foreach(var r in a.z< -22?Buildings:Obstacles)
                    if(Mathf.Abs(v.x-r.x)<r.z-.001f&&Mathf.Abs(v.z-r.y)<r.w-.001f)return false;
            }
            return true;
        }
        static List<Vector3> nodes;
        static float[,] cost;
        static bool inCity;
        static void BuildPaths(bool city){
            inCity=city;
            nodes=new List<Vector3>();
            foreach(var r in city?Buildings:Obstacles)for(int x=-1;x<=1;x+=2)for(int z=-1;z<=1;z+=2){
                var pt=new Vector3(r.x+x*(r.z+.09f),0,r.y+z*(r.w+.09f));
                var floor=Limit(pt);
                if(Mathf.Abs(pt.x-floor.x)+Mathf.Abs(pt.z-floor.z)<.001f)nodes.Add(floor);
            }
            if(!city)for(int i=0;i<12;i++)nodes.Add(Quaternion.Euler(0,i*30,0)*Vector3.forward*2);
            cost=new float[nodes.Count,nodes.Count];
            for(int i=0;i<nodes.Count;i++)for(int j=0;j<i;j++)
                cost[i,j]=cost[j,i]=Clear(nodes[i],nodes[j])?Vector3.Distance(nodes[i],nodes[j]):float.PositiveInfinity;
        }
        public static void Route(Vector3 a,Vector3 b,Stack<Vector3> path){
            path.Clear();b=Limit(b);
            if(Clear(a,b)){path.Push(b);return;}
            if(nodes==null||inCity!=(a.z< -22))BuildPaths(a.z< -22);
            int n=nodes.Count;
            var prev=new int[n+1];var dist=new float[n+1];var used=new bool[n+1];
            for(int i=0;i<=n;i++){
                prev[i]=-1;dist[i]=i<n&&Clear(a,nodes[i])?Vector3.Distance(a,nodes[i]):float.PositiveInfinity;
            }
            for(int k=0;k<=n;k++){
                int m=-1;float min=float.PositiveInfinity;
                for(int j=0;j<=n;j++)if(!used[j]&&dist[j]<min){m=j;min=dist[j];}
                if(m<0)return;
                if(m==n)break;
                used[m]=true;
                for(int j=0;j<=n;j++){
                    if(used[j])continue;
                    float d=j<n?cost[m,j]:Clear(nodes[m],b)?Vector3.Distance(nodes[m],b):float.PositiveInfinity;
                    if(min+d<dist[j]){dist[j]=min+d;prev[j]=m;}
                }
            }
            path.Push(b);
            for(int i=prev[n];i>=0;i=prev[i])path.Push(nodes[i]);
        }
        public static Vector3? Ground(Ray ray){
            float nearest=float.PositiveInfinity;
            Vector3? goal=null;
            for(int i=0;i<3;i++){
                var plane=i==0?new Plane(Vector3.up,0):i==1?new Plane(new Vector3(0,1,-.55f),Vector3.forward*5):
                    new Plane(Vector3.up,Vector3.up*1.1f);
                if(!plane.Raycast(ray,out float d)||d>=nearest)continue;
                var v=ray.GetPoint(d);
                if(Mathf.Abs(v.x)>15||Mathf.Abs(v.z)>12||(v.z<=5?0:v.z<7?1:2)!=i)continue;
                nearest=d;goal=v;
            }
            return goal;
        }
    }

    public partial class Rooftop {
        readonly Stack<Vector3> path=new Stack<Vector3>();
        float heading,pitch=17.5f,distance=8.72f;
        bool tracking,dragged,pinching;
        Vector2 press,previous;
        void ResetCamera(){heading=0;pitch=17.5f;distance=8.72f;}
        void Go(Vector3 target){
            RoofPlan.Route(people[seat].root.localPosition,target,path);
            if(path.Count==0)Note("Choose a clear spot on the deck.");
        }
        void Orbit(Event e,Vector2 point){
            if(pinching||driving){tracking=false;return;}
            if(e.type==EventType.ScrollWheel){
                distance=Mathf.Clamp(distance+e.delta.y*.32f,4.1f,15.5f);e.Use();
            }
            if(e.type==EventType.MouseDown&&point.y>142&&point.y<H-225){
                tracking=true;dragged=false;press=previous=point;e.Use();
            }
            if(!tracking)return;
            if(e.type==EventType.MouseDrag){
                if((point-press).magnitude>5)dragged=true;
                if(dragged){
                    var d=point-previous;
                    heading+=d.x*.46f;pitch=Mathf.Clamp(pitch+d.y*.29f,8.6f,69);
                    previous=point;
                }
                e.Use();
            }
            if(e.rawType!=EventType.MouseUp)return;
            tracking=false;
            if(dragged||(point-press).magnitude>5)return;
            var ray=cam.ScreenPointToRay(new Vector3(offsetX+point.x*scale,Screen.height-offsetY-point.y*scale));
            if(InTown){
                if(new Plane(Vector3.up,0).Raycast(ray,out float length)){
                    var spot=ray.GetPoint(length);
                    if(Mathf.Abs(spot.x)<=100&&spot.z>=-232&&spot.z<=-32)Go(spot);
                }
                return;
            }
            var top=new Plane(Vector3.up,Vector3.up*.968f);
            if(top.Raycast(ray,out float hit)&&Vector3.Distance(ray.GetPoint(hit),Vector3.up*.968f)<1.51f)StartTable();
            else if(RoofPlan.Ground(ray) is Vector3 floor)Go(floor);
        }
        void Follow(Transform player){
            pinching=!atTable&&panel==""&&Input.touchCount==2;
            if(pinching){
                tracking=driving=false;joystick=Vector2.zero;
                var a=Input.GetTouch(0);var b=Input.GetTouch(1);var separation=a.position-b.position;
                if(separation.magnitude>12)distance=Mathf.Clamp(distance*(separation-a.deltaPosition+b.deltaPosition).magnitude/separation.magnitude,4.1f,15.5f);
            }
            cam.fieldOfView=cam.aspect<.7f?61:49;
            var rotation=Quaternion.Euler(pitch,heading,0);
            var pivot=player.position+Vector3.up*1.28f+Quaternion.Euler(0,heading,0)*Vector3.forward*1.44f;
            var target=pivot-rotation*Vector3.forward*distance*(cam.aspect<.7f?1.08f:1);
            target.y=Mathf.Max(target.y,RoofPlan.Floor(target.z)+1.72f);
            if(atTable){target=new Vector3(0,5.4f,-4.1f);pivot=new Vector3(0,.92f,0);}
            float amount=motion?1-Mathf.Exp(-Time.unscaledDeltaTime*13):1;
            cam.transform.position=Vector3.Lerp(cam.transform.position,target,amount);
            cam.transform.rotation=Quaternion.Slerp(cam.transform.rotation,Quaternion.LookRotation(pivot-target),amount);
            if(art.wall!=null){
                var eye=cam.transform.position;
                float dz=player.position.z-eye.z;
                float t=Mathf.Abs(dz)<.0001f?-1:(-5-eye.z)/dz;
                var cross=Vector3.Lerp(eye,player.position+Vector3.up*.82f,t);
                art.wall.gameObject.SetActive((!InTown||atTable)&&(atTable||t<0||t>1||Mathf.Abs(cross.x-9)>2.94f||cross.y>3.86f));
            }
        }
        void OnApplicationFocus(bool active){
            if(active)return;
            tracking=driving=pinching=false;joystick=Vector2.zero;path.Clear();
        }
    }
}
