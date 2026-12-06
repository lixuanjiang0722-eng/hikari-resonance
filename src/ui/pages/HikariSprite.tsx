import { useEffect, useRef, useState } from "react";
import "./HikariSprite.css";

export type Facing = "up" | "left" | "down" | "right";

export function HikariSprite({ facing, x, y }: { facing: Facing; x: number; y: number }) {
  const spot = `${x},${y}`;
  const previous = useRef(spot);
  const [walking, setWalking] = useState(false);

  useEffect(() => {
    if (previous.current === spot) return;
    previous.current = spot;
    setWalking(true);
    const stopWalking = window.setTimeout(() => setWalking(false), 180);
    return () => window.clearTimeout(stopWalking);
  }, [spot]);

  return <span aria-hidden="true"
    className={`hikari-sprite hikari-sprite--${facing}${walking ? " hikari-sprite--walking" : ""}`} />;
}
