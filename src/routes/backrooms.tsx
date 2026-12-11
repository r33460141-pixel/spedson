import { createFileRoute } from "@tanstack/react-router";
import { BackroomsGame } from "@/backrooms/Game";

export const Route = createFileRoute("/backrooms")({
  ssr:false,
  head:()=>({meta:[
    {title:"Speedrun · The Backrooms"},
    {name:"description",content:"Survive the Backrooms hunt, find the keys and ladder rungs, and escape through the vent."},
    {property:"og:title",content:"Speedrun · The Backrooms"},
    {property:"og:description",content:"Find the keys, repair the ladder, and reach the vent to finish your Backrooms escape."},
    {property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"},
  ]}),
  component:BackroomsGame,
});