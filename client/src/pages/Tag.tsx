import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import ReactPlayer from 'react-player';
import { playersApi, videosApi, tagsApi, sportsApi, Player, Video, Tag, Sport } from '../api/client';

export default function TagPage() {
  const { videoId } = useParams<{ videoId: string }>();
  const [video, setVideo] = useState<Video | null>(null);
  const [sport, setSport] = useState<Sport | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState<number | null>(null);
  const [actionType, setActionType] = useState('');
  const [notes, setNotes] = useState('');
  const playerRef = useRef<ReactPlayer>(null);

  useEffect(() => {
    loadData();
  }, [videoId]);

  const loadData = async () => {
    if (!videoId) return;

    try {
      const [videoRes, playersRes, tagsRes] = await Promise.all([
        videosApi.getById(parseInt(videoId)),
        playersApi.getAll(),
        tagsApi.getByVideoId(parseInt(videoId)),
      ]);
      setVideo(videoRes.data);
      setPlayers(playersRes.data);
      setTags(tagsRes.data);

      // Load sport data for the video
      if (videoRes.data.sportId) {
        const sportRes = await sportsApi.getById(videoRes.data.sportId);
        setSport(sportRes.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProgress = (state: { playedSeconds: number }) => {
    setCurrentTime(state.playedSeconds);
  };

  const handleTagPlayer = async () => {
    if (!selectedPlayer || !videoId) return;

    try {
      await tagsApi.create({
        playerId: selectedPlayer,
        videoId: parseInt(videoId),
        timestamp: Math.floor(currentTime),
        actionType: actionType || null,
        notes: notes || null,
      });
      setActionType('');
      setNotes('');
      loadData();
    } catch (error) {
      console.error('Error creating tag:', error);
    }
  };

  const handleDeleteTag = async (tagId: number) => {
    try {
      await tagsApi.delete(tagId);
      loadData();
    } catch (error) {
      console.error('Error deleting tag:', error);
    }
  };

  const seekToTag = (timestamp: number) => {
    playerRef.current?.seekTo(timestamp, 'seconds');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPlayerName = (playerId: number) => {
    const player = players.find((p) => p.id === playerId);
    return player ? `${player.name} (#${player.jerseyNumber})` : 'Unknown';
  };

  if (loading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  if (!video) {
    return <div className="p-8 text-center">Video not found</div>;
  }

  const videoUrl = videosApi.getStreamUrl(parseInt(videoId!));

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">{video.originalName}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              <ReactPlayer
                ref={playerRef}
                url={videoUrl}
                controls
                width="100%"
                height="100%"
                onProgress={handleProgress}
                progressInterval={100}
              />
            </div>
            <div className="mt-4 text-center text-gray-400">
              Current Time: {formatTime(currentTime)}
            </div>
          </div>

          {/* Tags List */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Tags ({tags.length})</h3>
            {tags.length === 0 ? (
              <p className="text-gray-400 text-center py-4">
                No tags yet. Select a player and click "Tag at Current Time" to add tags.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {tags
                  .sort((a, b) => a.timestamp - b.timestamp)
                  .map((tag) => (
                    <div
                      key={tag.id}
                      className="flex items-center justify-between p-3 bg-dark-bg rounded border border-dark-border hover:border-accent transition-colors"
                    >
                      <div
                        className="flex-1 cursor-pointer"
                        onClick={() => seekToTag(tag.timestamp)}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-accent">{formatTime(tag.timestamp)}</span>
                          <span className="font-medium">{getPlayerName(tag.playerId)}</span>
                          {tag.actionType && (
                            <span className="text-sm text-gray-400">- {tag.actionType}</span>
                          )}
                        </div>
                        {tag.notes && <p className="text-sm text-gray-400 mt-1">{tag.notes}</p>}
                      </div>
                      <button
                        onClick={() => handleDeleteTag(tag.id)}
                        className="text-red-500 hover:text-red-400 ml-2"
                      >
                        ×
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Player Selection Sidebar */}
        <div className="lg:col-span-1">
          <div className="card sticky top-8">
            <h3 className="text-xl font-semibold mb-4">Tag Player</h3>

            {players.length === 0 ? (
              <p className="text-gray-400 text-center py-4">
                No players in roster. Add players first.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label">Select Player</label>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {players.map((player) => (
                      <button
                        key={player.id}
                        onClick={() => setSelectedPlayer(player.id)}
                        className={`w-full text-left p-3 rounded border transition-colors ${
                          selectedPlayer === player.id
                            ? 'border-accent bg-accent bg-opacity-20'
                            : 'border-dark-border hover:border-accent'
                        }`}
                      >
                        <div className="font-medium">{player.name}</div>
                        <div className="text-sm text-gray-400">
                          #{player.jerseyNumber} - {player.position}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">Action Type (Optional)</label>
                  {sport && sport.actionTypes.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {sport.actionTypes.map((action) => (
                        <button
                          key={action}
                          onClick={() => setActionType(action)}
                          className={`py-2 px-3 rounded text-sm font-medium transition-colors ${
                            actionType === action
                              ? 'bg-accent text-white'
                              : 'bg-dark-bg border border-dark-border hover:border-accent text-gray-300'
                          }`}
                        >
                          {action}
                        </button>
                      ))}
                      {actionType && (
                        <button
                          onClick={() => setActionType('')}
                          className="col-span-2 py-2 px-3 rounded text-sm font-medium bg-dark-bg border border-dark-border hover:border-red-500 text-gray-400"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., tackle, pass, shot"
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value)}
                    />
                  )}
                </div>

                <div>
                  <label className="label">Notes (Optional)</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Add notes or comments..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <button
                  onClick={handleTagPlayer}
                  disabled={!selectedPlayer}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Tag at {formatTime(currentTime)}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
