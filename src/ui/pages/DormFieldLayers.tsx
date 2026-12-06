import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { DormScene } from "../../data/dormMaps";
import { HikariSprite, type Facing } from "./HikariSprite";
import { dormTilePixels, paintDormArt, paintDormTerrain, type DormArt } from "./dormFieldArt";
import "./DormFieldLayers.css";

type Point = { x: number; y: number };
type Footprint = Point & { width: number; height: number };
type DormProp = DormScene["props"][number];
type Sprite =
  | { kind: "prop"; prop: DormProp; sortY: number }
  | { kind: "hikari" | "kanna"; point: Point; sortY: number };

function fieldPoint(rows: string[], glyph: string): Point | undefined {
  for (const [y, row] of rows.entries()) {
    const x = row.indexOf(glyph);
    if (x >= 0) return { x, y };
  }
  return undefined;
}

function position({ x, y, width, height }: Footprint, columns: number, rows: number): CSSProperties {
  return {
    left: `${100 * x / columns}%`,
    top: `${100 * y / rows}%`,
    width: `${100 * width / columns}%`,
    height: `${100 * height / rows}%`,
  };
}

function DormArtCanvas({ art, width, height }: { art: DormArt; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pixelWidth = Math.round(width * dormTilePixels);
  const pixelHeight = Math.round(height * dormTilePixels);

  useLayoutEffect(() => {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    const context = ref.current?.getContext("2d");
    if (context) {
      context.clearRect(0, 0, pixelWidth, pixelHeight);
      paintDormArt(context, art, pixelWidth, pixelHeight);
    }
  }, [art, pixelWidth, pixelHeight]);

  return <canvas ref={ref} className="dorm-field__pixels" width={pixelWidth} height={pixelHeight} />;
}

export function DormFieldLayers({ scene, player, facing, showKanna, highlighted }: {
  scene: DormScene;
  player: Point;
  facing: Facing;
  showKanna: boolean;
  highlighted?: Point;
}) {
  const terrain = useRef<HTMLCanvasElement>(null);
  const rows = scene.rows.length;
  const columns = scene.rows[0].length;
  const kanna = showKanna ? fieldPoint(scene.rows, "K") : undefined;
  const sprites: Sprite[] = scene.props.filter(prop => prop.layer === "furniture")
    .map(prop => ({ kind: "prop", prop, sortY: prop.sortY }));
  sprites.push({ kind: "hikari", point: player, sortY: player.y + 1 });
  if (kanna) sprites.push({ kind: "kanna", point: kanna, sortY: kanna.y + 1 });
  sprites.sort((a, b) => a.sortY - b.sortY);

  useLayoutEffect(() => {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    const context = terrain.current?.getContext("2d");
    if (context) paintDormTerrain(context, scene);
  }, [scene]);

  function drawProp(prop: DormProp) {
    return <span key={prop.id} className="dorm-field__piece" data-dorm-prop={prop.id}
      style={position(prop, columns, rows)}>
      <DormArtCanvas art={prop.art} width={prop.width} height={prop.height} />
    </span>;
  }

  return (
    <div className="dorm-field" aria-hidden="true" style={{ aspectRatio: `${columns} / ${rows}` }}>
      <canvas ref={terrain} className="dorm-field__terrain dorm-field__pixels"
        width={columns * dormTilePixels} height={rows * dormTilePixels} />
      {scene.props.filter(prop => prop.layer === "ground").map(drawProp)}
      {sprites.map(sprite => {
        if (sprite.kind === "prop") return drawProp(sprite.prop);
        const point = sprite.point;
        return (
          <span key={sprite.kind} className={`dorm-field__piece dorm-field__actor dorm-field__actor--${sprite.kind}`}
            data-dorm-actor={sprite.kind} style={position({ ...point, width: 1, height: 1 }, columns, rows)}>
            {sprite.kind === "hikari"
              ? <HikariSprite facing={facing} x={point.x} y={point.y} />
              : <DormArtCanvas art="kanna" width={1} height={1} />}
          </span>
        );
      })}
      {scene.props.filter(prop => prop.layer === "foreground").map(drawProp)}
      <div className="dorm-field__lighting">
        {scene.lights.map(({ x, y, radius, color }, index) => (
          <span key={index} className="dorm-field__light" style={{
            ...position({ x: x - radius, y: y - radius, width: radius * 2, height: radius * 2 }, columns, rows),
            "--dorm-light-color": color,
          } as CSSProperties} />
        ))}
      </div>
      {highlighted && <span className="dorm-field__cue"
        style={position({ ...highlighted, width: 1, height: 1 }, columns, rows)}>
        <span>F</span>
      </span>}
    </div>
  );
}
