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
        public static readonly string[] Skin={"d78b60","a35e4a","e4a975","c67b58","905844","e4b086"};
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
        public Transform wall,deck,skyline;
        public void Build(Transform root) {
            var city=skyline=Group("Lahore at dusk",root,Vector3.zero);
            var random=new System.Random(115);
            for(int side=0;side<4;side++){
                var block=Group("Neighbourhood",city,Vector3.zero);
                block.localRotation=Quaternion.Euler(0,side*90,0);
                Part(block,Cube,0,5,54,109,58,.2f,"ffffff",2);
                for(int n=0;n<45;n++)
                    Part(block,Cube,random.Next(-36,36),random.Next(11,25),40,.055f,.05f,.04f,"ffdfa1",1);
                for(int row=0;row<2;row++)for(int i=-9;i<=9;i++){
                    float z=23+row*9,x=i*3.45f+row%2*1.07f;
                    float h=random.Next(8,46)/10f+row*1.63f;
                    Part(block,Cube,x,h*.5f-5,z,3.37f,h+10,3,row==0?"38263f":"493859");
                    if(i%3==0)Part(block,Cube,x,h+.25f,z,.7f,.5f,.96f,"352943");
                    for(int r=0;r<4;r++)for(int k=0;k<4;k++){
                        if(random.Next(3)==0)continue;
                        Part(block,Cube,x-1.08f+k*.72f,h-r-.53f,z-1.51f,.26f,.38f,.04f,random.Next(2)==0?"ffc87d":"d98065",1);
                    }
                }
            }
            Part(city,Sphere,5,7,32,2.2f,2.2f,.55f,"fff4c4",1);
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
            var a=deck=Group("Deck, lounge and string lights",root,Vector3.zero);
            Part(a,Cube,0,-.32f,0,30,.55f,24,"231c31");
            for(int i=0;i<34;i++)
                Part(a,Cube,0,-.06f,-11.75f+i*.5f,30,.12f,.489f,i%2==0?"795055":"725051");
            Part(a,Cube,0,.5f,9.5f,30,1.1f,5,"553945");
            for(int i=0;i<10;i++)Part(a,Cube,0,1.06f,7.25f+i*.5f,30,.08f,.491f,"905854");
            float slope=-Mathf.Atan(.55f)*Mathf.Rad2Deg;
            Part(a,Cube,0,.505f,6,30,.09f,2.28f,"805054").Rotate(slope,0,0);
            for(int i=0;i<=8;i++)
                Part(a,Cube,0,.006f+i*.1375f,5+i*.25f,30,.013f,.035f,i%4==0?"eaa36c":"4c3043").Rotate(slope,0,0);
            for(int side=-1;side<=1;side+=2){
                float z=side*11.96f,h=RoofPlan.Floor(z);
                for(int i=-14;i<=14;i+=2){
                    Part(a,Cube,i,h+.54f,z,.11f,1.08f,.11f,"2d2234");
                    if(i%4==0)Part(a,Cube,i,h+1,z,.22f,.28f,.22f,"ffd48b",1);
                }
                foreach(float y in new[]{.27f,.65f,1.05f}){
                    Part(a,Cube,0,y+h,z,30,.066f,.075f,"35273b");
                    Part(a,Cube,14.95f*side,y,-3.5f,.075f,.066f,17,"35273b");
                    Part(a,Cube,14.95f*side,y+.55f,6,.075f,.066f,2.29f,"35273b").Rotate(slope,0,0);
                    Part(a,Cube,14.95f*side,y+1.1f,9.5f,.075f,.066f,5,"35273b");
                }
                for(int i=-11;i<=11;i+=2)Part(a,Cube,side*14.95f,RoofPlan.Floor(i)+.54f,i,.11f,1.08f,.11f,"2d2234");
                for(int j=0;j<2;j++){
                    float xx=side*(j==0?12.3f:5.65f),zz=j==0?3.3f:-8.8f;
                    Part(a,Cylinder,xx,.37f,zz,.75f,.74f,.75f,"b45c47");
                    Part(a,Cylinder,xx,.72f,zz,.82f,.13f,.82f,"e1815a");
                    for(int k=0;k<10;k++){
                        float angle=k*2.4f;
                        Part(a,Sphere,xx+.19f*Mathf.Cos(angle),1.1f,zz+.19f*Mathf.Sin(angle),.2f,1.15f,.34f,k%2==0?"287463":"398756")
                          .rotation=Quaternion.Euler(0,angle*Mathf.Rad2Deg,18+k*4);
                    }
                }
            }
            void Couch(float x,float z,float yaw){
                var seat=Group("Chai bench",a,new Vector3(x,RoofPlan.Floor(z),z));
                seat.localRotation=Quaternion.Euler(0,yaw,0);
                Part(seat,Cube,0,.34f,0,4,.61f,1.1f,"985045");
                Part(seat,Cube,0,.82f,.49f,4,1.13f,.22f,"ad674d");
                for(int i=-1;i<=1;i++){
                    Part(seat,Cube,i*1.32f,.69f,0,1.28f,.18f,1,"db955f");
                    Part(seat,Cube,i*1.32f,1.05f,.21f,.84f,.62f,.26f,i==0?"2d887b":"d98152").Rotate(-16,0,0);
                }
            }
            Couch(-8.9f,9,0);Couch(8.9f,9,0);Couch(-11.1f,-6.4f,-90);Couch(-9,-8.64f,180);
            void Stand(float x,float z,float w,float d,float h,string color){
                Part(a,Cube,x,h,z,w,.16f,d,color);
                for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
                    Part(a,Cube,x+i*w*.4f,h*.5f,z+j*d*.4f,.12f,h,.12f,"452634");
            }
            Stand(-9,-6.4f,2,1,.52f,"cc8547");
            for(int i=0;i<4;i++)Part(a,Cylinder,-9.6f+.4f*i,.72f,-6.4f,.17f,.21f,.17f,"ffeccc");
            Stand(-8,2,2.14f,2.14f,.91f,"834b39");
            Part(a,Cube,-8,1,2,1.91f,.032f,1.91f,"e3ad63");
            for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
                Part(a,Cylinder,-8+i*.86f,1.02f,2+j*.86f,.16f,.015f,.16f,"322338");
            Stand(8,2,1.74f,2.94f,.84f,"205576");
            Part(a,Cube,8,1.03f,2,1.86f,.25f,.034f,"252335");
            Part(a,Cube,8,1.16f,2,1.86f,.025f,.04f,"fff4d8");
            Part(a,Sphere,8.44f,.995f,1.48f,.15f,.15f,.15f,"fff4d8");
            wall=Group("Gallery",root,Vector3.zero);
            foreach(float x in new[]{7,11})Part(wall,Cube,x,1.54f,-5,.17f,3.1f,.17f,"452634");
            Part(wall,Cube,9,2.04f,-5,4.82f,2.95f,.25f,"b06a41");
            Part(wall,Cube,9,2.04f,-5.14f,4.53f,2.68f,.05f,"403458");
            Part(wall,Sphere,9.8f,2.57f,-5.22f,.84f,.84f,.08f,"ffcf7a",1);
            for(int i=-5;i<=5;i++){
                float h=random.Next(5,16)/10f;
                Part(wall,Cube,9+i*.4f,.72f+h/2,-5.23f,.37f,h,.04f,"242339");
            }
            Bake(wall);
            foreach(float z in new[]{10,3.4f,-10.8f}){
                for(int i=-18;i<=18;i++){
                    float y=4.17f+.0065f*i*i;
                    Part(a,Cube,i*.82f,y,z,.86f,.024f,.025f,"241e34").Rotate(0,0,.9f*i);
                    Part(a,Cube,i*.82f,y-.11f,z,.043f,.21f,.042f,"32243a");
                    Part(a,Sphere,i*.82f,y-.28f,z,.16f,.22f,.16f,"ffda8b",1);
                }
                foreach(float x in new[]{-14.9f,14.9f})Part(a,Cylinder,x,3.13f,z,.09f,6.26f,.09f,"241e34");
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
        public Transform BuildTown(Transform root){
            var town=Group("Old City",root,Vector3.zero);
            void Box(float x,float y,float z,float w,float h,float d,string col,int glow=0){
                Part(town,Cube,x,y,-z,w,h,d,col,glow);
            }
            Box(0,-.28f,132,202,.5f,202,"547653");
            foreach(int x in new[]{-83,-44,0,44,83}){
                Box(x,.01f,132,9,.06f,199,"413d4b");
                for(int z=35;z<229;z+=6)Box(x,.05f,z,.11f,.016f,3,"ecc371");
            }
            foreach(int z in new[]{96,132,166}){
                Box(0,0,z,199,.06f,10,"423d4b");
                for(int x=-96;x<97;x+=6)Box(x,.044f,z,3,.014f,.105f,"ffda84");
            }
            var rng=new System.Random(662);
            for(int i=-10;i<=10;i++)foreach(int j in new[]{-1,1}){
                int h=4+rng.Next(16);
                Box(i*10,h/2f,132+j*106,10,h,9,"554257");
                Box(j*106,h/2f,132+i*10,9,h,10,"52465a");
                for(int k=0;k<6;k++){
                    Box(i*10-3+k%3*3,h-1-k/3*2,132+j*101.42f,.9f,1.38f,.09f,"ffbb6a",1);
                    Box(j*101.42f,h-1-k/3*2,132+i*10-3+k%3*3,.09f,1.38f,.9f,"ffbb6a",1);
                }
            }
            string[] paint={"ce7955","479484","af5d76","7863a7","477ba5","93435b"};
            for(int i=0;i<6;i++){
                Vector4 block=RoofPlan.Buildings[i];float x=block.x,z=-block.y,h=i%2==0?10.4f:7.3f;
                Box(x,h/2,z,11,h,7.9f,paint[i]);Box(x,h,z,11.4f,.31f,8.4f,"fcbd7d");
                for(int k=-2;k<=2;k++){
                    for(int row=0;row<(i%2==0?3:2);row++){
                        Box(x+2.09f*k,1.68f+row*3.1f,z+3.97f,1.66f,2.17f,.14f,"472e41");
                        Box(x+2.09f*k,1.68f+row*3.1f,z+4.05f,1.45f,1.93f,.11f,"ffc379",1);
                        Box(x+2.09f*k,1.68f+row*3.1f,z+4.13f,.075f,2,.09f,"593346");
                    }
                }
                for(int j=-8;j<=8;j++){
                    Box(x+j*.64f,3.13f,z+4.7f,.648f,.32f,1.5f,j%2==0?"ffcb8b":paint[i]);
                    if(j%2==0)Part(town,Sphere,x+j*.64f,2.86f,-z-5.4f,.16f,.24f,.16f,"ffcf7e",1);
                }
            }
            for(int j=10;j<RoofPlan.Buildings.Length;j++){
                var block=RoofPlan.Buildings[j];Box(block.x,4,-block.y,block.z*2-.5f,8,block.w*2-.5f,"a56853");
                Box(block.x,8,-block.y,block.z*2,.4f,block.w*2,"daa866");
            }
            for(int i=-7;i<=7;i++)foreach(int z in new[]{89,125,139,173}){
                Part(town,Cylinder,i*13+6,1.5f,-z,.35f,3,.35f,"684238");
                Part(town,Sphere,i*13+6,3.65f,-z,2.78f,3.18f,2.84f,"35744d");
                Box(i*13+3,1.94f,z,.105f,3.88f,.105f,"383441");
                Box(i*13+3,3.87f,z,.52f,.76f,.52f,"ffd797",1);
            }
            Box(56,.025f,54,50,.11f,24,"247e88");
            for(int i=0;i<52;i++)Box(33+rng.Next(46),.09f,43+rng.Next(21),1.45f,.01f,.11f,"70b6b7");
            Box(-54,.014f,73,39,.06f,29,"4a854b");
            foreach(int i in new[]{-1,1}){
                Box(-54,.057f,73+13*i,38,.014f,.16f,"ffecc2");
                Box(-54+19*i,.057f,73,.16f,.014f,26,"ffecc2");
                foreach(int j in new[]{-1,1})Box(-54+3.3f*j,1.32f,73+13*i,.15f,2.64f,.15f,"fff2d5");
                Box(-54,2.65f,73+13*i,6.7f,.14f,.15f,"fff2d5");
            }
            Box(-57,.55f,182,18,1.1f,6,"704254");Box(-57,3,180,17,5.6f,.25f,"3d2948");
            for(int i=-8;i<=8;i++)Box(-57+i,3,180.18f,.22f,2+Mathf.Abs(i)*.41f,.19f,i%2==0?"fc9068":"71d7bb",1);
            Box(0,1.9f,151,4,3.81f,2,"93553f");Box(0,2.5f,208,2,5,2,"7d4852");
            Bake(town);return town;
        }
        public sealed class Walker {
            public Transform root,torso,head,original;
            public string identity="";
            public Transform[] hands=new Transform[2];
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
                a.hands[i]=Part(a.arms[i],Cube,0,-.46f,0,.155f,.17f,.19f,Skin[look]);
                a.legs[i]=Group("Hip",a.torso,new Vector3(s*.132f,.007f,0));
                Part(a.legs[i],Cube,0,-.24f,0,.222f,.54f,.262f,"24243c");
                Part(a.legs[i],Cube,0,-.531f,.042f,.25f,.16f,.37f,"fff0ca");
            }
            a.jacket=look;return a;
        }
    }
}
