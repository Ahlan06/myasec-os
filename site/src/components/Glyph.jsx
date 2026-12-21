const PATHS = {
  all: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  cyber: "M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z",
  blue: "M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 11.5l2 2 4-4",
  devops: "m9 8-4.5 4L9 16m6-8 4.5 4-4.5 4",
  cloud: "M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.7 1.2A3.4 3.4 0 0 1 17 18z",
  devsecops: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.500l8 4.5 8-4.5M12 12v9",
  developer: "M4 5h16v14H4zM7.500 9.500 10 12l-2.500 2.500M12.500 15H16",
  lab: "M9 4h6M10 4v5l-5 9a1.5 1.5 0 0 0 1.300 2h11.400a1.5 1.5 0 0 0 1.300-2l-5-9V4M7.500 15h9"
};

// Monochrome sidebar glyph, as in Finder.
export default function Glyph({ name }) {
  return (
    <svg className="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
  );
}
