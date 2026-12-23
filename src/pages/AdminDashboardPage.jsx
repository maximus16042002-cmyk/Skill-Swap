import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Logo from '../components/ui/Logo';
import ThemeToggle from '../components/shell/ThemeToggle';
import { Alert, EmptyState, PageHeader, Pill, Skeleton, Tabs } from '../components/ui/primitives';
import AdminOverview from '../components/admin/AdminOverview';
import AdminStudents from '../components/admin/AdminStudents';
import AdminRequests from '../components/admin/AdminRequests';
import AdminReviews from '../components/admin/AdminReviews';
import AdminAnnouncements from '../components/admin/AdminAnnouncements';
import { loadAdminData } from '../services/adminService';
import { usingEmulators } from '../services/firebase';

const TABS = ['overview', 'students', 'requests', 'reviews', 'announcements'];

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { logoutAdmin, adminSession, isFirestoreAdmin: live, currentUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'overview';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadAdminData({ live }));
    } catch (err) {
      toast.error('Couldn’t load the latest numbers', { description: err.message });
    } finally {
      setLoading(false);
    }
  }, [live, toast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = async () => {
    await logoutAdmin();
    // In demo mode go to the student login so the demo-account panel is right there.
    navigate(usingEmulators ? '/login' : '/admin/login', { replace: true, state: { fromLogout: true } });
  };

  return (
    <div className="min-h-dvh bg-page">
      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="wrap flex h-16 items-center gap-3">
          <Link to="/" aria-label="Skill Swap home" className="flex h-11 items-center"><Logo /></Link>
          <Pill className="hidden sm:inline-flex">{live ? 'Live data' : 'Demo data'}</Pill>
          <div className="ml-auto flex items-center">
            <Button variant="ghost" size="icon" onClick={refresh} disabled={loading} aria-label="Load the latest numbers" title="Load the latest numbers">
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            </Button>
            <ThemeToggle />
            <span className="mx-3 hidden text-base text-muted lg:inline">{currentUser?.email || adminSession?.email}</span>
            <Button variant="outline" size="sm" onClick={signOut} className="ml-2 lg:ml-0">Sign out</Button>
          </div>
        </div>
      </header>

      <main id="main" className="wrap pb-20 pt-6 sm:pt-10">
        <PageHeader
          title="Admin"
          description="See how swaps are going, remove abusive reviews and post to every student. Private chats are never visible to admins."
        />
        {!live && (
          <Alert title="You’re looking at sample data" className="mb-6">
            Anything you change stays in this browser. To see live numbers, remove reviews or post to students, sign in with an account on the admin list.
          </Alert>
        )}

        <Tabs
          layoutId="admin-tabs"
          label="Admin"
          value={tab}
          onChange={(next) => setParams(next === 'overview' ? {} : { tab: next }, { replace: true })}
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'students', label: 'Students', count: data?.students.length },
            { id: 'requests', label: 'Requests', count: data?.requests.length },
            { id: 'reviews', label: 'Reviews', count: data?.reviews.length },
            { id: 'announcements', label: 'Announcements' },
          ]}
        />

        <div className="mt-8">
          {data ? (
            <>
              {tab === 'overview' && <AdminOverview data={data} />}
              {tab === 'students' && <AdminStudents data={data} />}
              {tab === 'requests' && <AdminRequests data={data} live={live} onChanged={refresh} />}
              {tab === 'reviews' && <AdminReviews data={data} live={live} onRemoved={(id) => setData((d) => ({ ...d, reviews: d.reviews.filter((r) => r.id !== id) }))} />}
              {tab === 'announcements' && <AdminAnnouncements live={live} />}
            </>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-10">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
              <Skeleton className="col-span-2 h-64 lg:col-span-4" />
            </div>
          ) : (
            <EmptyState title="Nothing loaded" description="Check your connection, then try again." action={<Button onClick={refresh}>Try again</Button>} />
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboardPage;
