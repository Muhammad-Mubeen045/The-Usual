Shader "Usual/Dusk" {
    Properties { _Color ("Tint",Color) = (1,1,1,1) _Glow ("Glow",Float) = 0 }
    SubShader {
        Tags {"RenderType"="Opaque"}
        Pass {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            fixed4 _Color;
            float _Glow;
            struct Varying {float4 pos:SV_POSITION; half3 tint:COLOR0;};
            Varying vert(appdata_base v) {
                Varying o;
                o.pos=UnityObjectToClipPos(v.vertex);
                float3 world=mul(unity_ObjectToWorld,v.vertex).xyz;
                float3 n=UnityObjectToWorldNormal(v.normal);
                half sun=saturate(dot(n,normalize(float3(-.36,.77,-.48))));
                half rim=saturate(dot(n,normalize(float3(.48,.35,.72))));
                half3 light=half3(.52,.49,.65)+sun*half3(.57,.53,.43)+rim*half3(.42,.24,.15);
                half3 base=_Color.rgb*lerp(light,half3(1,1,1),_Glow);
                float fog=saturate((length(world.xz-_WorldSpaceCameraPos.xz)-15)/55);
                o.tint=lerp(base,half3(.73,.38,.43),fog*.83);
                if(_Glow>1.5) {
                    half h=saturate((world.y-4)/23);
                    o.tint=lerp(half3(1,.59,.38),half3(.14,.12,.31),sqrt(h));
                }
                return o;
            }
            fixed4 frag(Varying i):SV_Target { return fixed4(i.tint,1); }
            ENDCG
        }
    }
}
