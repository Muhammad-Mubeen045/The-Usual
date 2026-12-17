using System;
using System.Collections.Generic;
using System.Linq;

namespace Usual {
    [Serializable] public class Claim { public int seat,rank; }
    [Serializable] public class PlayEvent { public string kind, actor, message; public int card; }
    [Serializable] public class TableView {
        public int turn, seq, steps, rank, pile;
        public int[] hand,counts;
        public string[] names,winners;
        public string round;
        public Claim claim;
        public PlayEvent @event;
        // Unity may turn an explicit null into a default nested object.
        public bool Choosing => @event.kind=="play";
        public bool Done => winners!=null && winners.Length>0;
    }
    public sealed class Bluff {
        public static readonly string[] Ranks={"2","3","4","5","6","7","8","9","10","J","Q","K","A"};
        readonly Random random;
        readonly string[] names;
        readonly List<int>[] hands;
        readonly List<int> pile=new List<int>();
        int turn,steps,seq;
        Claim claim;
        PlayEvent last=new PlayEvent{kind="deal",message="Seven each. Claim a 2."};
        string[] winners=Array.Empty<string>();
        public Bluff(string[] roster,int seed){
            if(roster.Length<2||roster.Length>6||roster.Distinct().Count()!=roster.Length)throw new ArgumentException();
            random=new Random(seed);
            names=roster;
            var deck=Enumerable.Range(0,52).ToList();
            hands=new List<int>[names.Length];
            for(int i=0;i<names.Length;i++){
                hands[i]=new List<int>();
                for(int j=0;j<7;j++){
                    int index=random.Next(deck.Count);
                    hands[i].Add(deck[index]);deck.RemoveAt(index);
                }
                hands[i].Sort();
            }
        }
        public TableView View(int seat=0) => new TableView {
            hand=hands[seat].ToArray(),names=names,turn=turn,seq=seq,steps=steps,
            counts=hands.Select(h=>h.Count).ToArray(),pile=pile.Count,
            claim=claim,rank=claim?.rank??steps%13,@event=last,winners=winners
        };
        public bool Act(int seat,string act,int card=-1) {
            if(turn!=seat||winners.Length>0)return false;
            if(claim==null){
                if(act!="play"||!hands[seat].Remove(card))return false;
                pile.Add(card);claim=new Claim{seat=seat,rank=steps%13};steps++;
                last=new PlayEvent{kind="play",actor=names[seat],message=names[seat]+(seat==0?" claim ":" claims ")+Ranks[claim.rank]};
                turn=(turn+1)%names.Length;
            } else {
                if(act!="accept"&&act!="call")return false;
                last=new PlayEvent{kind=act,actor=names[turn],message=names[turn]+" accepted."};
                if(act=="call"){
                    last.card=pile[pile.Count-1];
                    bool lie=last.card%13!=claim.rank;
                    int take=lie?claim.seat:turn;
                    last.message=(lie?"Caught! ":"True! ")+names[take]+(take==0?" take ":" takes ")+pile.Count;
                    hands[take].AddRange(pile);pile.Clear();
                }
                if(hands[claim.seat].Count==0)winners=new[]{names[claim.seat]};
                else if(steps==52){
                    int min=hands.Min(h=>h.Count);
                    winners=names.Where((s,i)=>hands[i].Count==min).ToArray();
                }
                claim=null;
            }
            seq++;return true;
        }
        public void Bot(){
            if(claim!=null){
                Act(turn,random.NextDouble()<(hands[claim.seat].Count==0 ? .75 : .39)?"call":"accept");
            }else{
                var h=hands[turn];int index=h.FindIndex(k=>k%13==steps%13);
                Act(turn,"play",h[index<0?random.Next(h.Count):index]);
            }
        }
    }
}
