import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { LanguageProvider } from "./i18n.jsx";
import { ThemeProvider } from "./theme.jsx";
import "./base.css";

createRoot(document.getElementById("root")).render(<StrictMode><LanguageProvider><ThemeProvider><App /></ThemeProvider></LanguageProvider></StrictMode>);
