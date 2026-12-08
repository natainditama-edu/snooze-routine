import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#101014",
      }}
    >
      <svg width="180" height="180" viewBox="0 0 192 192" fill="none">
        <rect width="192" height="192" rx="42" fill="#101014" />
        <rect x="8" y="8" width="176" height="176" rx="36" stroke="#2C2C3A" strokeWidth="4" />
        <path
          d="M96 42C72.8 42 54 60.8 54 84C54 107.2 72.8 126 96 126C106.5 126 116.1 122.1 123.5 115.7C106.7 115.1 93.2 101.3 93.2 84.3C93.2 68.1 105.5 54.8 121.3 53.1C114.1 46.2 105.5 42 96 42Z"
          fill="#5E6AD2"
        />
        <rect x="104" y="106" width="44" height="38" rx="9" fill="#1F1F2E" stroke="#6E79D6" strokeWidth="5" />
        <path d="M114 106V97C114 90.4 119.4 85 126 85C132.6 85 138 90.4 138 97V106" stroke="#6E79D6" strokeWidth="5" strokeLinecap="round" />
        <circle cx="126" cy="125" r="4.5" fill="#3DD68C" />
      </svg>
    </div>,
    {
      ...size,
    },
  );
}
