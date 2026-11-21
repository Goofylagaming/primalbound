import React from "react";
import {createRoot} from "react-dom/client";
import App from "./App.jsx";
import {art} from "./game.js";
import "./styles.css";
import "./outpostUI.css";
import "./stoneWild.css";
import("./speciesPortraits.js").then(({applySpeciesPortraits})=>applySpeciesPortraits(art));
createRoot(document.getElementById("root")).render(<React.StrictMode><App/></React.StrictMode>);
