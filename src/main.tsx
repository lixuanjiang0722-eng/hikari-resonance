import React from "react";
import ReactDOM from "react-dom/client";
import { GameShell } from "./ui/game/GameShell";
import "./ui/styles.css";
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><GameShell/></React.StrictMode>);
