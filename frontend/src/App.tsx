
import { Dashboard } from "./pages/Dashboard/Dashboard";
import { AuthPage } from "./pages/Auth/AuthPage";
import { useAppStore } from "./store/store";
import IntroHighEnd from "./pages/Intro/IntroHighEnd"; // Đã chuyển về thư mục pages/Intro

function App() {
  const { currentPage, navigateTo } = useAppStore();

  return (
    <>
      {currentPage === 'auth' && <AuthPage />}

      {currentPage === 'dashboard' && (
        <Dashboard
          onExit={() => navigateTo('intro')}
          onOpenAuth={() => navigateTo('auth')}
        />
      )}

      {/* SỬ DỤNG COMPONENT MỚI */}
      {currentPage === 'intro' && (
        <IntroHighEnd onEnterSystem={() => navigateTo('dashboard')} />
      )}
    </>
  );
}
export default App;