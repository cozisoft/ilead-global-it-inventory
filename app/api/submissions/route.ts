import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { COUNTRIES, isDepartment, normalizeDepartment } from '@/lib/lists';
import { clientIp, turnstileHttpStatus, turnstileMessage, verifyTurnstile } from '@/lib/turnstile';
const schema=z.object({department:z.string().refine(isDepartment).transform(normalizeDepartment),countryOffice:z.enum(COUNTRIES),respondentName:z.string().trim().min(2).max(120),position:z.string().trim().min(2).max(120),completedAt:z.string().min(8),tools:z.array(z.array(z.string().max(1000))).min(1).max(60),token:z.string().optional()});
export async function POST(req:Request){
 try { const parsed=schema.safeParse(await req.json()); if(!parsed.success){
   if(parsed.error.issues.some(i=>i.path[0]==='department'||i.path[0]==='countryOffice')) return NextResponse.json({error:'Département ou pays non reconnu. Recommencez l’identification depuis la page de connexion.'},{status:400});
   return NextResponse.json({error:'Vérifiez les champs obligatoires et les 60 lignes maximum.'},{status:400});
 }
 const {token,...data}=parsed.data; const captcha=await verifyTurnstile(token,clientIp(req)); if(!captcha.ok) return NextResponse.json({error:turnstileMessage(captcha),code:captcha.status,codes:captcha.codes},{status:turnstileHttpStatus(captcha)});
 const tools=data.tools.filter(row=>row.some(v=>v.trim()!=='')); if(!tools.length || tools.some(row=>!row[0]?.trim())) return NextResponse.json({error:'Chaque ligne utilisée doit contenir le nom de l’outil.'},{status:400});
 const item=await prisma.inventorySubmission.create({data:{...data,completedAt:new Date(data.completedAt),tools}});
 return NextResponse.json({id:item.id,message:'Inventaire enregistré.'},{status:201});
 } catch(e){ console.error(e); return NextResponse.json({error:'Erreur serveur. Vérifiez la configuration de la base de données.'},{status:500}); }
}
