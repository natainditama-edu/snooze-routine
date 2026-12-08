import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "512px",
        height: "512px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
      }}
    >
      <svg width="512" height="512" viewBox="0 0 512 512" fill="none">
        <rect width="512" height="512" rx="112" fill="#101014" />
        <rect x="24" y="24" width="464" height="464" rx="92" stroke="#2C2C3A" strokeWidth="10" />
        <path
          d="M252 112C190.1 112 140 162.1 140 224C140 285.9 190.1 336 252 336C280 336 305.6 325.6 325.3 308.5C280.5 306.9 244.5 270.1 244.5 224.8C244.5 181.6 277.3 146.1 319.5 141.6C300.3 123.2 277.3 112 252 112Z"
          fill="#5E6AD2"
        />
        <rect x="276" y="282" width="116" height="100" rx="22" fill="#1F1F2E" stroke="#6E79D6" strokeWidth="12" />
        <path d="M304 282V258C304 241.4 317.4 228 334 228C350.6 228 364 241.4 364 258V282" stroke="#6E79D6" strokeWidth="12" strokeLinecap="round" />
        <circle cx="334" cy="332" r="12" fill="#3DD68C" />
      </svg>
    </div>,
    {
      width: 512,
      height: 512,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  );
}
