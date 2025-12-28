import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { videosApi, sportsApi, Video, Sport } from '../api/client';

export default function Upload() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Video[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedSportId, setSelectedSportId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [videosRes, sportsRes] = await Promise.all([
        videosApi.getAll(),
        sportsApi.getAll(),
      ]);
      setVideos(videosRes.data);
      setSports(sportsRes.data);
      // Set first sport as default
      if (sportsRes.data.length > 0) {
        setSelectedSportId(sportsRes.data[0].id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadVideos = async () => {
    try {
      const response = await videosApi.getAll();
      setVideos(response.data);
    } catch (error) {
      console.error('Error loading videos:', error);
    }
  };

  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    if (!selectedSportId) {
      alert('Please select a sport before uploading');
      return;
    }

    const file = acceptedFiles[0];
    setUploading(true);

    try {
      await videosApi.upload(file, selectedSportId);
      loadVideos();
    } catch (error) {
      console.error('Error uploading video:', error);
      alert('Failed to upload video. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi', '.wmv', '.flv', '.mkv'],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this video? All tags will also be deleted.')) {
      return;
    }

    try {
      await videosApi.delete(id);
      loadVideos();
    } catch (error) {
      console.error('Error deleting video:', error);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  const getSportName = (sportId: number) => {
    const sport = sports.find((s) => s.id === sportId);
    return sport ? sport.name : 'Unknown';
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Video Upload</h1>

      {/* Sport Selector */}
      <div className="mb-6">
        <label className="label">Select Sport</label>
        <select
          className="input max-w-md"
          value={selectedSportId || ''}
          onChange={(e) => setSelectedSportId(parseInt(e.target.value))}
        >
          <option value="">Choose a sport...</option>
          {sports.map((sport) => (
            <option key={sport.id} value={sport.id}>
              {sport.name}
            </option>
          ))}
        </select>
      </div>

      {/* Upload Area */}
      <div className="mb-8">
        <div
          {...getRootProps()}
          className={`card border-2 border-dashed cursor-pointer transition-colors ${
            isDragActive
              ? 'border-accent bg-accent bg-opacity-10'
              : 'border-dark-border hover:border-accent'
          } ${uploading || !selectedSportId ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="text-center py-12">
            {uploading ? (
              <>
                <div className="text-2xl mb-2">Uploading...</div>
                <p className="text-gray-400">Please wait while your video is being uploaded.</p>
              </>
            ) : (
              <>
                <div className="text-4xl mb-4">📹</div>
                <div className="text-xl mb-2">
                  {isDragActive ? 'Drop video here...' : 'Drag & drop a video file'}
                </div>
                <p className="text-gray-400">or click to browse</p>
                <p className="text-sm text-gray-500 mt-2">
                  Supported formats: MP4, MOV, AVI, WMV, FLV, MKV (Max: 500MB)
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Video Library */}
      <h2 className="text-2xl font-bold mb-4">Video Library</h2>
      {videos.length === 0 ? (
        <div className="card text-center text-gray-400">
          No videos uploaded yet. Upload your first tryout video to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video) => (
            <div key={video.id} className="card">
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold flex-1 truncate" title={video.originalName}>
                    {video.originalName}
                  </h3>
                  <span className="px-2 py-1 bg-accent bg-opacity-20 text-accent text-xs rounded ml-2 whitespace-nowrap">
                    {getSportName(video.sportId)}
                  </span>
                </div>
                <p className="text-sm text-gray-400">{formatDate(video.uploadedAt)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => navigate(`/tag/${video.id}`)}
                  className="btn-primary flex-1 text-sm"
                >
                  Tag Players
                </button>
                <button
                  onClick={() => handleDelete(video.id)}
                  className="btn-danger text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
