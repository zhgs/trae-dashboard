import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';

const Dashboard = lazy(() => import('@/pages/Dashboard'));
const ConversationList = lazy(() => import('@/pages/Conversations/List'));
const ConversationDetail = lazy(() => import('@/pages/Conversations/Detail'));
const SearchPage = lazy(() => import('@/pages/Search'));
const SettingsLayout = lazy(() => import('@/pages/Settings/SettingsLayout'));
const PathManager = lazy(() => import('@/pages/Settings/Paths'));
const WatcherSettings = lazy(() => import('@/pages/Settings/Watcher'));
const ExportPage = lazy(() => import('@/pages/Settings/Export'));
const BackupPage = lazy(() => import('@/pages/Settings/Backup'));
const LogsPage = lazy(() => import('@/pages/Settings/Logs'));

const Loading = () => (
    <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
    }}>
        加载中...
    </div>
);

export const router = createBrowserRouter([
    {
        path: '/',
        element: (
            <Suspense fallback={<Loading />}>
                <Dashboard />
            </Suspense>
        ),
    },
    {
        path: '/conversations',
        element: (
            <Suspense fallback={<Loading />}>
                <ConversationList />
            </Suspense>
        ),
    },
    {
        path: '/conversations/:id',
        element: (
            <Suspense fallback={<Loading />}>
                <ConversationDetail />
            </Suspense>
        ),
    },
    {
        path: '/search',
        element: (
            <Suspense fallback={<Loading />}>
                <SearchPage />
            </Suspense>
        ),
    },
    {
        path: '/settings',
        element: (
            <Suspense fallback={<Loading />}>
                <SettingsLayout />
            </Suspense>
        ),
        children: [
            { index: true, element: <Navigate to="paths" replace /> },
            { path: 'paths', element: <PathManager /> },
            { path: 'watcher', element: <WatcherSettings /> },
            { path: 'export', element: <ExportPage /> },
            { path: 'backup', element: <BackupPage /> },
            { path: 'logs', element: <LogsPage /> },
        ],
    },
]);
