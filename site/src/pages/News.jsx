import { NEWS } from "../data/content.js";

export default function News() {
  return (
    <div className="page">
      <h1>Actualités</h1>
      <p className="lead">Ce qui a changé, version après version.</p>
      {NEWS.map(item => (
        <article className="row" key={item.version}>
          <p className="muted">{item.version}<br /><time>{item.date}</time></p>
          <div>
            <h2>{item.title}</h2>
            <p>{item.text}</p>
            <p><a href={item.link}>Voir sur GitHub</a></p>
          </div>
        </article>
      ))}
    </div>
  );
}
