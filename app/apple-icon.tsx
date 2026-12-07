import { ImageResponse } from "next/og";

// Home-screen icon for phones: the Project Orion logo on a dark tile (iOS needs an opaque PNG).
// Edge runtime: the Node build of the image generator cannot load its font on Windows.
export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const logo = await fetch(new URL("../public/whitelogo.png", import.meta.url)).then((r) => r.arrayBuffer());
  let bin = "";
  for (const b of new Uint8Array(logo)) bin += String.fromCharCode(b);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#141b41,#2b1b4a)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${btoa(bin)}`} width={132} height={130} alt="" />
      </div>
    ),
    size
  );
}
