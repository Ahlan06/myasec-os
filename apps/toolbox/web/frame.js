// Both applications use the same resizing edges and native window state.
function bindFrame(bridge) {
  bridge.maximized.connect(state=>$("frame").classList.toggle("full",state));
  function edge(e) {
    const x = e.clientX < 14 ? -1 : e.clientX > innerWidth-14 ? 1 : 0;
    const y = e.clientY < 14 ? -1 : e.clientY > innerHeight-14 ? 1 : 0;
    return $("frame").classList.contains("full") ? [0,0] : [x,y];
  }
  document.addEventListener("pointermove", e=>{
    const [x,y] = edge(e);
    document.body.style.cursor = !x && !y ? "" : x && y ? (x===y ? "nwse-resize" : "nesw-resize") : x ? "ew-resize" : "ns-resize";
  });
  document.addEventListener("pointerdown",e=>{
    const [x,y] = edge(e);
    if (e.button===0 && (x||y)) {
      e.stopPropagation();
      bridge.resizeEdge(x,y);
    }
  },true);
}
