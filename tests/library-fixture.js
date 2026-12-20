import {seed} from "../lib/reading.js";

/** Test-only library. Production accounts start empty. */
export function sampleLibrary(){
 return {
  ...seed(),
  books:[
   {id:"atomic",title:"Atomic Habits",author:"James Clear",year:2018,pages:320,cover:"https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",category:"Desarrollo personal",status:"reading",page:0,rating:0},
   {id:"discipline",title:"Discipline Is Destiny",author:"Ryan Holiday",year:2022,pages:352,cover:"https://covers.openlibrary.org/b/isbn/9780593191699-L.jpg",category:"Desarrollo personal",status:"want",page:0,rating:0}
  ]
 };
}
