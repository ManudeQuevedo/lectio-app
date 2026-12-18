import {cn} from "@/lib/utils";
export function Badge({className,...props}){return <span data-slot="badge" className={cn("inline-flex w-fit items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground",className)} {...props}/>}
