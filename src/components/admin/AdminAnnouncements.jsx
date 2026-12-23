import React, { useEffect, useState } from 'react';
import Button from '../common/Button';
import Input from '../common/Input';
import ConfirmDialog from '../ui/ConfirmDialog';
import { Alert, Choice, EmptyState, Pill } from '../ui/primitives';
import { useToast } from '../../context/ToastContext';
import { subscribeToAnnouncements, publishAnnouncement, deleteAnnouncement, ANNOUNCEMENT_KINDS } from '../../services/announcementService';
import { timeAgo } from '../../utils/format';

const BLANK = { title: '', body: '', tone: 'info' };

const AdminAnnouncements = ({ live }) => {
  const toast = useToast();
  const [posts, setPosts] = useState([]);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [post, setPost] = useState(null);

  useEffect(() => (live
    ? subscribeToAnnouncements((list) => { setPosts(list); setFailed(false); }, () => setFailed(true), 20)
    : undefined), [live]);

  if (!live) return <EmptyState title="Only for admin accounts" description="This demo can’t post to students. Sign in with an account on the admin list." />;

  const publish = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await publishAnnouncement({ ...draft, authorName: 'Skill Swap admin' });
      setDraft(BLANK);
      toast.success('Posted', { description: 'Students see it on their home page.' });
    } catch (err) {
      toast.error('Couldn’t post that', { description: err.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAnnouncement(post.id);
      setAsking(false);
      toast.success('Announcement deleted');
    } catch (err) {
      toast.error('Couldn’t delete that', { description: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <form onSubmit={publish} className="space-y-5" aria-labelledby="new-post">
        <h2 id="new-post" className="text-2xl font-bold">Post to every student</h2>
        <Input id="post-title" label="Title" required maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Skill Swap Week starts Monday" />
        <div>
          <label htmlFor="post-body" className="field-label">Message</label>
          <textarea id="post-body" className="field resize-none" rows={5} maxLength={600} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="What should students know?" />
        </div>
        <fieldset>
          <legend className="field-label">What kind of news is it?</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ANNOUNCEMENT_KINDS).map(([id, name]) => <Choice key={id} on={draft.tone === id} onClick={() => setDraft({ ...draft, tone: id })}>{name}</Choice>)}
          </div>
        </fieldset>
        <Button type="submit" size="lg" loading={busy && !asking} disabled={!draft.title.trim()}>Post it</Button>
      </form>

      <section aria-labelledby="posted">
        <h2 id="posted" className="text-2xl font-bold">Posted</h2>
        {failed && <Alert tone="bad" className="mt-4">We couldn’t load the announcements. Check your connection.</Alert>}
        {posts.length === 0 ? (
          !failed && <p className="mt-3 text-lg text-muted">Nothing yet. The newest one shows on every student’s home page.</p>
        ) : (
          <ul className="mt-5 border-t border-line">
            {posts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-line py-5">
                <div className="min-w-0 flex-1 basis-60 [overflow-wrap:anywhere]">
                  <p className="text-lg font-bold leading-snug">{a.title} {a.tone !== 'info' && <Pill className="ml-1">{ANNOUNCEMENT_KINDS[a.tone]}</Pill>}</p>
                  {a.body && <p className="mt-1 max-w-[65ch] text-base">{a.body}</p>}
                  <p className="mt-1.5 text-base text-muted">{a.authorName}, {timeAgo(a.createdAt)}</p>
                </div>
                <Button variant="ghost" onClick={() => { setPost(a); setAsking(true); }} aria-label={`Delete ${a.title}`}>Delete</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ConfirmDialog open={asking} title="Delete this announcement?" action="Delete it" busy={busy} onConfirm={remove} onClose={() => setAsking(false)}>
        {post && <p>“{post.title}” disappears from every student’s home page.</p>}
      </ConfirmDialog>
    </div>
  );
};

export default AdminAnnouncements;
