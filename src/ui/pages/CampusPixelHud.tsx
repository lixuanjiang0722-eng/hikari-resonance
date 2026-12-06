import { formatTimestamp } from "../formatters/dateTime";
import "./CampusPixelHud.css";

interface CampusPixelHudProps {
  locationName: string;
  worldTime: string;
  timezone: string;
  interaction?: { label: string; detail?: string; enabled: boolean };
}

export function CampusPixelHud({ locationName, worldTime, timezone, interaction }: CampusPixelHudProps) {
  return (
    <div className="campus-pixel-hud" aria-hidden="true">
      <div className="campus-pixel-hud-location">
        <strong>{locationName}</strong>
        <time dateTime={worldTime}>{formatTimestamp(worldTime, timezone, "24h", "compact")}</time>
      </div>
      {interaction && (
        <div className="campus-pixel-hud-interaction">
          <div className="campus-pixel-hud-label">
            {interaction.enabled && <kbd>F</kbd>}
            <strong>{interaction.label}</strong>
          </div>
          {interaction.detail && <span className="campus-pixel-hud-detail">{interaction.detail}</span>}
        </div>
      )}
    </div>
  );
}
