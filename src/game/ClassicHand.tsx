import { useId } from "react";
import { hud } from "./input";
import { useGame } from "./store";

// Separate pixel artwork for the held view only; world and hotbar textures stay untouched.
const EYE_PIXELS = [
  "......0000......", "....00111100....", "...0122222110...", "..012233332210..",
  ".01223444332210.", ".12334455443321.", "0123445665443210", "0134456666544310",
  "0134456666544310", "0123445665443210", ".12334455443321.", ".01223344332210.",
  "..012233332210..", "...0122222110...", "....00111100....", "......0000......",
];
function PixelPattern({ id, skin = false }: { id: string; skin?: boolean }) {
  return <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform={skin ? "scale(4)" : "scale(3)"}>
    <rect width="16" height="16" className={skin ? "classic-skin-base" : "classic-held-stone-base"} />
    {Array.from({ length: skin ? 12 : 52 }, (_, i) => {
      const x = (i * 7 + Math.floor(i / 4) * 3) % 16;
      const y = (i * 11 + Math.floor(i / 3)) % 16;
      return <rect key={i} x={x} y={y} width={skin ? 2 : 1 + i % 3} height={skin ? 3 : 1 + i % 2}
        className={skin ? `classic-skin-tone-${i % 3}` : `classic-held-stone-tone-${i % 4}`} />;
    })}
  </pattern>;
}
export function ClassicHand() {
  const selected = useGame(s => s.selected), blocks = useGame(s => s.blocks), eyes = useGame(s => s.eyes);
  const id = useId().replace(/:/g, "");
  const skin = `${id}-skin`, stone = `${id}-stone`;
  const held = selected === 0 && blocks > 0 ? "stone" : selected === 1 && eyes > 0 ? "eye" : "empty";
  return <div className="classic-hand" data-classic-hand={held} aria-hidden ref={el => { hud.hand = el; }}>
    <svg viewBox="0 0 360 270" className="block h-full w-full" shapeRendering="crispEdges">
      <defs><PixelPattern id={skin} skin /><PixelPattern id={stone} /></defs>
      <g transform={held === "empty" ? "translate(-45 -65) scale(1.35)" : "translate(36 65)"}>
        <path d="M121 105 L152 85 L190 111 L222 270 L132 270 Z" className="classic-skin-base" />
        <path d="M121 105 L152 85 L158 105 L141 121 L151 270 L132 270 Z" className="classic-skin-shadow" />
        <path d="M141 121 L158 105 L190 111 L222 270 L151 270 Z" fill={`url(#${skin})`} />
        <path d="M152 85 L190 111 L158 105 Z" className="classic-skin-highlight" />
      </g>
      {held === "stone" && <g data-held-stone transform="translate(143 75)">
        <path d="M0 20 L68 0 L190 27 L122 53 Z" className="classic-held-stone-base" />
        <svg x="0" y="0" width="190" height="53" viewBox="0 0 190 53">
          <defs><clipPath id={`${id}-top`}><path d="M0 20 L68 0 L190 27 L122 53 Z" /></clipPath></defs>
          <g clipPath={`url(#${id}-top)`}><path d="M0 0 H190 V53 H0 Z" fill={`url(#${stone})`} /></g>
        </svg>
        <path d="M0 20 L122 53 L139 175 L15 139 Z" fill={`url(#${stone})`} />
        <path d="M122 53 L190 27 L209 139 L139 175 Z" fill={`url(#${stone})`} />
        <path d="M0 20 L122 53 L139 175 L15 139 Z" className="classic-held-stone-front-shade" />
        <path d="M122 53 L190 27 L209 139 L139 175 Z" className="classic-held-stone-side-shade" />
      </g>}
      {held === "eye" && <g data-held-eye transform="translate(166 96) rotate(-25) scale(11)">
        {EYE_PIXELS.flatMap((row, y) => [...row].flatMap((pixel, x) => pixel === "." ? [] : [
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={`classic-held-eye-${pixel}`} />,
        ]))}
      </g>}
    </svg>
  </div>;
}