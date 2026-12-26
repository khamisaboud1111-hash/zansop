import { cn } from '@/utils'
export function ChatAvatar({name,image,className}:{name:string;image?:string|null;className?:string}){
  const initial=name.trim().charAt(0).toLocaleUpperCase()||'?'
  return <div aria-hidden="true" className={cn('relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-teal-100 font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-200',className)}>
    {initial}
    {/* Only render first-party user-provided avatars already supported by the platform. */}
    {image && <img src={image} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display='none'}}/>}
  </div>
}
