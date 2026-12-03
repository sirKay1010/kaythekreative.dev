import { ImageResponse } from "next/og";
import { kPath } from "@/components/hinge/kGeometry";

export const alt = "Kay the Engineer, Kay the kreative";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const d = kPath(600, 120, 330, 22, 43, 52);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
        <div
          style={{
            width: "50%",
            height: "100%",
            background: "#0b0d0f",
            backgroundImage:
              "linear-gradient(rgba(233,237,241,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(233,237,241,0.06) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            display: "flex",
            alignItems: "flex-end",
            padding: 56,
            color: "#6fd3ff",
            fontSize: 30,
            letterSpacing: 4,
          }}
        >
          KAY THE ENGINEER
        </div>
        <div
          style={{
            width: "50%",
            height: "100%",
            background: "radial-gradient(circle at 60% 40%, #9a4422 0%, #3a160c 55%, #170c08 100%)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
            padding: 56,
            color: "#f2b562",
            fontSize: 36,
            fontStyle: "italic",
          }}
        >
          Kay the kreative
        </div>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d={d} fill="#f3ede4" />
        </svg>
      </div>
    ),
    size,
  );
}
