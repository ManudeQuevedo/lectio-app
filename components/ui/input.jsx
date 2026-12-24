import {CalendarDays,ChevronDown,Clock} from "@/components/icons";
import {cn} from "@/lib/utils";

export function Input({className,type="text",...props}){
  if(type==="checkbox"||type==="radio")return <input {...props} type={type} data-slot={type} className={cn(type==="checkbox"?"lectio-checkbox":"lectio-radio",className)}/>;
  const temporal=type==="date"||type==="time";
  const Icon=type==="date"?CalendarDays:Clock;
  const input=<input type={type} data-slot="input" className={cn("lectio-control",!temporal&&className)} {...props}/>;
  if(!temporal)return input;
  return <span className={cn("lectio-picker",className)}>{input}<Icon aria-hidden="true" className="lectio-picker-icon" size={18}/></span>;
}
export function Textarea({className,...props}){
  return <textarea data-slot="textarea" className={cn("lectio-control lectio-textarea",className)} {...props}/>;
}
export function Select({className,children,...props}){
  return <span className={cn("lectio-select",className)}><select data-slot="select" className="lectio-control" {...props}>{children}</select><ChevronDown aria-hidden="true" size={18} className="lectio-select-icon"/></span>;
}
export function Checkbox({className,...props}){
  return <Input {...props} type="checkbox" className={className}/>;
}
