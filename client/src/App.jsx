import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AuthProvider } from "./lib/auth.jsx";
import { ToastProvider } from "./lib/toast.jsx";
import Layout, { RequireAuth } from "./components/Layout.jsx";
import { Spinner } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";
import Explore from "./pages/Explore.jsx";
import BookPage from "./pages/BookPage.jsx";
import { Login, Register } from "./pages/Auth.jsx";
import About from "./pages/About.jsx";
import Discover from "./pages/Discover.jsx";
import NotFound from "./pages/NotFound.jsx";

// Heavier, logged-in-only pages load on demand.
const WriteBook = lazy(() => import("./pages/WriteBook.jsx"));
const Admin = lazy(() => import("./pages/Admin.jsx"));
const Library = lazy(() => import("./pages/Library.jsx"));
const Submissions = lazy(() => import("./pages/Submissions.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));

const lazyPage = (el) => <Suspense fallback={<Spinner />}>{el}</Suspense>;
const auth = (el, admin) => <RequireAuth admin={admin}>{lazyPage(el)}</RequireAuth>;

// A data router enables View Transitions between pages (the cover morph).
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "books", element: <Explore /> },
      { path: "books/:slug", element: <BookPage /> },
      { path: "books/:slug/edit", element: auth(<WriteBook mode="edit" />) },
      { path: "books/:slug/suggest", element: auth(<WriteBook mode="suggest" />) },
      { path: "write", element: auth(<WriteBook mode="create" />) },
      { path: "u/:username", element: lazyPage(<Profile />) },
      { path: "me/library", element: auth(<Library />) },
      { path: "me/submissions", element: auth(<Submissions />) },
      { path: "me/settings", element: auth(<Settings />) },
      { path: "admin/*", element: auth(<Admin />, true) },
      { path: "login", element: <Login /> },
      { path: "register", element: <Register /> },
      { path: "about", element: <About /> },
      { path: "discover", element: <Discover /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </AuthProvider>
    </ToastProvider>
  );
}
