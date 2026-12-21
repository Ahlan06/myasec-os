const PATHS = {
  toolbox: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  get: "M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19h14",
  news: "M5 5h11v14H5zM16 9h3v10h-3M8 9h5M8 12.5h5M8 16h3",
  docs: "M12 6.5C10 5 7 5 4 6v13c3-1 6-1 8 .5 2-1.500 5-1.500 8-.5V6c-3-1-6-1-8 .5zM12 6.5v13",
  people: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 8c0-3.5 2.500-5.500 6-5.500s6 2 6 5.500M16 11a2.500 2.500 0 1 0-1-4.800M17 13.500c2.500.5 4 2.500 4 5.500",
  code: "m9 8-4.500 4L9 16m6-8 4.500 4-4.500 4",
  shield: "M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z",
  cloud: "M7 18a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.700 1.200A3.400 3.400 0 0 1 17 18z",
  lab: "M9 4h6M10 4v5l-5 9a1.500 1.500 0 0 0 1.300 2h11.400a1.500 1.500 0 0 0 1.300-2l-5-9V4M7.500 15h9",
  terminal: "M4 5h16v14H4zM7.500 9.500 10 12l-2.500 2.500M12.500 15H16",
  box: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"
};

// A rounded macOS-style app tile with a line glyph.
export default function Icon({ name, color, size = 48 }) {
  return (
    <span className="icon" style={{ "--c": color, width: size, height: size }}>
      <svg viewBox="0 0 24 24" width="58%" height="58%" fill="none" stroke="#fff" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
    </span>
  );
}
