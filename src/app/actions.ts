"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";
import { z } from "zod";

const credentials=z.object({email:z.string().email().max(255),password:z.string().min(8).max(128)});
export async function authenticate(formData:FormData){
 const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";
 if(!hasSupabaseConfig())redirect(`/${locale}/auth/login?error=not-configured`);
 const supabase=await createSupabaseServerClient();if(!supabase)redirect(`/${locale}/auth/login?error=not-configured`);
 const parsed=credentials.safeParse({email:formData.get("email"),password:formData.get("password")});if(!parsed.success)redirect(`/${locale}/auth/login?error=invalid`);
 const {error}=await supabase.auth.signInWithPassword(parsed.data);if(error)redirect(`/${locale}/auth/login?error=credentials`);redirect(`/${locale}/account`);
}
const registration=z.object({email:z.string().email().max(255),password:z.string().min(10).max(128),fullName:z.string().trim().min(3).max(160),studentNumber:z.string().trim().min(2).max(60),university:z.string().trim().min(2).max(160),housingPreference:z.enum(["women","men","mixed"]),faculty:z.string().trim().min(2).max(160),course:z.coerce.number().int().min(1).max(12),phone:z.string().trim().min(7).max(24)});
export async function registerStudent(formData:FormData){
 const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";
 if(!hasSupabaseConfig())redirect(`/${locale}/auth/register?error=not-configured`);
 const supabase=await createSupabaseServerClient();if(!supabase)redirect(`/${locale}/auth/register?error=not-configured`);
 const parsed=registration.safeParse({email:formData.get("email"),password:formData.get("password"),fullName:formData.get("fullName"),studentNumber:formData.get("studentNumber"),university:formData.get("university"),housingPreference:formData.get("housingPreference"),faculty:formData.get("faculty"),course:formData.get("course"),phone:formData.get("phone")});
 if(!parsed.success)redirect(`/${locale}/auth/register?error=invalid`);
 const {email,password,...profile}=parsed.data;
 // Role is deliberately not accepted from form input. A database trigger assigns the default student role.
 const {error}=await supabase.auth.signUp({email,password,options:{data:profile}});
 if(error)redirect(`/${locale}/auth/register?error=registration`);
 redirect(`/${locale}/auth/login?checkEmail=1`);
}
export async function requestPasswordReset(formData:FormData){
 const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";
 const email=z.string().email().max(255).safeParse(formData.get("email"));
 if(!email.success)redirect(`/${locale}/auth/recover?error=invalid`);
 const supabase=await createSupabaseServerClient();
 if(!supabase)redirect(`/${locale}/auth/recover?error=not-configured`);
 const requestHeaders=await headers();
 const forwardedHost=requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
 const host=forwardedHost||requestHeaders.get("host");
 const forwardedProtocol=requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
 const protocol=forwardedProtocol||(host?.startsWith("localhost")?"http":"https");
 const requestOrigin=host?`${protocol}://${host}`:null;
 const configuredOrigin=process.env.NEXT_PUBLIC_SITE_URL;
 const parsedOrigin=configuredOrigin?z.string().url().safeParse(configuredOrigin):null;
 if(parsedOrigin&&!parsedOrigin.success)redirect(`/${locale}/auth/recover?error=not-configured`);
 const configuredHost=parsedOrigin?.success?new URL(parsedOrigin.data).hostname:null;
 if(parsedOrigin?.success&&!["http:","https:"].includes(new URL(parsedOrigin.data).protocol))redirect(`/${locale}/auth/recover?error=not-configured`);
 const requestHost=host?.split(":")[0].replace(/^\[|\]$/g,"");
 const origin=configuredOrigin&&!(configuredHost==="localhost"&&requestHost&&requestHost!=="localhost"&&requestHost!=="127.0.0.1")
  ?configuredOrigin
  :requestOrigin;
 if(!origin)redirect(`/${locale}/auth/recover?error=not-configured`);
 let redirectTo:URL;
 try{redirectTo=new URL(`/${locale}/auth/callback`,origin)}
 catch{redirect(`/${locale}/auth/recover?error=not-configured`)}
 redirectTo.searchParams.set("next",`/${locale}/auth/update-password`);
 const {error}=await supabase.auth.resetPasswordForEmail(email.data,{redirectTo:redirectTo.toString()});
 if(error)redirect(`/${locale}/auth/recover?error=request`);
 redirect(`/${locale}/auth/recover?sent=1`)
}
export async function updatePassword(formData:FormData){
 const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";
 const password=z.string().min(10).max(128).safeParse(formData.get("password"));
 if(!password.success)redirect(`/${locale}/auth/update-password?error=invalid`);
 const supabase=await createSupabaseServerClient();
 if(!supabase)redirect(`/${locale}/auth/update-password?error=not-configured`);
 const {data:{user},error:sessionError}=await supabase.auth.getUser();
 if(sessionError||!user)redirect(`/${locale}/auth/update-password?error=invalid-link`);
 const {error}=await supabase.auth.updateUser({password:password.data});
 if(error)redirect(`/${locale}/auth/update-password?error=failed`);
 await supabase.auth.signOut();
 redirect(`/${locale}/auth/login?passwordUpdated=1`)
}
export async function cancelBooking(formData:FormData){const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";const id=String(formData.get("bookingId")||"");if(formData.get("confirm")!=="yes"||!/^[0-9a-f-]{36}$/i.test(id))redirect(`/${locale}/account?error=invalid`);const supabase=await createSupabaseServerClient();if(!supabase)redirect(`/${locale}/account?error=setup`);const {data:{user}}=await supabase.auth.getUser();if(!user)redirect(`/${locale}/auth/login`);const {error}=await supabase.rpc("cancel_booking_request",{p_booking_id:id});if(error)redirect(`/${locale}/account?error=cancel`);redirect(`/${locale}/account?cancelled=1`)}
const profileSchema=z.object({fullName:z.string().trim().min(3).max(160),studentNumber:z.string().trim().min(2).max(60),university:z.string().trim().min(2).max(160),housingPreference:z.enum(["women","men","mixed"]),faculty:z.string().trim().min(2).max(160),course:z.coerce.number().int().min(1).max(12),phone:z.string().trim().min(7).max(24)});
export async function updateStudentProfile(formData:FormData){const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";if(!hasSupabaseConfig())redirect(`/${locale}/account?profileError=setup`);const supabase=await createSupabaseServerClient();if(!supabase)redirect(`/${locale}/account?profileError=setup`);const {data:{user}}=await supabase.auth.getUser();if(!user)redirect(`/${locale}/auth/login`);const parsed=profileSchema.safeParse({fullName:formData.get("fullName"),studentNumber:formData.get("studentNumber"),university:formData.get("university"),housingPreference:formData.get("housingPreference"),faculty:formData.get("faculty"),course:formData.get("course"),phone:formData.get("phone")});if(!parsed.success)redirect(`/${locale}/account?profileError=invalid`);const {fullName,studentNumber,housingPreference,university,faculty,course,phone}=parsed.data;const {error}=await supabase.from("profiles").update({full_name:fullName,student_number:studentNumber,university,housing_preference:housingPreference,faculty,course,phone,updated_at:new Date().toISOString()}).eq("id",user.id);if(error)redirect(`/${locale}/account?profileError=save`);redirect(`/${locale}/account?profileUpdated=1`)}
const reviewSchema=z.object({bookingId:z.string().uuid(),rating:z.coerce.number().int().min(1).max(5),cleanliness:z.coerce.number().int().min(1).max(5),conditions:z.coerce.number().int().min(1).max(5),facilities:z.coerce.number().int().min(1).max(5),text:z.string().trim().min(5).max(4000)});
export async function submitStudentReview(formData:FormData){const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";const parsed=reviewSchema.safeParse({bookingId:formData.get("bookingId"),rating:formData.get("rating"),cleanliness:formData.get("cleanliness"),conditions:formData.get("conditions"),facilities:formData.get("facilities"),text:formData.get("text")});if(!parsed.success)redirect(`/${locale}/account?reviewError=invalid`);const supabase=await createSupabaseServerClient();if(!supabase)redirect(`/${locale}/account?reviewError=setup`);const {data:{user}}=await supabase.auth.getUser();if(!user)redirect(`/${locale}/auth/login`);const {data:booking,error:bookingError}=await supabase.from("bookings").select("id,dormitory_id,status").eq("id",parsed.data.bookingId).eq("student_id",user.id).maybeSingle();if(bookingError||!booking||booking.status!=="checked_out")redirect(`/${locale}/account?reviewError=not-eligible`);const {error}=await supabase.from("reviews").insert({booking_id:booking.id,student_id:user.id,dormitory_id:booking.dormitory_id,rating:parsed.data.rating,cleanliness:parsed.data.cleanliness,conditions:parsed.data.conditions,facilities:parsed.data.facilities,text:parsed.data.text});if(error)redirect(`/${locale}/account?reviewError=${error.code==="23505"?"duplicate":"save"}`);redirect(`/${locale}/account?reviewSubmitted=1`)}
export async function signOut(formData:FormData){const locale=formData.get("locale")==="kk"?"kk":formData.get("locale")==="en"?"en":"ru";const supabase=await createSupabaseServerClient();await supabase?.auth.signOut();redirect(`/${locale}`)}
