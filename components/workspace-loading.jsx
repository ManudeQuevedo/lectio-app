"use client";
export default function WorkspaceLoading({children,error=false}){return <main className="workspace-loading" aria-busy={!error}><div className="flex flex-col items-center gap-4 text-center">{!error&&<span className="workspace-spinner" aria-hidden="true"/>}{children}</div></main>}
