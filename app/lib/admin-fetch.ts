import {supabase} from "@/app/lib/supabase";
export async function adminFetch(input:string,init:RequestInit={}){
 const {data:{session}}=await supabase.auth.getSession();
 const headers=new Headers(init.headers);
 if(session)headers.set("Authorization","Bearer "+session.access_token);
 return fetch(input,{...init,headers});
}
