
  import { createRoot } from "react-dom/client";
  import App from "./App.tsx";
  import "./index.css";

  createRoot(document.getElementById("root")!).render(<App />);
  
if (import.meta.env.DEV) {
  import("./dev/element-picker").then((m) =>
    m.installElementPicker({ rootPrefix: "/Users/lbaum/Documents/New-restorative-workflow-" }),
  );
}
