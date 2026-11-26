import Link from "next/link";

export default function NotFound() {
  return (
    <div className="absolute inset-0 grid place-items-center px-6 text-center">
      <div className="pointer-events-auto">
        <p className="hud-text text-ice">SIGNAL LOST // 404</p>
        <h1 className="mt-3 font-extralight tracking-[0.12em] text-4xl text-[#e4eeff]">UNCHARTED SPACE</h1>
        <p className="mt-3 text-[#c3cee0]">Nothing orbits at these coordinates.</p>
        <Link href="/" className="focus-ring hud-text mt-6 inline-block text-hud hover:text-white">
          ← RETURN TO UNIVERSE
        </Link>
      </div>
    </div>
  );
}
