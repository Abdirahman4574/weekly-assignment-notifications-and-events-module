import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';

export function ProfilePage() {
  const { user, apiRequest, refreshMe } = useAuth();
  const [displayName, setDisplayName] = useState(user?.profile.displayName ?? '');
  const [bio, setBio] = useState(user?.profile.bio ?? '');
  const [location, setLocation] = useState(user?.profile.location ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.profile.avatarUrl ?? '');
  const [skillsText, setSkillsText] = useState(user?.skills.join(', ') ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDisplayName(user?.profile.displayName ?? '');
    setBio(user?.profile.bio ?? '');
    setLocation(user?.profile.location ?? '');
    setAvatarUrl(user?.profile.avatarUrl ?? '');
    setSkillsText(user?.skills.join(', ') ?? '');
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setMessage('');
    const skills = skillsText.split(',').map((skill) => skill.trim()).filter(Boolean);

    try {
      await apiRequest('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          profile: {
            displayName: displayName.trim(),
            bio: bio.trim(),
            location: location.trim(),
            ...(avatarUrl.trim() ? { avatarUrl: avatarUrl.trim() } : {}),
          },
          skills,
        }),
      });
      await refreshMe();
      setMessage('Your profile has been saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="page-container profile-page">
      <div className="profile-heading">
        <span className="section-kicker">YOUR SPACE</span>
        <h1>Your profile</h1>
        <p>Tell your communities a little about yourself and what you are interested in.</p>
      </div>
      <section className="profile-card">
        <div className="profile-account-row">
          <div className="profile-avatar" aria-hidden="true">{(displayName || user?.email || 'U').slice(0, 1).toUpperCase()}</div>
          <div><strong>{user?.email}</strong><span>Account email</span></div>
        </div>
        <form className="profile-form" onSubmit={handleSubmit}>
          <label className="form-label">Display name
            <input className="form-input" type="text" maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your name" />
          </label>
          <label className="form-label">Location
            <input className="form-input" type="text" maxLength={120} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Town, city, or country" />
          </label>
          <label className="form-label form-label--wide">About you
            <textarea className="form-input form-textarea" maxLength={500} rows={4} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Share a little about your interests and goals." />
          </label>
          <label className="form-label form-label--wide">Avatar image URL (optional)
            <input className="form-input" type="url" maxLength={500} value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://example.com/photo.jpg" />
          </label>
          <label className="form-label form-label--wide">Skills and interests
            <input className="form-input" type="text" value={skillsText} onChange={(event) => setSkillsText(event.target.value)} placeholder="Technology, football, reading" />
            <span className="field-hint">Separate each skill or interest with a comma.</span>
          </label>
          {error && <p className="form-error form-label--wide" role="alert">{error}</p>}
          {message && <p className="form-success form-label--wide" role="status">{message}</p>}
          <div className="profile-form-actions form-label--wide">
            <button className="button button-primary" type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save profile'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
