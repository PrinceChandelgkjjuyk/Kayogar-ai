import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Sparkles, ImagePlus, WandSparkles, Download, RefreshCw, Upload, X, Images } from "lucide-react";
import "./style.css";

const styles = ["Photorealistic", "Cinematic", "Anime", "3D render", "Digital art", "Watercolor", "Fantasy", "Minimal"];
const sizes = ["1024x1024", "1024x768", "768x1024", "512x512"];
const models = [
  { value: "black-forest-labs/flux.1-schnell", label: "FLUX Schnell · Fast" },
  { value: "tongyi-mai/z-image-turbo", label: "Z-Image Turbo" },
  { value: "black-forest-labs/flux.1-kontext-pro", label: "FLUX Kontext · Editing" }
];

function App() {
  const [mode, setMode] = useState("create");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Photorealistic");
  const [size, setSize] = useState("1024x1024");
  const [model, setModel] = useState(models[0].value);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  function chooseFile(f) {
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) {
      setError("Please choose a PNG, JPG or WEBP image."); return;
    }
    if (f.size > 10 * 1024 * 1024) { setError("Image must be smaller than 10 MB."); return; }
    setFile(f); setPreview(URL.createObjectURL(f)); setError("");
  }
  async function createImage() {
    setError("");
    if (!prompt.trim()) { setError("Write a prompt first."); return; }
    if (mode === "edit" && !file) { setError("Upload a photo to edit."); return; }
    setBusy(true); setResult("");
    try {
      let response;
      if (mode === "create") {
        response = await fetch("/api/generate", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: `${prompt.trim()}, ${style} style`, model, size })
        });
      } else {
        const body = new FormData();
        body.append("prompt", prompt.trim());
        body.append("model", "black-forest-labs/flux.1-kontext-pro");
        body.append("image", file);
        response = await fetch("/api/edit", { method: "POST", body });
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      setResult(data.image);
      setHistory(old => [{ image: data.image, prompt: prompt.trim(), mode }, ...old].slice(0, 12));
    } catch (e) { setError(e.message || "Could not connect to Kayogar server."); }
    finally { setBusy(false); }
  }
  function downloadImage() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result; a.download = `kayogar-${Date.now()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  return <div className="app">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-icon"><Sparkles size={21}/></span><span>KAYOGAR<span className="brand-ai"> AI</span><small>CREATIVE IMAGE STUDIO</small></span></a>
      <span className="status"><i/> AI STUDIO</span>
    </header>
    <main>
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> YOUR IMAGINATION, VISUALIZED</div>
        <h1>Create beyond<br/><span>imagination.</span></h1>
        <p>Turn your words into stunning visuals. Create something extraordinary with Kayogar AI.</p>
      </section>
      <section className="workspace">
        <div className="panel">
          <div className="tabs">
            <button className={mode === "create" ? "tab active" : "tab"} onClick={() => {setMode("create");setError("");}}><WandSparkles size={17}/> Create image</button>
            <button className={mode === "edit" ? "tab active" : "tab"} onClick={() => {setMode("edit");setError("");}}><ImagePlus size={17}/> Edit photo</button>
          </div>
          {mode === "edit" && <div className="upload-area">
            {preview ? <div className="preview-wrap"><img src={preview} alt="Selected upload"/><button className="remove" onClick={() => {setFile(null);setPreview("");}}><X size={16}/></button></div> :
              <label className="dropzone"><Upload size={24}/><b>Upload your image</b><span>PNG, JPG or WEBP · Max 10 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => chooseFile(e.target.files?.[0])}/></label>}
          </div>}
          <label className="field-label">{mode === "create" ? "DESCRIBE YOUR IMAGE" : "HOW SHOULD WE EDIT IT?"}</label>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={4000}
            placeholder={mode === "create" ? "A cinematic portrait of a tiger in a neon-lit futuristic city, ultra detailed, dramatic lighting..." : "Change the background to a beautiful mountain sunset. Keep the person unchanged..."} />
          <div className="counter">{prompt.length}/4000</div>
          {mode === "create" && <>
            <label className="field-label">CHOOSE A STYLE</label>
            <div className="style-list">{styles.map(s => <button key={s} className={style === s ? "chip selected" : "chip"} onClick={() => setStyle(s)}>{s}</button>)}</div>
            <div className="select-row">
              <div><label className="field-label">IMAGE SIZE</label><select value={size} onChange={e => setSize(e.target.value)}>{sizes.map(s => <option key={s}>{s}</option>)}</select></div>
              <div><label className="field-label">AI MODEL</label><select value={model} onChange={e => setModel(e.target.value)}>{models.slice(0,2).map(m => <option value={m.value} key={m.value}>{m.label}</option>)}</select></div>
            </div>
          </>}
          {error && <div className="error">{error}</div>}
          <button className="generate" onClick={createImage} disabled={busy}>{busy ? <><RefreshCw className="spin" size={18}/> Creating your image...</> : <><Sparkles size={18}/> {mode === "create" ? "Generate image" : "Edit my photo"} <span>→</span></>}</button>
          <p className="hint">AI results depend on model availability, API permissions and usage limits.</p>
        </div>
        <div className="result-panel">
          <div className="result-head"><div><span className="result-kicker">YOUR CANVAS</span><h2>{result ? "Your creation" : "The magic happens here"}</h2></div>{result && <button className="download" onClick={downloadImage}><Download size={16}/> Save</button>}</div>
          <div className="canvas">
            {busy ? <div className="loading"><div className="loader"/><b>Creating your vision</b><span>This can take a little while...</span></div> :
             result ? <img className="result-image" src={result} alt="Generated by Kayogar AI"/> :
             <div className="empty"><div className="empty-icon"><Images size={34}/></div><b>Your next masterpiece</b><span>Write a prompt and tap Generate image to begin.</span></div>}
          </div>
          <div className="result-foot"><span><i/> READY WHEN YOU ARE</span><span>POWERED BY KAYOGAR AI</span></div>
        </div>
      </section>
      {history.length > 0 && <section className="history"><div className="history-title"><h2>Recent creations</h2><span>{history.length} images</span></div><div className="history-grid">{history.map((item,i)=><button key={i} onClick={()=>setResult(item.image)} title={item.prompt}><img src={item.image} alt={item.prompt}/></button>)}</div></section>}
      <footer>© {new Date().getFullYear()} KAYOGAR AI <span>MAKE YOUR IMAGINATION REAL</span></footer>
    </main>
  </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
