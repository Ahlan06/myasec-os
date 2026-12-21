import { NEWS } from "../data/content.js";

export default function News() {
  return (
    <>
      <section className="tile light title">
        <h1>Actualités.</h1>
        <p className="lead">Ce qui a changé, version après version.</p>
      </section>
      <section className="column narrow">
        {NEWS.map(item => (
          <article className="entry" key={item.version}>
            <p className="muted">{item.date}, Myasec OS {item.version}</p>
            <h2>{item.title}</h2>
            <p>{item.text}</p>
            <a href={item.link}>Voir sur GitHub</a>
          </article>
        ))}
      </section>
    </>
  );
}
