import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { isAbortError } from '../api';
import { communities as previewCommunities, normaliseCommunity, type ApiCommunity, type Community } from '../components/community-data';
import { JoinButton } from '../components/JoinButton';

export function CommunityPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { apiRequest, user } = useAuth();
  const [community, setCommunity] = useState<Community | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setCommunity(null);

    apiRequest<ApiCommunity>(`/communities/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((record) => {
        if (!controller.signal.aborted) {
          setCommunity(normaliseCommunity(record));
          setIsDemo(false);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        const preview = previewCommunities.find((item) => item.id === id);
        setCommunity(preview ?? null);
        setIsDemo(Boolean(preview));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [id, apiRequest, user?.id]);

  if (isLoading) {
    return <div className="page-container"><div className="loading-panel">Loading community…</div></div>;
  }

  if (!community) {
    return (
      <div className="page-container detail-page">
        <Link className="back-link" to="/communities">← Back to communities</Link>
        <section className="empty-state detail-empty-state">
          <div className="empty-state__icon" aria-hidden="true">?</div>
          <h1>Community not found</h1>
          <p>The community may have moved, or the link may be incorrect.</p>
          <Link className="button button-primary button-inline" to="/communities">Browse communities</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container detail-page">
      <Link className="back-link" to="/communities">← All communities</Link>
      {isDemo && <p className="preview-notice">Preview community: connect the API to load real community records and join.</p>}
      <section className="community-detail-hero">
        <div className={`community-avatar community-avatar--large avatar-${community.accent}`} aria-hidden="true">{community.initials}</div>
        <div className="detail-heading">
          <span className="section-kicker">{community.category}</span>
          <h1>{community.name}</h1>
          <p className="community-location">{community.location}</p>
          <div className="detail-meta">
            <span><strong>{community.members.toLocaleString()}</strong> members</span>
            {community.tags.length > 0 && <span>{community.tags.join(' · ')}</span>}
          </div>
        </div>
      </section>

      <div className="detail-content-grid">
        <article className="detail-panel">
          <span className="section-kicker">ABOUT THIS COMMUNITY</span>
          <h2>A place to connect and grow</h2>
          <p>{community.description}</p>
          <p>Meet people with shared interests, exchange ideas, and take part in activities that help your community grow.</p>
        </article>
        <aside className="detail-panel detail-panel--aside">
          <span className="section-kicker">COMMUNITY SNAPSHOT</span>
          <div className="snapshot-stat"><strong>{community.members.toLocaleString()}</strong><span>Members</span></div>
          <div className="snapshot-divider" />
          <div className="snapshot-row"><span>Category</span><strong>{community.category}</strong></div>
          <div className="snapshot-row"><span>Location</span><strong>{community.location}</strong></div>
          <JoinButton communityId={community.id} isDemo={isDemo} />
        </aside>
      </div>
    </div>
  );
}
