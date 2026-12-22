// Runs inside each application window, before the application's own script.
// It answers the calls that Python answers in the OS. Nothing leaves the page.
(() => {
  const site = () => window.frameElement.site;
  // A preview on the presentation page must not take the focus or scroll the page.
  if (site().still) HTMLElement.prototype.focus = () => {};
  const signal = () => {
    const listeners = [];
    return { connect: f => listeners.push(f), emit: (...args) => listeners.forEach(f => f(...args)) };
  };
  const controls = {
    maximized: signal(),
    windowAction: command => site().action(command, window.event),
    resizeEdge: (x, y) => site().action("resize", window.event, x, y)
  };

  const welcome = {
    finished: signal(), connection: signal(), wifi: signal(),
    checkpoint: (values, later, done) => done(true),
    finish: values => setTimeout(() => { site().theme(values.theme); welcome.finished.emit(true); }, 700),
    refresh: () => {},
    scan: () => welcome.wifi.emit([{ name: "Studio", signal: 89 }, { name: "Lab", signal: 66 }]),
    clock: (zone, region, done) => {
      const timeZone = !zone || zone === "system" ? undefined : zone;
      done(new Date().toLocaleString(region.replace("_", "-"), { timeZone, dateStyle: "short", timeStyle: "short" }));
    },
    launch: (key, done) => {
      if (key === "profiles") site().open("outils");
      else site().notify();
      done(true);
    }
  };

  const day = 864e5;
  const stamp = date => new Date(date).toISOString().replace(/[-:]|\.\d+/g, "");
  const points = [stamp(Date.now() - day) + "-update", stamp(Date.now() - 4 * day), stamp(Date.now() - 8 * day) + "-update"];
  const recovery = {
    changed: signal(),
    refresh: () => setTimeout(() => recovery.changed.emit({ free: 18.4 * 1073741824, points: [...points] }), 250),
    create: () => setTimeout(() => {
      points.unshift(stamp(Date.now()));
      recovery.changed.emit({ free: 18.4 * 1073741824, points: [...points] });
    }, 900),
    restore: () => {}
  };

  window.qt = { webChannelTransport: null };
  window.QWebChannel = function (transport, ready) {
    setTimeout(() => ready({ objects: { controls, welcome, recovery } }));
  };
  // Toolbox has its own browser preview: the site handles its window buttons and opens its tools.
  window.useSiteWindow = () => {
    const explain = window.openTool;
    window.openTool = name => { if (!site().tool?.(name)) explain(name); };
    window.windowCommand = controls.windowAction;
    window.bindFrame(controls);
    for (const id of ["header", "toolbar"]) {
      document.getElementById(id).onpointerdown = event => {
        if (event.button === 0 && !event.target.closest("button,input,label,#lights")) controls.windowAction("move");
      };
    }
  };
})();
