import { OperationsWorkspace } from "@/components/admin/operations-workspace";
export default async function Page({searchParams}:{searchParams:Promise<{project?:string}>}){const {project}=await searchParams;return <OperationsWorkspace view="crm" initialProject={project||''}/>;}
