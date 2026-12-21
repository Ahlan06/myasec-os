import { NEWS } from "../data/content.js";

export default function News() {
  return (
    <div className="page">
      <h1>Versions</h1>
      {NEWS.map(item => (
        <article className="entry" key={item.version}>
          <h2>{item.version}</h2>
          <p className="muted">{item.date}</p>
          <p><b>{item.title}.</b> {item.text}</p>
          <a href={item.link}>Voir sur GitHub</a>
        </article>
      ))}
    </div>
  );
}
