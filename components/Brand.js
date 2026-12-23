export default function Brand({ sub = 'LEARN • GROW • BECOME', href = '/' }) {
  return (
    <a className="brand" href={href}>
      <img className="brand-mark" src="/img/logo.png" alt="The Trailblazers" />
      <div>
        The Trailblazers<small>{sub}</small>
      </div>
    </a>
  );
}
