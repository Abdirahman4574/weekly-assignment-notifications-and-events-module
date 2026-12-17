import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="page-container not-found-page">
      <section className="empty-state">
        <div className="not-found-code">404</div>
        <h1>This page is off the map.</h1>
        <p>We could not find the page you were looking for.</p>
        <Link className="button button-primary button-inline" to="/communities">
          Return to communities
        </Link>
      </section>
    </div>
  );
}
