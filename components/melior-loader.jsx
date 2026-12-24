// Melior's loader: a sunrise breathing over still water. The rays light one by one in the first second, like recharging.
const RAYS=["M11.700 32.300 7.800 30","M20.300 23.700 18 19.800","M32 20.500V16","M43.700 23.700 46 19.800","M52.300 32.300 56.200 30"];
export default function MeliorLoader({size=72,className=""}){
 return <svg className={("melior-loader "+className).trim()} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
  <path className="ml-halo" d="M11 44a21 21 0 0 1 42 0Z" fill="currentColor" stroke="none"/>
  <path className="ml-sun" d="M20 44a12 12 0 0 1 24 0Z" stroke="none"/>
  {RAYS.map((d,i)=><path key={d} className="ml-ray" d={d} style={{"--ray":i}}/>)}
  <path d="M8 44h48"/>
  <path className="ml-water" d="M18 50.500h28"/>
  <path className="ml-water ml-water-2" d="M25 56.500h14"/>
 </svg>;
}
