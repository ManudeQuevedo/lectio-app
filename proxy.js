import {NextResponse} from "next/server";
export function proxy(request){
 const lang=request.nextUrl.pathname.split("/")[1];
 const headers=new Headers(request.headers);
 headers.set("x-melior-public-locale",lang==="es"?"es":"en");
 return NextResponse.next({request:{headers}});
}
export const config={matcher:["/en/:path*","/es/:path*"]};
