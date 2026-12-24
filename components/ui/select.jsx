"use client";
import {Children,useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {Check,ChevronDown} from "@/components/icons";
import {cn} from "@/lib/utils";

// Brand dropdown (ARIA select-only combobox). The real <select> stays underneath, so forms,
// defaultValue, required and onChange keep working, and it is the fallback without popover support.
export function Select({className,children,disabled,"aria-label":ariaLabel,...props}){
  const select=useRef(null),button=useRef(null),list=useRef(null),typed=useRef({text:"",at:0});
  const [custom,setCustom]=useState(false),[open,setOpen]=useState(false),[active,setActive]=useState(0),[shown,setShown]=useState(""),[name,setName]=useState(ariaLabel),[invalid,setInvalid]=useState(false);
  const id=useId(),options=()=>Array.from(select.current.options);
  useEffect(()=>setCustom(typeof HTMLElement.prototype.showPopover==="function"),[]);
  // Read what the select holds after every render: it covers controlled, default and translated values.
  useLayoutEffect(()=>{
    const text=select.current.selectedOptions[0]?.textContent||"";if(text!==shown)setShown(text);
    // Inside a wrapping <label>, everything that is not the control is its name.
    const root=button.current?.parentElement,field=root?.closest("label");
    const label=ariaLabel||(field?Array.from(field.childNodes).filter(n=>!n.contains(root)).map(n=>n.textContent).join(" ").trim():"")||undefined;if(label!==name)setName(label);
  });
  function place(){
    const box=button.current.getBoundingClientRect(),el=list.current,below=window.innerHeight-box.bottom-12,above=box.top-12,up=below<220&&above>below;
    const width=Math.min(Math.max(box.width,200),window.innerWidth-16);
    Object.assign(el.style,{width:width+"px",left:Math.max(8,Math.min(box.left,window.innerWidth-width-8))+"px",maxHeight:Math.min(320,up?above:below)+"px",top:up?"auto":box.bottom+6+"px",bottom:up?window.innerHeight-box.top+6+"px":"auto"});
  }
  useLayoutEffect(()=>{
    if(!open)return;
    list.current.showPopover();place();
    const outside=e=>{if(!list.current?.contains(e.target)&&!button.current?.contains(e.target))setOpen(false)};
    const moved=e=>{if(!list.current?.contains(e.target))setOpen(false)};
    document.addEventListener("pointerdown",outside,true);window.addEventListener("scroll",moved,true);window.addEventListener("resize",moved);
    return()=>{document.removeEventListener("pointerdown",outside,true);window.removeEventListener("scroll",moved,true);window.removeEventListener("resize",moved)};
  },[open]);
  useEffect(()=>{if(open)list.current?.children[active]?.scrollIntoView({block:"nearest"})},[open,active]);
  // A disabled empty option is only the prompt shown before choosing; it is not a row in the list.
  const prompt=o=>o.disabled&&!o.value;
  function show(){const all=options(),at=select.current.selectedIndex;setActive(at>=0&&!all[at].disabled?at:Math.max(0,all.findIndex(o=>!o.disabled)));setOpen(true)}
  function pick(index){
    const option=options()[index];if(!option||option.disabled)return;
    setOpen(false);setInvalid(false);button.current.focus({preventScroll:true});
    if(option.value===select.current.value)return;
    select.current.value=option.value;select.current.dispatchEvent(new Event("change",{bubbles:true}));setShown(option.textContent);
  }
  function move(from,step){const all=options();for(let i=from+step;i>=0&&i<all.length;i+=step)if(!all[i].disabled)return setActive(i)}
  function keys(e){
    if(!open){if(["ArrowDown","ArrowUp","Enter"," "].includes(e.key)){e.preventDefault();show()}return}
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setOpen(false)}
    else if(e.key==="Tab")setOpen(false);
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(active)}
    else if(e.key==="ArrowDown"){e.preventDefault();move(active,1)}
    else if(e.key==="ArrowUp"){e.preventDefault();move(active,-1)}
    else if(e.key==="Home"){e.preventDefault();move(-1,1)}
    else if(e.key==="End"){e.preventDefault();move(options().length,-1)}
    else if(e.key.length===1){
      const now=Date.now(),text=(now-typed.current.at<600?typed.current.text:"")+e.key.toLowerCase();typed.current={text,at:now};
      const found=options().findIndex(o=>!o.disabled&&o.textContent.toLowerCase().startsWith(text));if(found>=0)setActive(found);
    }
  }
  return <span className={cn("lectio-select",className)} data-custom={custom||undefined}>
    {custom&&<button ref={button} type="button" role="combobox" className="lectio-control lectio-select-trigger" aria-label={name} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} aria-activedescendant={open?id+"-"+active:undefined} aria-invalid={invalid||undefined} disabled={disabled} onClick={()=>open?setOpen(false):show()} onKeyDown={keys}><span>{shown}</span></button>}
    <select data-slot="select" ref={select} className="lectio-control" {...props} disabled={disabled} aria-label={ariaLabel} aria-hidden={custom||undefined} tabIndex={custom?-1:undefined} onInvalid={e=>{if(custom){e.preventDefault();setInvalid(true);button.current.focus()}}}>{children}</select>
    <ChevronDown aria-hidden="true" size={18} className="lectio-select-icon"/>
    {open&&<span ref={list} id={id} popover="manual" role="listbox" aria-label={name} className="lectio-listbox">{options().map((o,i)=><span key={o.value+i} id={id+"-"+i} role="option" hidden={prompt(o)} aria-selected={o.selected} aria-disabled={o.disabled||undefined} data-active={i===active||undefined} onPointerMove={()=>!o.disabled&&setActive(i)} onClick={e=>{e.preventDefault();pick(i)}}><span>{o.textContent}</span>{o.selected&&<Check aria-hidden="true" size={16}/>}</span>)}</span>}
  </span>;
}
