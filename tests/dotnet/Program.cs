using Usual;
using System;
using System.Linq;

for(int n=2;n<=6;n++){
    var players=Enumerable.Range(1,n).Select(i=>"seat"+i).ToArray();
    for(int seed=0;seed<400;seed++){
        var g=new Bluff(players,seed);
        if(g.Act(1,"play",g.View(1).hand[0]))throw new Exception("accepted a wrong turn");
        if(g.Act(0,"play",g.View(1).hand[0]))throw new Exception("accepted someone else's card");
        for(int i=0;;i++){
            var v=g.View();
            int[] cards=Enumerable.Range(0,n).SelectMany(j=>g.View(j).hand).ToArray();
            if(cards.Length+v.pile!=n*7||cards.Distinct().Count()!=cards.Length)
                throw new Exception("card accounting error");
            if(v.Done)break;
            if(i>=104)throw new Exception("deal never settled");
            g.Bot();
        }
    }
    Console.WriteLine("Passed 400 C# simulations with "+n+" seats.");
}
