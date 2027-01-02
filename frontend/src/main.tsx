import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/bodoni-moda/index.css";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource-variable/besley/wght.css";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "./styles/base.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
