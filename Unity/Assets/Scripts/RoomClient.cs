using System;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace Usual {
    [Serializable] public class Request {
        public string name,password,code,action,round,text,id,stop;
        public int seq,card,x,y,look;
    }
    [Serializable] public class Player {
        public string name;
        public float x,y; public int seat,look,lastTrip; public Style avatar;
        public long wave;
    }
    [Serializable] public class Message {public string id,name,text;}
    [Serializable] public class Room {
        public Player[] players;
        public bool host;
        public string code,notice;
        public Message[] chat;
        public TableView game;
        public Race race;
    }
    [Serializable] public class Response {
        public string name,recovery,error;
        public Room room;
    }
    // Only the OS networking stack sees cookies. No password or session is written to PlayerPrefs.
    public sealed class RoomClient : IDisposable {
        readonly HttpClient client;
        readonly CancellationTokenSource cancel=new CancellationTokenSource();
        public RoomClient(string origin,bool dev){
            var address=new Uri(origin,UriKind.Absolute);
            if (address.GetLeftPart(UriPartial.Authority)!=origin || address.UserInfo.Length!=0 ||
                (address.Scheme!="https" && !(dev && origin=="http://127.0.0.1:8787")))
                throw new ArgumentException("Choose an HTTPS server origin.");
            var handler=new HttpClientHandler{AllowAutoRedirect=false,UseCookies=true,CookieContainer=new CookieContainer()};
            client=new HttpClient(handler){BaseAddress=address,Timeout=TimeSpan.FromSeconds(10)};
            client.DefaultRequestHeaders.Add("Origin",origin);
        }
        public async Task<Response> Send(string endpoint,Request command=null) {
            try {
                using(var req=new HttpRequestMessage(command==null?HttpMethod.Get:HttpMethod.Post,"/api/"+endpoint)){
                    if(command!=null){
                        req.Content=new StringContent(JsonUtility.ToJson(command),Encoding.UTF8,"application/json");
                        req.Content.Headers.ContentType.CharSet=null;
                    }
                    using(var result=await client.SendAsync(req,cancel.Token)){
                        string body=await result.Content.ReadAsStringAsync();
                        if((int)result.StatusCode>=300&&(int)result.StatusCode<400)
                            return new Response{error="Unexpected redirect."};
                        var value=JsonUtility.FromJson<Response>(body);
                        if(value==null || (!result.IsSuccessStatusCode && string.IsNullOrEmpty(value.error)))
                            return new Response{error="Server did not accept the request."};
                        return value;
                    }
                }
            }catch(Exception) {
                return new Response{error="Connection unavailable. Check the server and USB link."};
            }
        }
        public void Dispose(){cancel.Cancel();client.Dispose();cancel.Dispose();}
    }
}
