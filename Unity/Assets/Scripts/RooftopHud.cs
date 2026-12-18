using UnityEngine;
using System;
using System.Linq;

namespace Usual {
    public partial class Rooftop {
        const float W=412;
        float H,scale,offsetX,offsetY;
        Texture2D rounded;
        GUIStyle plate,words,entry;
        bool driving;
        int page;
        string oldRound="";
        int oldSeq=-1;
        const string Ink="17182c",Paper="fff0da",Gold="ffca82",Mint="89e5c6",Soft="c2bfd3",Tile="31304b";
        void InitHud(){
            rounded=new Texture2D(36,36,TextureFormat.RGBA32,false);
            rounded.wrapMode=TextureWrapMode.Clamp;
            for(int x=0;x<36;x++)for(int y=0;y<36;y++){
                float dx=Mathf.Max(0,Mathf.Abs(x-17.5f)-6),dy=Mathf.Max(0,Mathf.Abs(y-17.5f)-6);
                rounded.SetPixel(x,y,new Color(1,1,1,Mathf.Clamp01(12-Mathf.Sqrt(dx*dx+dy*dy))));
            }
            rounded.Apply();
            plate=new GUIStyle{border=new RectOffset(13,13,13,13)};
            plate.normal.background=rounded;
            words=new GUIStyle(GUI.skin.label){richText=false,wordWrap=true,clipping=TextClipping.Clip};
            entry=new GUIStyle(GUI.skin.textField){fontSize=17,padding=new RectOffset(12,12,12,10),richText=false};
        }
        void Box(Rect r,string hex,float a=1){
            if(Event.current.type!=EventType.Repaint)return;
            var tint=RoofArt.Paint(hex);tint.a=a;GUI.color=tint;
            plate.Draw(r,GUIContent.none,false,false,false,false);GUI.color=Color.white;
        }
        void Label(Rect r,string text,int size=15,string col=Paper,bool bold=false,TextAnchor align=TextAnchor.MiddleCenter){
            if(Event.current.type!=EventType.Repaint)return;
            words.normal.textColor=RoofArt.Paint(col);words.fontSize=size;words.alignment=align;
            words.fontStyle=bold?FontStyle.Bold:FontStyle.Normal;
            GUI.Label(r,text??"",words);
        }
        bool Button(Rect r,string text,bool hot=false){
            Box(r,hot?Gold:Tile);
            Label(r,text,15,hot?Ink:Paper,true);
            return GUI.Button(r,GUIContent.none,GUIStyle.none);
        }
        void OnGUI(){
            if(people[0]==null)return;
            if(rounded==null)InitHud();
            Rect area=Screen.safeArea;
            scale=Mathf.Min(area.width/W,area.height/740f);
            if(scale<=0)return;
            H=area.height/scale;offsetX=area.center.x-W*scale/2;offsetY=Screen.height-area.yMax;
            var matrix=GUI.matrix;
            GUI.matrix=Matrix4x4.TRS(new Vector3(offsetX,offsetY),Quaternion.identity,Vector3.one*scale);
            if(panel!="")Panel();
            else if(atTable&&table!=null)Cards();
            else Roof();
            if(Time.unscaledTime<notifyUntil){
                var r=new Rect(15,H-73,W-30,58);Box(r,"fee7b9");Label(r,note,14,Ink,true);
            }
            GUI.matrix=matrix;
        }
        void Roof(){
            var e=Event.current;
            for(int i=0;i<Count;i++){
                if(!people[i].root.gameObject.activeSelf)continue;
                Vector3 screen=cam.WorldToScreenPoint(people[i].root.position+Vector3.up*2.15f);
                if(screen.z<0)continue;
                string name=i==seat?"YOU":Name(i);
                float width=Mathf.Clamp(name.Length*7+18,48,135);
                var tag=new Rect((screen.x-offsetX)/scale-width/2,(Screen.height-screen.y-offsetY)/scale-12,width,24);
                Box(tag,i==seat?Gold:Ink,.94f);Label(tag,name,11,i==seat?Ink:Paper,true);
            }
            if(Button(new Rect(10,14,169,47),room==null?"My roof  /  "+Count:"Private roof  /  "+Count))panel="Friends";
            if(Button(new Rect(302,14,100,47),"Settings"))panel="Settings";
            if(Button(new Rect(193,14,95,47),kitePosition.HasValue?"Run":"Map"))panel=kitePosition.HasValue?"Kite Run":InTown?"City":"Explore";
            if(Button(new Rect(302,73,100,40),"Recenter"))ResetCamera();
            if(kitePosition.HasValue)KiteHud();else{
            Label(new Rect(50,73,312,24),"L A H O R E    /    D U S K",11,Gold,true);
            Label(new Rect(40,94,332,48),"The Usual",31,Paper,true);
            }
            var center=new Vector2(76,H-159);
            Box(new Rect(18,H-217,116,116),Ink,.61f);
            Box(new Rect(center.x-22+joystick.x*32,center.y-22+joystick.y*32,44,44),Paper,.84f);
            if(Button(new Rect(283,H-218,111,44),"Wave")){
                people[seat].waveUntil=Time.time+1.7f;
                if(room!=null)Post("wave");else people[1].waveUntil=Time.time+2.25f;
            }
            if(Button(new Rect(241,H-159,153,55),kitePosition.HasValue?"Kite Run":table!=null&&!table.Done?"Back to Bluff":"Play Bluff",true))StartTable();
            if(Button(new Rect(13,H-73,122,53),"Friends"))panel="Friends";
            if(Button(new Rect(145,H-73,122,53),"Chat"))panel="Chat";
            if(Button(new Rect(277,H-73,122,53),"Outfit"))panel="Outfit";
            if(room?.chat!=null&&room.chat.Length>0){
                var m=room.chat[room.chat.Length-1];var rect=new Rect(22,H-290,368,60);
                Box(rect,Ink,.84f);Label(rect,m.name+"   "+m.text,13);
            }
            Vector2 pointer=e.mousePosition;
            if(e.type==EventType.MouseDown&&Vector2.Distance(pointer,center)<78){
                driving=true;path.Clear();e.Use();
            }
            if(driving&&(e.type==EventType.MouseDrag||e.type==EventType.MouseDown)){
                joystick=Vector2.ClampMagnitude((pointer-center)/35,1);e.Use();
            }
            if(e.rawType==EventType.MouseUp){driving=false;joystick=Vector2.zero;}
            Orbit(e,pointer);
        }
        void Face(Rect r,int card){
            Box(r,Paper);
            if(card<0){
                var inner=new Rect(r.x+4,r.y+4,r.width-8,r.height-8);
                Box(inner,"89394e");Label(inner,"U",23,Gold,true);return;
            }
            int s=card/13;
            string color=s%2==1?"b42f43":Ink;
            Label(new Rect(r.x+1,r.y+5,30,25),Bluff.Ranks[card%13],19,color,true);
            // ASCII suit initials remain legible with the built-in Android font.
            Label(new Rect(r.x+2,r.y+29,28,20),new[]{"S","H","C","D"}[s],14,color,true);
            Label(new Rect(r.x+4,r.yMax-30,r.width-8,26),new[]{"Spade","Heart","Club","Diamond"}[s],11,color,true);
        }
        void Cards(){
            var g=table;
            bool mine=g.names[g.turn]==Self&&!g.Done&&!busy;
            if(oldRound!=g.round||oldSeq!=g.seq){oldRound=g.round;oldSeq=g.seq;page=0;dragCard=-1;}
            if(Button(new Rect(10,12,78,43),"Roof")){atTable=false;return;}
            if(Button(new Rect(325,12,77,43),"Rules"))panel="Rules";
            Box(new Rect(110,11,192,48),Ink,.85f);
            Label(new Rect(110,10,192,46),"Bluff    "+g.steps+" / 52",17,Gold,true);
            int k=0;float gap=389f/(g.names.Length-1);
            for(int i=0;i<g.names.Length;i++){
                if(g.names[i]==Self)continue;
                var r=new Rect(13+k++*gap,70,gap-5,65);
                Box(r,i==g.turn&&!g.Done?"915342":Ink,.95f);
                Label(r,g.names[i].Substring(0,Math.Min(10,g.names[i].Length))+"\n"+g.counts[i]+" cards",12,Paper,true);
            }
            float mid=H*.46f;
            var mat=new Rect(37,mid-141,338,289);
            Box(mat,"c99258");Box(new Rect(42,mid-136,328,279),"11433f");
            string top=g.Done?string.Join(" & ",g.winners)+" won":g.Choosing?g.@event.message:"Next claim   "+Bluff.Ranks[g.rank];
            Label(new Rect(58,mid-134,296,56),top,19,Paper,true);
            Face(new Rect(W/2-33,mid-74,66,95),g.@event.kind=="call"?g.@event.card:-1);
            Label(new Rect(54,mid+26,304,48),(g.Choosing?"":g.@event.message+"   /   ")+"Pile "+g.pile,14,Mint);
            if(g.Done){
                if((room==null||room.host)&&Button(new Rect(135,mid+80,142,49),"Deal again",true))StartTable();
            }else if(mine&&g.Choosing){
                if(Button(new Rect(66,mid+78,134,50),"Call bluff",true))Act("call");
                if(Button(new Rect(211,mid+78,134,50),"Accept"))Act("accept");
            }else Label(new Rect(56,mid+78,300,47),mine?"Flick up or tap a card":g.names[g.turn]+" to play",16,Gold,true);
            if(Button(new Rect(12,H-197,86,42),"Chat"))panel="Chat";
            if(g.hand.Length>9&&Button(new Rect(286,H-197,114,42),"More cards"))page=(page+1)%((g.hand.Length+8)/9);
            Label(new Rect(100,H-197,180,42),"Your hand   "+g.hand.Length,15,Paper,true);
            var ev=Event.current;
            int shown=Math.Min(g.hand.Length-page*9,9);
            float step=Mathf.Min(71,317f/Math.Max(1,shown-1)),left=(W-68-(shown-1)*step)/2;
            for(int j=0;j<shown;j++){
                int index=j+page*9;
                var rect=new Rect(left+j*step,H-132+Mathf.Abs(j-(shown-1)*.5f)*3,68,103);
                if(dragCard!=index)Face(rect,g.hand[index]);
                if(mine&&!g.Choosing&&ev.type==EventType.MouseDown&&rect.Contains(ev.mousePosition)&&
                     (j==shown-1||ev.mousePosition.x<rect.x+step)){
                    dragCard=index;startPointer=cardPointer=ev.mousePosition;ev.Use();
                }
            }
            if(dragCard>=0&&dragCard<g.hand.Length){
                if(ev.type==EventType.MouseDrag){cardPointer=ev.mousePosition;ev.Use();}
                Face(new Rect(cardPointer.x-34,cardPointer.y-53,68,103),g.hand[dragCard]);
                if(ev.rawType==EventType.MouseUp){
                    int selected=g.hand[dragCard];dragCard=-1;
                    if(Vector2.Distance(startPointer,ev.mousePosition)<12||startPointer.y-ev.mousePosition.y>40){
                        from=ev.mousePosition;Act("play",selected);
                    }
                }
            }
            float t=(Time.time-flight)/.4f;
            if(motion&&t>=0&&t<1){
                Vector2 spot=Vector2.Lerp(from,new Vector2(W/2,mid-27),t);
                spot.y-=Mathf.Sin(t*Mathf.PI)*80;
                var before=GUI.matrix;
                GUIUtility.RotateAroundPivot(22*Mathf.Sin(t*Mathf.PI),spot);
                Face(new Rect(spot.x-33,spot.y-47,66,95),-1);GUI.matrix=before;
            }
        }
        void Panel(){
            float y=Mathf.Max(10,(H-710)*.5f);
            Box(new Rect(7,y,398,702),Ink,.99f);
            Label(new Rect(24,y+15,285,48),panel,23,Paper,true,TextAnchor.MiddleLeft);
            if(panel!="Recovery code"&&Button(new Rect(321,y+16,68,43),"Close")){
                panel="";pass="";GUI.FocusControl(null);return;
            }
            y+=82;
            bool Action(string label,bool primary=false){
                var rect=new Rect(25,y,362,46);y+=56;
                return Button(rect,label,primary);
            }
            void Text(string text,float height=56){
                Label(new Rect(27,y,358,height),text,15,Soft,false,TextAnchor.MiddleLeft);y+=height+5;
            }
            string Field(string value,int length,bool secret=false){
                var rect=new Rect(25,y,362,48);y+=59;
                return secret?GUI.PasswordField(rect,value,'*',length,entry):GUI.TextField(rect,value,length,entry);
            }
            switch(panel){
                case "Kite Run":
                    if(summary!="")Text(summary,90);
                    Text(room==null?"Chase five gold kites. Follow the directions and move within 1.25 metres of each kite. The clock continues in menus.":"Race to each gold kite. The first person to reach it scores. Most points after five catches wins.",114);
                    if(kitePosition.HasValue){
                        if(Action("Resume",true))panel="";
                        if((room==null||room.host)&&Action("End run")){
                            if(room==null)StopKites();else Post("end");panel="";
                        }
                    }else if(room==null||room.host){
                        if(Action(room==null?"Solo time trial":"Start for everyone",true))Launch();
                    }else Text("The host starts the race.");
                    break;
                case "City":
                    for(int i=0;i<stopIds.Length;i++)if(Action(stopNames[i],i==9))Travel(i);
                    break;
                case "Explore":
                    if(Action("Explore the neighbourhood",true))panel="City";
                    if((table==null||room==null)&&Action("Kite Run",true))panel="Kite Run";
                    Text("Drag to rotate. Pinch or scroll to zoom. Choose a place to walk there.",70);
                    for(int i=0;i<RoofPlan.Stops.Length;i++){
                        var delta=RoofPlan.Stops[i]-people[seat].root.localPosition;
                        if(Action(RoofPlan.Places[i]+"    /    "+Mathf.RoundToInt(delta.magnitude)+" m")){
                            panel="";ResetCamera();Go(RoofPlan.Stops[i]);
                        }
                    }
                    Text("The other tables are landmarks in this build.",50);
                    break;
                case "Friends":
                    if(user==""){
                        Text("Play on a private roof with up to five friends. Use a nickname and a unique test passphrase.",74);
                        if(Action("Sign in",true))panel="Sign in";
                        if(Action("Create account"))panel="Create account";
                        if(Action("Recover account"))panel="Recover account";
                        Text("For local play, start the Node server on your laptop and use USB reverse forwarding on port 8787. Practice works offline.",106);
                    }else if(room==null){
                        Text("Signed in as "+user);
                        if(Action("Create private roof",true))Post("create");
                        Text("Friend’s invitation code",35);
                        code=Field(code,8);
                        if(Action("Join roof"))Post("join",new Request{code=code.Trim()});
                        if(Action("Sign out"))Post("logout");
                        if(Action("Delete account"))panel="Delete account";
                    }else{
                        Text(room.host?"Invite code     "+room.code:"Hosted by "+room.players[0].name,38);
                        if(room.host&&Action("Refresh invite"))Post("rotate");
                        foreach(var person in room.players){
                            Label(new Rect(26,y,157,44),person.name,14);
                            if(person.name!=user){
                                if(room.host&&Button(new Rect(187,y,96,44),"Remove"))Post("remove",new Request{name=person.name});
                                if(Button(new Rect(292,y,90,44),"Block")){nickname=person.name;panel="Block";}
                            }
                            y+=48;
                        }
                        if(room.host&&table!=null&&Action("Close table"))Post("end");
                        if(Action("Leave roof"))Post("leave");
                    }
                    break;
                case "Block":
                    Text("Block "+nickname+" and leave the room? You cannot share future rooms together.",100);
                    if(Action("Block and leave"))Post("block",new Request{name=nickname});
                    break;
                case "Create account":case "Sign in":case "Recover account":
                    Text("Player name   /   3–18 letters, numbers or _",39);nickname=Field(nickname,18);
                    if(panel=="Recover account"){Text("Recovery code",34);code=Field(code,44);}
                    Text(panel=="Recover account"?"New passphrase, at least 15 characters":"Passphrase   /   15–128 characters",39);
                    pass=Field(pass,128,true);
                    if(Action(busy?"Connecting…":panel,true)&&!busy){
                        Post(panel=="Sign in"?"login":panel=="Create account"?"signup":"recover",new Request{name=nickname.Trim(),password=pass,code=code});
                        pass="";
                    }
                    Text("Your player name and a salted passphrase verifier are stored by the server. Keep the recovery code private. Settings includes privacy and deletion information.",118);
                    break;
                case "Recovery code":
                    Text("Save this code privately. Anyone with it can reset your passphrase. It is shown once.",90);
                    Text(recovery,82);
                    if(Action("I've saved it",true)){recovery="";panel="Friends";}
                    break;
                case "Delete account":
                    Text("Enter your passphrase to permanently delete your account and associated blocks, reports and session.",105);
                    pass=Field(pass,128,true);
                    if(Action("Permanently delete")){Post("delete",new Request{password=pass});pass="";}
                    break;
                case "Chat":
                    if(room==null){Text("Sign in and join a private roof to chat with friends.");if(Action("Friends"))panel="Friends";break;}
                    Text("Recent messages   /   Tap a message to report",40);
                    if(room.chat!=null)foreach(var m in room.chat.Skip(Math.Max(0,room.chat.Length-5))){
                        var line=new Rect(22,y,368,64);Box(line,Tile);
                        Label(line,m.name+"   "+m.text,14);
                        if(m.name!=user&&GUI.Button(line,GUIContent.none,GUIStyle.none)){code=m.id;panel="Report";}
                        y+=70;
                    }
                    message=Field(message,200);
                    if(Action("Send",true)&&!string.IsNullOrWhiteSpace(message))Post("chat",new Request{text=message});
                    break;
                case "Report":
                    Text("Send this message to the server operator? It can be held for review for up to 30 days.",105);
                    if(Action("Report message")){Post("report",new Request{id=code});panel="Chat";}break;
                case "Outfit":
                    if(Action("Create from a gallery photo",true))PickPhoto();
                    Text("On Android the photo suggests skin, hair and beard colours locally. Or enter a 15-digit code from the playtest Avatar screen.",93);
                    styleCode=Field(styleCode,15);
                    if(Action("Apply character code"))SavePortrait();
                    if(Action("Remove portrait")){styleCode="";SavePortrait();}
                    Text("Choose your jacket colour.",30);
                    for(int i=0;i<6;i++){
                        var r=new Rect(37+(i%3)*118,y+(i/3)*99,102,88);
                        Box(r,RoofArt.Jackets[i]);
                        if(localLook==i)Label(r,"ON",17,Ink,true);
                        if(GUI.Button(r,GUIContent.none,GUIStyle.none)){
                            localLook=i;PlayerPrefs.SetInt("outfit",i);people[seat].Dress(art,i);
                            if(room!=null)Post("look",new Request{look=i});panel="";
                        }
                    }
                    break;
                case "Settings":
                    if(Action("Sound     "+(sound?"On":"Off"))){sound=!sound;PlayerPrefs.SetInt("sound",sound?1:0);}
                    if(Action("Camera and cards     "+(motion?"Animated":"Reduced"))){motion=!motion;PlayerPrefs.SetInt("motion",motion?1:0);}
                    if(Action("Vibration     "+(haptics?"On":"Off"))){haptics=!haptics;PlayerPrefs.SetInt("haptics",haptics?1:0);}
                    if(Action(eco?"Graphics     Battery saver":"Graphics     High")){eco=!eco;PlayerPrefs.SetInt("eco",eco?1:0);Quality();}
                    if(room==null&&Action("Practice seats     "+practiceSeats+"   +")){
                        practiceSeats=practiceSeats%6+1;if(practiceSeats==1)practiceSeats=2;Practice();
                    }
                    if(Action("Privacy and accounts"))panel="Privacy";
                    if(Action("How to play"))panel="Rules";
                    break;
                case "Privacy":
                    Text("Chosen photos stay on device. This client stores a style code and preferences locally. Online play sends nickname, chat, outfit colour, moves and game position. The server keeps 30 room messages in memory. No microphone or GPS.",187);
                    Text("Your session stays in memory in Unity. The server keeps its hash for up to seven days. Reports can stay 30 days. To delete an account, leave the room, open Friends and choose Delete account.",165);
                    if(Action("Reset local preferences")){PlayerPrefs.DeleteAll();Note("Preferences cleared for the next launch.");}
                    break;
                case "Rules":
                    Text("Move with the lower left pad, WASD or by tapping the floor. Tap the green table to play. On the roof, press Wave to greet a friend.",117);
                    Text("Bluff   /   Tap a card or throw it upward. Claims go from 2 to Ace. A card can be a lie. S, H, C and D mean spades, hearts, clubs and diamonds.",123);
                    Text("The next player accepts or calls. If the card was a lie, the player who threw it takes the pile. A wrong caller takes the pile instead. Empty your hand and survive the call to win. After 52 claims the fewest cards wins.",165);
                    break;
            }
        }
    }
}
