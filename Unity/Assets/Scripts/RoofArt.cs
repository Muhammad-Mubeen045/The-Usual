using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using static UnityEngine.PrimitiveType;

namespace Usual {
    public sealed class RoofArt {
        readonly Shader dusk=Resources.Load<Shader>("Rooftop");
        readonly Dictionary<string,Material> materials=new Dictionary<string,Material>();
        readonly List<Mesh> baked=new List<Mesh>();
        public static readonly string[] Jackets={"ef754c","56c9ae","a789e4","ecab40","5294cc","e671a7"};
        static readonly string[] Skin={"d78b60","a35e4a","e4a975","c67b58","905844","e4b086"};
        public static Color Paint(string hex) {
            ColorUtility.TryParseHtmlString("#"+hex,out var color);return color;
        }
        public Transform Group(string name,Transform parent,Vector3 position) {
            Transform t=new GameObject(name).transform;
            t.SetParent(parent,false);t.localPosition=position;return t;
        }
        public Transform Part(Transform parent,PrimitiveType kind,float x,float y,float z,
            float w,float h,float d,string hex,int glow=0) {
            var go=GameObject.CreatePrimitive(kind);
            var col=go.GetComponent<Collider>();
            if(col){col.enabled=false;Object.Destroy(col);}
            var t=go.transform;t.SetParent(parent,false);t.localPosition=new Vector3(x,y,z);
            t.localScale=new Vector3(w,kind==Cylinder?h*.5f:h,d);
            string key=hex+glow;
            if(!materials.TryGetValue(key,out var mat)){
                mat=new Material(dusk);mat.color=Paint(hex);mat.SetFloat("_Glow",glow);materials.Add(key,mat);
            }
            var renderer=go.GetComponent<Renderer>();
            renderer.sharedMaterial=mat;renderer.shadowCastingMode=ShadowCastingMode.Off;renderer.receiveShadows=false;
            return t;
        }
        public void SetTint(Transform piece,string hex) {
            string key=hex+"0";
            if(!materials.ContainsKey(key))materials[key]=new Material(dusk){color=Paint(hex)};
            piece.GetComponent<Renderer>().sharedMaterial=materials[key];
        }
        // Batch static geometry by material. Leave character joints independent.
        void Bake(Transform root) {
            var batches=new Dictionary<Material,List<CombineInstance>>();
            foreach(var mf in root.GetComponentsInChildren<MeshFilter>()){
                var mat=mf.GetComponent<Renderer>().sharedMaterial;
                if(!batches.ContainsKey(mat))batches.Add(mat,new List<CombineInstance>());
                batches[mat].Add(new CombineInstance{mesh=mf.sharedMesh,transform=root.worldToLocalMatrix*mf.transform.localToWorldMatrix});
                mf.gameObject.SetActive(false);Object.Destroy(mf.gameObject);
            }
            foreach(var set in batches){
                var mesh=new Mesh{indexFormat=IndexFormat.UInt32};mesh.CombineMeshes(set.Value.ToArray(),true,true);
                baked.Add(mesh);
                var part=Group("Dusk batch",root,Vector3.zero);
                part.gameObject.AddComponent<MeshFilter>().sharedMesh=mesh;
                part.gameObject.AddComponent<MeshRenderer>().sharedMaterial=set.Key;
            }
        }
        public void Dispose(){
            foreach(var m in materials.Values)Object.Destroy(m);
            foreach(var m in baked)Object.Destroy(m);
        }
        public void Build(Transform root) {
            var city=Group("Lahore at dusk",root,Vector3.zero);
            Part(city,Cube,0,5,46,150,54,.2f,"ffffff",2);
            Part(city,Sphere,4.4f,8.15f,22,2.2f,2.2f,.55f,"fff4c4",1);
            var random=new System.Random(115);
            for(int i=0;i<130;i++){
                float x=(float)random.NextDouble()*42-21,y=(float)random.NextDouble()*11+6;
                Part(city,Cube,x,y,21,.038f,.04f,.04f,"ffdfa1",1);
            }
            for(int row=0;row<3;row++)for(int i=-10;i<=10;i++){
                float z=11+row*7,x=i*2.55f+row%2*1.07f;
                float h=random.Next(16,55)/10f+row*.6f;
                Part(city,Cube,x,h*.5f-1,z,2.46f,h+2,3,row==0?"28263f":"493859");
                if(i%3==0)Part(city,Cube,x,h+.25f,z,.7f,.5f,.96f,"352943");
                for(int r=0;r<h-1;r++)for(int k=0;k<4;k++){
                    if(random.Next(3)==0)continue;
                    Part(city,Cube,x-.91f+k*.6f,h-r-.53f,z-1.51f,.23f,.26f,.04f,random.Next(2)==0?"ffc87d":"d98065",1);
                }
            }
            for(int i=-1;i<=1;i++){
                float x=-3+i*1.55f;
                Part(city,Cylinder,x,4.3f,16,1.55f,1.45f,1.55f,"503855");
                Part(city,Sphere,x,5,16,1.6f,1.65f,1.6f,"714559");
                Part(city,Cylinder,x,5.85f,16,.05f,.8f,.05f,"e9b168");
            }
            foreach(float x in new[]{-6f,.12f}){
                Part(city,Cylinder,x,3,16,.32f,8.25f,.32f,"493047");
                for(int i=0;i<3;i++)Part(city,Cylinder,x,5.3f+i*.82f,16,.56f,.125f,.56f,"a4645c");
                Part(city,Sphere,x,7.22f,16,.4f,.6f,.4f,"fdaa65");
            }
            Bake(city);
            var a=Group("Deck, lounge and string lights",root,Vector3.zero);
            Part(a,Cube,0,-.24f,0,13,.39f,12,"231c31");
            for(int i=-12;i<=12;i++)
                Part(a,Cube,0,-.06f,i*.47f,12.9f,.12f,.455f,i%2==0?"72505a":"674756");
            for(int i=-6;i<=6;i++){
                Part(a,Cube,i,.35f,5.3f,.085f,1,.085f,"251e36");
                if(i%2==0)Part(a,Cube,i,.93f,5.3f,.16f,.14f,.16f,"ffd48b",1);
            }
            Part(a,Cube,0,.8f,5.3f,13,.08f,.11f,"462843");
            Part(a,Cube,0,.25f,5.3f,13,.5f,.27f,"4d3445");
            for(int side=-1;side<=1;side+=2){
                float x=side*5.4f;
                Part(a,Cube,x,.33f,1,1.22f,.6f,4,"985045");
                Part(a,Cube,x+side*.56f,.72f,1,.25f,1.21f,4,"ad674d");
                for(int j=0;j<3;j++){
                    Part(a,Cube,x,.69f,j*1.3f-.3f,1.06f,.14f,1.25f,"db955f");
                    Part(a,Cube,x+side*.24f,1.06f,j*1.3f-.3f,.25f,.66f,.74f,j==1?"edb666":"2d887b").Rotate(0,0,-20*side);
                }
                for(int j=0;j<2;j++){
                    float xx=side*(j==0?3.85f:4.45f),zz=j==0?4:-2;
                    Part(a,Cylinder,xx,.37f,zz,.75f,.74f,.75f,"b45c47");
                    Part(a,Cylinder,xx,.72f,zz,.82f,.13f,.82f,"e1815a");
                    for(int k=0;k<10;k++){
                        float angle=k*2.4f;
                        Part(a,Sphere,xx+.19f*Mathf.Cos(angle),1.1f,zz+.19f*Mathf.Sin(angle),.2f,1.15f,.34f,k%2==0?"287463":"398756")
                          .rotation=Quaternion.Euler(0,angle*Mathf.Rad2Deg,18+k*4);
                    }
                }
            }
            for(int i=-10;i<=10;i++){
                float y=4.75f+.015f*i*i;
                Part(a,Cube,i*.64f,y,4,.66f,.024f,.025f,"241e34").Rotate(0,0,2.7f*i);
                Part(a,Cube,i*.64f,y-.11f,4,.042f,.21f,.042f,"32243a");
                Part(a,Sphere,i*.64f,y-.28f,4,.16f,.22f,.16f,"ffda8b",1);
            }
            Part(a,Cylinder,0,.035f,0,5.85f,.04f,5.85f,"b8724c");
            Part(a,Cylinder,0,.062f,0,5.68f,.02f,5.68f,"743348");
            Part(a,Cylinder,0,.079f,0,5.05f,.02f,5.05f,"904457");
            for(int i=0;i<42;i++){
                float a0=i*Mathf.PI/21;
                Part(a,Cube,2.68f*Mathf.Cos(a0),.082f,2.68f*Mathf.Sin(a0),.13f,.015f,.13f,"e2aa66").Rotate(0,45-a0*Mathf.Rad2Deg,0);
            }
            Part(a,Cylinder,0,.43f,0,1.05f,.78f,1.05f,"512c36");
            Part(a,Cylinder,0,.81f,0,2.92f,.21f,2.92f,"8a4434");
            Part(a,Cylinder,0,.92f,0,2.92f,.06f,2.92f,"e1ab60");
            Part(a,Cylinder,0,.955f,0,2.69f,.025f,2.69f,"21675e");
            for(int i=-1;i<=1;i++){
                Part(a,Cube,i*.135f,.981f+i*.005f,0,.22f,.015f,.31f,"fff4dc").Rotate(0,i*18,0);
                Part(a,Cube,i*.135f,.99f+i*.005f,0,.192f,.01f,.28f,"b34350").Rotate(0,i*18,0);
            }
            for(int i=0;i<2;i++){
                Part(a,Cylinder,.7f+i*.27f,1.09f,.28f,.18f,.24f,.18f,"ffeccc");
                Part(a,Cylinder,.7f+i*.27f,1.215f,.28f,.15f,.012f,.15f,"793c30");
            }
            Bake(a);
        }
        public sealed class Walker {
            public Transform root,torso,head;
            public Transform[] arms=new Transform[2],legs=new Transform[2],cloth=new Transform[3];
            public Vector3 goal;
            public float waveUntil,throwUntil,phase;
            public int jacket=-1;
            public void Dress(RoofArt art,int next){
                if(next==jacket)return;
                jacket=next;
                foreach(var part in cloth)art.SetTint(part,Jackets[next]);
            }
            public void Animate(bool moving,float now){
                if(moving)phase+=Time.deltaTime*11;
                float swing=moving?Mathf.Sin(phase)*34:0;
                torso.localPosition=Vector3.up*(.69f+Mathf.Abs(swing)*.0017f+Mathf.Sin(now*2.5f)*.009f);
                head.localRotation=Quaternion.Euler(1,Mathf.Sin(now*1.2f)*7,0);
                for(int i=0;i<2;i++){
                    int side=i==0?-1:1;
                    legs[i].localRotation=Quaternion.Euler(swing*side,0,0);
                    float z=(i==1&&now<waveUntil)?144+Mathf.Sin(now*14)*18:8*side;
                    float pitch=i==1&&now<throwUntil?-(throwUntil-now)*315:-swing*side*.82f;
                    arms[i].localRotation=Quaternion.Euler(pitch,0,z);
                }
            }
        }
        public Walker Character(Transform parent,int look) {
            var a=new Walker();a.root=Group("Rooftop player",parent,Vector3.zero);
            a.torso=Group("Torso",a.root,Vector3.up*.69f);
            a.head=Group("Head",a.torso,Vector3.up*.8f);
            Part(a.root,Cylinder,0,.012f,0,.83f,.011f,.58f,"301f36");
            a.cloth[0]=Part(a.torso,Cube,0,.25f,0,.52f,.61f,.36f,Jackets[look]);
            Part(a.torso,Cube,0,.23f,.186f,.13f,.51f,.021f,"fff3d8");
            Part(a.head,Cube,0,0,0,.54f,.54f,.48f,Skin[look]);
            Part(a.head,Cube,0,.235f,-.028f,.61f,.17f,.56f,"261c2b");
            Part(a.head,Cube,0,.036f,-.211f,.55f,.39f,.11f,"211a29");
            if(look==1||look==5)Part(a.head,Cube,0,-.21f,-.23f,.62f,.63f,.19f,"251e30");
            if(look==0||look==4){
                Part(a.head,Cube,0,.31f,0,.62f,.16f,.56f,"222442");
                Part(a.head,Cube,0,.243f,.27f,.66f,.052f,.31f,"2f3454");
                Part(a.head,Cube,0,.314f,.283f,.13f,.094f,.018f,Jackets[look]);
            }
            Part(a.head,Cube,0,-.151f,.246f,.105f,.026f,.015f,"813a35");
            for(int i=0;i<2;i++){
                int s=i*2-1;
                Part(a.head,Cube,s*.117f,-.015f,.247f,.055f,.084f,.02f,"24192c");
                Part(a.head,Cube,s*.117f,.067f,.245f,.085f,.024f,.014f,"30233a");
                Part(a.head,Cube,s*.27f,.128f,0,.057f,.157f,.46f,"271b2d");
                a.arms[i]=Group("Shoulder",a.torso,new Vector3(s*.324f,.46f,0));
                a.cloth[i+1]=Part(a.arms[i],Cube,0,-.18f,0,.168f,.47f,.25f,Jackets[look]);
                Part(a.arms[i],Cube,0,-.46f,0,.155f,.17f,.19f,Skin[look]);
                a.legs[i]=Group("Hip",a.torso,new Vector3(s*.132f,.007f,0));
                Part(a.legs[i],Cube,0,-.24f,0,.222f,.54f,.262f,"24243c");
                Part(a.legs[i],Cube,0,-.531f,.042f,.25f,.16f,.37f,"fff0ca");
            }
            a.jacket=look;return a;
        }
    }
}
