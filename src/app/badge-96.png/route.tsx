import { ImageResponse } from "next/og";

/**
 * Monochrome transparent 96×96 PNG badge for Android notifications.
 * Only a white crescent moon and padlock silhouette, with a transparent keyhole cutout and background.
 */
export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "96px",
        height: "96px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
      }}
    >
      <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
        <path
          d="M44 10C24.1 10 8 26.1 8 46C8 65.9 24.1 82 44 82C47.5 82 50.9 81.5 54 80.5V60C54 51.2 61.2 44 70 44C71.4 44 72.7 44.2 74 44.5C60.6 41.2 50.8 29.1 50.8 14.8C50.8 13.4 50.9 12.1 51.1 10.7C48.8 10.2 46.4 10 44 10Z"
          fill="#FFFFFF"
        />
        <path d="M62 56V49C62 44.6 65.6 41 70 41C74.4 41 78 44.6 78 49V56" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M58 55C54.7 55 52 57.7 52 61V80C52 83.3 54.7 86 58 86H82C85.3 86 88 83.3 88 80V61C88 57.7 85.3 55 82 55H58ZM70 65C67.2 65 65 67.2 65 70C65 72.1 66.3 73.8 68.1 74.6L67.2 79H72.8L71.9 74.6C73.7 73.8 75 72.1 75 70C75 67.2 72.8 65 70 65Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>,
    {
      width: 96,
      height: 96,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  );
}
