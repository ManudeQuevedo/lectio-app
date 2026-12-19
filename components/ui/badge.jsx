import {cn} from "@/lib/utils";
export function Badge({className,...props}){return <span data-slot="badge" className={cn("inline-flex w-fit items-center rounded-[2px] border border-border/80 bg-secondary/50 px-2 py-0.5 text-[11px] font-medium tracking-[0.04em] text-secondary-foreground",className)} {...props}/>}
