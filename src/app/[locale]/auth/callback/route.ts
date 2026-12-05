import {NextResponse,type NextRequest} from "next/server";
import {createServerClient,type CookieOptions} from "@supabase/ssr";
import {cookies} from "next/headers";
import {isLocale} from "@/lib/i18n";
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code");
 const tokenHash=request.nextUrl.searchParams.get("token_hash");
 const type=request.nextUrl.searchParams.get("type");
 const next=request.nextUrl.searchParams.get("next")||"/ru/account";
 const locale=next.split("/")[1];
 if(!isLocale(locale))return NextResponse.redirect(new URL("/ru/auth/login?error=invalid",request.url));
 const isRecovery=next===`/${locale}/auth/update-password`;
 const safeNext=isRecovery?next:`/${locale}/account`;
 const failureUrl=new URL(isRecovery?`/${locale}/auth/recover?error=invalid-link`:`/${locale}/auth/login?error=invalid`,request.url);
 if((!code&&!tokenHash)||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return NextResponse.redirect(failureUrl);
 const cookieStore=await cookies();
 const response=NextResponse.redirect(new URL(safeNext,request.url));
 const supabase=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>cookieStore.getAll(),setAll(items:{name:string;value:string;options:CookieOptions}[]){items.forEach(({name,value,options})=>{cookieStore.set(name,value,options);response.cookies.set(name,value,options)})}}});
 const {error}=code
  ?await supabase.auth.exchangeCodeForSession(code)
  :await supabase.auth.verifyOtp({token_hash:tokenHash!,type:type==="recovery"?"recovery":"email"});
 if(error)return NextResponse.redirect(failureUrl);
 return response;
}
