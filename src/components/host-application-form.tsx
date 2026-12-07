"use client";
import { useRef, useState, type FormEvent } from "react";
import { submitHostApplication } from "@/app/actions-host";
import type {Locale} from "@/lib/i18n";
import { amenityOptions } from "@/lib/amenities";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

export function HostApplicationForm({locale}:{locale:Locale}){
  const [uploading,setUploading]=useState(false);
  const [uploadError,setUploadError]=useState("");
  const uploadReady=useRef(false);
  const labels={ru:{name:"Название общежития",city:"Город",address:"Адрес",university:"Ближайший университет",gender:"Тип размещения",women:"Женское",men:"Мужское",mixed:"Смешанное",distance:"Расстояние до университета, км",price:"Цена за семестр, ₸",start:"Начало семестра",end:"Окончание семестра",amenities:"Удобства",rules:"Правила проживания",description:"Описание и условия (от 30 символов)",phone:"Контактный телефон",photos:"Фотографии (до 8 файлов, JPG/PNG/WebP до 25 МБ каждый)",submit:"Отправить на проверку",uploading:"Загружаем фотографии…",uploadError:"Не удалось загрузить фотографии. Проверьте формат, размер и подключение."},kk:{name:"Жатақхана атауы",city:"Қала",address:"Мекенжай",university:"Жақын университет",gender:"Орналасу түрі",women:"Әйелдерге",men:"Ерлерге",mixed:"Аралас",distance:"Университетке дейінгі қашықтық, км",price:"Семестр бағасы, ₸",start:"Семестрдің басталуы",end:"Семестрдің аяқталуы",amenities:"Қолайлылықтар",rules:"Тұру ережелері",description:"Сипаттама және шарттар (кемі 30 таңба)",phone:"Байланыс телефоны",photos:"Фотосуреттер (8 файлға дейін, әрқайсысы 25 МБ дейін)",submit:"Тексеруге жіберу",uploading:"Фотосуреттер жүктелуде…",uploadError:"Фотосуреттер жүктелмеді. Пішімін, өлшемін және желіні тексеріңіз."},en:{name:"Dorm name",city:"City",address:"Address",university:"Nearest university",gender:"Housing type",women:"Women only",men:"Men only",mixed:"Mixed",distance:"Distance to university, km",price:"Price per semester, KZT",start:"Semester start date",end:"Semester end date",amenities:"Amenities",rules:"House rules",description:"Description and terms (at least 30 characters)",phone:"Contact phone",photos:"Photos (up to 8 files, each up to 25 MB)",submit:"Submit for review",uploading:"Uploading photos…",uploadError:"Photo upload failed. Check file type, size and connection."}}[locale];
  async function handleSubmit(event:FormEvent<HTMLFormElement>){
    if(uploadReady.current){uploadReady.current=false;return;}
    const form=event.currentTarget;
    const input=form.elements.namedItem("photos") as HTMLInputElement;
    const files=Array.from(input.files||[]);
    if(!files.length)return;
    event.preventDefault();
    setUploadError("");
    if(files.length>8||files.some(file=>file.size>25*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))){setUploadError(labels.uploadError);return;}
    const supabase=getSupabaseBrowserClient();
    if(!supabase){setUploadError(labels.uploadError);return;}
    setUploading(true);
    const uploaded:string[]=[];
    try{
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError||!user)throw new Error("authentication required");
      for(const file of files){
        const path=`${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
        const {error}=await supabase.storage.from("dorm-photos").upload(path,file,{contentType:file.type,upsert:false});
        if(error)throw error;
        uploaded.push(path);
      }
      for(const path of uploaded){const hidden=document.createElement("input");hidden.type="hidden";hidden.name="photoPaths";hidden.value=path;form.appendChild(hidden);}
      input.removeAttribute("name");
      uploadReady.current=true;
      setUploading(false);
      form.requestSubmit();
    }catch{
      if(uploaded.length)await supabase.storage.from("dorm-photos").remove(uploaded);
      setUploadError(labels.uploadError);
      setUploading(false);
    }
  }
  return <form action={submitHostApplication} onSubmit={handleSubmit}><input type="hidden" name="locale" value={locale}/><div className="form-field"><label>{labels.name}</label><input name="name" required minLength={3}/></div><div className="form-field"><label>{labels.city}</label><input name="city" required/></div><div className="form-field"><label>{labels.address}</label><input name="address" required/></div><div className="form-field"><label>{labels.university}</label><input name="universityName" required/></div><div className="form-field"><label>{labels.gender}</label><select name="gender"><option value="women">{labels.women}</option><option value="men">{labels.men}</option><option value="mixed">{labels.mixed}</option></select></div><div className="form-field"><label>{labels.distance}</label><input type="number" min="0" max="100" step="0.1" name="distanceKm" required/></div><div className="form-field"><label>{labels.price}</label><input type="number" min="1" name="semesterPrice" required/></div><div className="form-field"><label>{labels.start}</label><input type="date" name="semesterStart" required/></div><div className="form-field"><label>{labels.end}</label><input type="date" name="semesterEnd" required/></div><div className="form-field"><label>{labels.amenities}</label><div className="amenity-options">{amenityOptions.map(item=><label className="amenity-option" key={item}><input type="checkbox" name="amenities" value={item}/><span>{item}</span></label>)}</div></div><div className="form-field"><label>{labels.rules}</label><textarea name="rules" required minLength={10} rows={3} style={{width:"100%",padding:12,borderRadius:9,border:"1px solid var(--line)",background:"var(--bg)",color:"var(--ink)"}}/></div><div className="form-field"><label>{labels.description}</label><textarea name="description" required minLength={30} rows={4} style={{width:"100%",padding:12,borderRadius:9,border:"1px solid var(--line)",background:"var(--bg)",color:"var(--ink)"}}/></div><div className="form-field"><label>{labels.photos}</label><input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple/></div><div className="form-field"><label>{labels.phone}</label><input type="tel" name="contactPhone" required/></div>{uploadError&&<p className="disclaimer" role="alert">{uploadError}</p>}<button className="primary-button" type="submit" disabled={uploading}>{uploading?labels.uploading:labels.submit}</button></form>;
}
