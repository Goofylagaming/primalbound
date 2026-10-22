import React from "react";
import {createRoot} from "react-dom/client";
import App from "./App.jsx";
import {art} from "./game.js";
import {applySpeciesPortraits} from "./speciesPortraits.js";
import "./styles.css";
import "./outpostUI.css";
applySpeciesPortraits(art);
createRoot(document.getElementById("root")).render(<React.StrictMode><App/></React.StrictMode>);
