import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation';
import Roster from './pages/Roster';
import Upload from './pages/Upload';
import TagPage from './pages/Tag';
import Review from './pages/Review';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-dark-bg">
        <Navigation />
        <Routes>
          <Route path="/" element={<Navigate to="/roster" replace />} />
          <Route path="/roster" element={<Roster />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/tag/:videoId" element={<TagPage />} />
          <Route path="/review" element={<Review />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
