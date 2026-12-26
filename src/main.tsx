import { createRoot } from "react-dom/client";
import "@fontsource-variable/besley";
import "@fontsource-variable/libre-franklin";
import "./styles.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);
