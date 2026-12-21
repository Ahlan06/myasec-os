import { NEWS } from "../data/content.js";

export default function News() {
  return (
    <div className="page">
      <h1>Versions</h1>
      {NEWS.map(item => (
        <article className="entry" key={item.version}>
          <time>{item.date}</time>
          <h2>{item.version}</h2>
          <p>{item.text}</p>
          <p><a href={item.link}>Voir sur GitHub</a></p>
        </article>
      ))}
    </div>
  );
}
