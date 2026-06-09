import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'

import { Layout } from 'widgets/Layout'

const Home = lazy(() => import('pages/Home').then((m) => ({ default: m.Home })))
const RoomPage = lazy(() => import('pages/Room').then((m) => ({ default: m.RoomPage })))
const PollsListPage = lazy(() =>
  import('pages/Polls').then((m) => ({ default: m.PollsListPage })),
)
const NewPollPage = lazy(() =>
  import('pages/Polls').then((m) => ({ default: m.NewPollPage })),
)
const PollDetailPage = lazy(() =>
  import('pages/Polls').then((m) => ({ default: m.PollDetailPage })),
)

const AppRouter = () => (
  <Routes>
    <Route path="/" element={<Layout />}>
      <Route
        index
        element={
          <Suspense fallback={null}>
            <Home />
          </Suspense>
        }
      />
      <Route
        path="/room/:id"
        element={
          <Suspense fallback={null}>
            <RoomPage />
          </Suspense>
        }
      />
      <Route
        path="/polls"
        element={
          <Suspense fallback={null}>
            <PollsListPage />
          </Suspense>
        }
      />
      <Route
        path="/polls/new"
        element={
          <Suspense fallback={null}>
            <NewPollPage />
          </Suspense>
        }
      />
      <Route
        path="/polls/:id"
        element={
          <Suspense fallback={null}>
            <PollDetailPage />
          </Suspense>
        }
      />
    </Route>
  </Routes>
)

export default AppRouter
