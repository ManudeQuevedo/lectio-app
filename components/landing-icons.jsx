"use client";
// Melior's own editorial icon set for the public page: a fine ink line, one soft wash
// and one warm point. Every line has pathLength=1 so it can be drawn on arrival.
const Line=props=><path className="mi-line" pathLength="1" {...props}/>;
function Icon({name,children}){
 return <svg className={"melior-icon mi-"+name} width="56" height="56" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}
/* A path that rises, breaks off and picks up again. */
export const PickUpIcon=()=><Icon name="pickup">
 <circle className="mi-wash" cx="28" cy="20" r="15"/>
 <Line d="M6 38c5-1 8-5 10-10s4-9 8-9"/>
 <Line d="M29 25c3 2 6 1 8-3l5-11"/>
 <Line d="M35.5 12.5 42 11l1.5 6.5"/>
 <circle className="mi-point" cx="26.5" cy="22" r="2.4"/>
</Icon>;
/* A week of days, one left open. */
export const OpenDayIcon=()=><Icon name="openday">
 <circle className="mi-wash" cx="24" cy="26" r="16"/>
 <Line d="M9 13.5h30a3 3 0 0 1 3 3V37a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V16.5a3 3 0 0 1 3-3Z"/>
 <Line d="M6 21.5h36M15 8v9M33 8v9"/>
 <Line d="m12 30 2.5 2.5L19 28"/>
 <Line d="m29 30 2.5 2.5L36 28"/>
 <circle className="mi-point" cx="24" cy="30.5" r="2.4"/>
</Icon>;
/* An open notebook with a ribbon. */
export const NotebookIcon=()=><Icon name="notebook">
 <circle className="mi-wash" cx="24" cy="24" r="17"/>
 <Line d="M24 13c-4-3.5-10-4-18-2.5v26c8-1.500 14-1 18 2.5 4-3.500 10-4 18-2.5v-26C34 9 28 9.500 24 13Z"/>
 <Line d="M24 13v26"/>
 <Line d="M11 18c3-.4 6-.2 8 .6M11 24c3-.4 6-.2 8 .6M11 30c2-.3 3.500-.1 5 .4"/>
 <path className="mi-ribbon" d="M31 10v15l3-2.800 3 2.8V9.600c-2-.2-4 0-6 .4Z"/>
</Icon>;
/* A circle that comes back to close: nothing already done is erased. */
export const ReturnIcon=()=><Icon name="return">
 <circle className="mi-wash" cx="24" cy="24" r="17"/>
 <g className="mi-turn"><Line d="M39 24a15 15 0 1 1-5-11.2"/><Line d="M34.5 6.500v7h-7"/></g>
 <Line d="M24 31c-4-2.800-7-5.200-7-8.400a3.600 3.600 0 0 1 7-1.300 3.600 3.600 0 0 1 7 1.3c0 3.2-3 5.600-7 8.400Z"/>
</Icon>;
/* Three stones, balanced. Never a fourth. */
export const ThreeIcon=()=><Icon name="three">
 <circle className="mi-wash" cx="24" cy="27" r="16"/>
 <Line d="M9 36c0-3.500 6.500-5 15-5s15 1.500 15 5-6.500 5-15 5-15-1.500-15-5Z"/>
 <g className="mi-stone-2"><Line d="M13 26c0-3 5-4.500 11-4.500s11 1.500 11 4.500-5 4.500-11 4.500S13 29 13 26Z"/></g>
 <g className="mi-stone-3"><Line d="M17.500 16.500c0-2.500 3-4 6.500-4s6.500 1.500 6.500 4-3 4-6.500 4-6.500-1.500-6.500-4Z"/><circle className="mi-point" cx="24" cy="8" r="2.4"/></g>
</Icon>;
export const LockIcon=()=><Icon name="lock">
 <circle className="mi-wash" cx="24" cy="28" r="16"/>
 <g className="mi-shackle"><Line d="M16 22v-6a8 8 0 0 1 16 0v6"/></g>
 <Line d="M12 22h24a2 2 0 0 1 2 2v14a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V24a2 2 0 0 1 2-2Z"/>
 <circle className="mi-point" cx="24" cy="30" r="2.6"/>
 <Line d="M24 32.500V36"/>
</Icon>;
export const VaultIcon=()=><Icon name="vault">
 <circle className="mi-wash" cx="24" cy="23" r="17"/>
 <Line d="M9 7h30a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z"/>
 <Line d="M12 39v3M36 39v3M11.500 16v5M11.500 27v5"/>
 <g className="mi-dial"><Line d="M34 23a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"/><Line d="M26 15v4M26 27v4M18 23h4M30 23h4"/></g>
 <circle className="mi-point" cx="26" cy="23" r="2.2"/>
</Icon>;
export const KeyIcon=()=><Icon name="key">
 <circle className="mi-wash" cx="17" cy="24" r="14"/>
 <g className="mi-key"><Line d="M25 24a9.500 9.500 0 1 1-19 0 9.500 9.500 0 0 1 19 0Z"/><Line d="M25 24h18M37 24v7M43 24v5"/><circle className="mi-point" cx="13" cy="24" r="2.6"/></g>
</Icon>;
export const ShieldIcon=()=><Icon name="shield">
 <circle className="mi-wash" cx="24" cy="23" r="16"/>
 <Line d="M24 5c5 4 10 5.500 15 6v12c0 9.500-6 16-15 20-9-4-15-10.500-15-20V11c5-.5 10-2 15-6Z"/>
 <Line d="m17 24 5 5 9.500-10.500"/>
</Icon>;
