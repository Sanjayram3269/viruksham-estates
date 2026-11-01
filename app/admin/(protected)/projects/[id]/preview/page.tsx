import { createClient } from '@/lib/supabase/server';
import { getAdminUser } from '@/lib/auth/admin';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ProjectMedia } from '@/components/projects/project-media';
export default async function Preview({params}:{params:Promise<{id:string}>}){
 const admin=await getAdminUser();if(!admin.isAdmin)notFound();const {id}=await params;const db=await createClient();
 const {data}=await db.from('projects').select('*').eq('id',id).single();if(!data)notFound();
 return <article className="mx-auto max-w-4xl space-y-6"><p role="status" className="border bg-amber-50 p-4">Private preview · {data.is_published?'Published':'Draft'} · No customer enquiry will be submitted from this preview.</p><Link className="underline" href={`/admin/projects/${id}/edit`}>Return to editor</Link><h1 className="display-serif text-5xl">{data.title}</h1><p>{data.location} · {data.category} · {data.status}</p><ProjectMedia label={`${data.title} · illustrative media slot`} className="aspect-video"/><p className="whitespace-pre-wrap">{data.description}</p><p>{data.overview}</p><ul>{(data.highlights||[]).map((value:string)=><li key={value}>{value}</li>)}</ul><p>{data.pricing||'Pricing on request'} · {data.availability||'Contact team for availability'}</p></article>;
}
