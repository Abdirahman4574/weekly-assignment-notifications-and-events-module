import { useEffect, useState } from 'react';
import { CommunityCard } from '../components/CommunityCard';
import { communities as previewCommunities, filterCommunities, normaliseCommunity, type ApiCommunity, type Community } from '../components/community-data';
import { useAuth } from '../auth/AuthContext';
import { isAbortError } from '../api';
import { useDebounce } from '../hooks/useDebounce';

export function CommunitiesPage() {
  const [draftSearch, setDraftSearch] = useState('');
  const debouncedSearch = useDebounce(draftSearch, 300);
  const [items, setItems] = useState<Community[]>(previewCommunities);
  const [isLoading, setIsLoading] = useState(true);
  const [usingPreview, setUsingPreview] = useState(false);
  const [loadMessage, setLoadMessage] = useState('');
  const { apiRequest, user } = useAuth();

  useEffect(() => {
    const controller = new AbortController();
    const query = debouncedSearch.trim();
    const search = query ? `?search=${encodeURIComponent(query)}` : '';
    setIsLoading(true);
    setLoadMessage('');

    apiRequest<ApiCommunity[]>(`/communities${search}`, { signal: controller.signal })
      .then((records) => {
        if (controller.signal.aborted) return;
        const normalised = records.map((record, index) => normaliseCommunity(record, index));
        setItems(filterCommunities(normalised, query));
        setUsingPreview(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setItems(filterCommunities(previewCommunities, query));
        setUsingPreview(true);
        setLoadMessage('The API is unavailable, so preview communities are shown.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, apiRequest, user?.id]);

  function clearSearch() {
    setDraftSearch('');
  }

  return (
    <div className="page-container">
      <section className="directory-hero">
        <div className="hero-copy">
          <span className="section-kicker">DISCOVER YOUR COMMUNITY</span>
          <h1>Find your people.<br /><span>Find your place.</span></h1>
          <p>Explore groups built around shared interests, local ideas, and the things that bring people together.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-sun">✳</div>
          <div className="hero-pill hero-pill-one">learn together</div><div className="hero-pill hero-pill-two">grow together</div><div className="hero-pill hero-pill-three">belong</div>
        </div>
      </section>

      <section className="directory-section" aria-labelledby="directory-title">
        <div className="section-heading">
          <div>
            <span className="section-kicker">THE DIRECTORY</span>
            <h2 id="directory-title">Communities to explore</h2>
            <p>Start with a topic, a location, or an interest.</p>
          </div>
          <span className="result-total">{items.length} communities</span>
        </div>

        <form className="search-form" onSubmit={(event) => event.preventDefault()} role="search">
          <label className="search-field">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="sr-only">Search communities</span>
            <input
              type="search"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="Search by name, place, or interest..."
              autoComplete="off"
            />
          </label>
          {draftSearch && <button className="button button-quiet" type="button" onClick={clearSearch}>Clear</button>}
        </form>

        {usingPreview && <p className="preview-notice" role="status">{loadMessage}</p>}
        {isLoading ? (
          <div className="loading-panel" aria-live="polite">Searching communities…</div>
        ) : items.length > 0 ? (
          <div className="community-grid">
            {items.map((community) => <CommunityCard key={community.id} community={community} />)}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state__icon" aria-hidden="true">⌕</div>
            <h3>No communities found</h3>
            <p>Try a different keyword or clear your search to see every community.</p>
            <button className="button button-secondary" type="button" onClick={clearSearch}>View all communities</button>
          </div>
        )}
      </section>
    </div>
  );
}
