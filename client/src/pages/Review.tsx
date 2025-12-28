import { useState, useEffect, useRef, useMemo } from 'react';
import ReactPlayer from 'react-player';
import { playersApi, videosApi, sportsApi, Player, Tag, Video, Sport } from '../api/client';

interface TagWithVideo extends Tag {
  video?: Video;
}

export default function Review() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [tags, setTags] = useState<TagWithVideo[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedActionFilter, setSelectedActionFilter] = useState<string>('all');
  const [currentTagIndex, setCurrentTagIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const playerRef = useRef<ReactPlayer>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedPlayer) {
      loadPlayerTags(selectedPlayer.id);
    }
  }, [selectedPlayer]);

  const loadData = async () => {
    try {
      const [playersRes, videosRes, sportsRes] = await Promise.all([
        playersApi.getAll(),
        videosApi.getAll(),
        sportsApi.getAll(),
      ]);
      setPlayers(playersRes.data);
      setVideos(videosRes.data);
      setSports(sportsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPlayerTags = async (playerId: number) => {
    try {
      const response = await playersApi.getTags(playerId);
      const tagsWithVideos = response.data.map((tag) => ({
        ...tag,
        video: videos.find((v) => v.id === tag.videoId),
      }));
      setTags(tagsWithVideos.sort((a, b) => a.timestamp - b.timestamp));
      setCurrentTagIndex(0);
      setSelectedActionFilter('all'); // Reset filter when changing players
    } catch (error) {
      console.error('Error loading player tags:', error);
    }
  };

  // Filter tags based on selected action type
  const filteredTags = useMemo(() => {
    if (selectedActionFilter === 'all') {
      return tags;
    }
    return tags.filter((tag) => tag.actionType === selectedActionFilter);
  }, [tags, selectedActionFilter]);

  // Get unique action types from tags
  const uniqueActionTypes = useMemo(() => {
    const types = new Set<string>();
    tags.forEach((tag) => {
      if (tag.actionType) {
        types.add(tag.actionType);
      }
    });
    return Array.from(types).sort();
  }, [tags]);

  const handlePlayerSelect = (player: Player) => {
    setSelectedPlayer(player);
  };

  const handleTagClick = (index: number) => {
    setCurrentTagIndex(index);
    const tag = tags[index];
    playerRef.current?.seekTo(tag.timestamp, 'seconds');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  const currentTag = filteredTags[currentTagIndex];
  const videoUrl = currentTag?.videoId
    ? videosApi.getStreamUrl(currentTag.videoId)
    : null;

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Player Review</h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Player List Sidebar */}
        <div className="lg:col-span-1">
          <div className="card sticky top-8">
            <h3 className="text-xl font-semibold mb-4">Players</h3>
            {players.length === 0 ? (
              <p className="text-gray-400 text-center py-4">No players in roster.</p>
            ) : (
              <div className="space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto">
                {players.map((player) => (
                  <button
                    key={player.id}
                    onClick={() => handlePlayerSelect(player)}
                    className={`w-full text-left p-3 rounded border transition-colors ${
                      selectedPlayer?.id === player.id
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
            )}
          </div>
        </div>

        {/* Video Player and Tags */}
        <div className="lg:col-span-3 space-y-6">
          {!selectedPlayer ? (
            <div className="card text-center py-16">
              <p className="text-gray-400 text-lg">
                Select a player from the sidebar to review their tagged clips
              </p>
            </div>
          ) : tags.length === 0 ? (
            <div className="card text-center py-16">
              <p className="text-gray-400 text-lg">
                No tags found for {selectedPlayer.name}
              </p>
            </div>
          ) : (
            <>
              {/* Action Type Filter */}
              {uniqueActionTypes.length > 0 && (
                <div className="card">
                  <label className="label">Filter by Action Type</label>
                  <select
                    className="input max-w-md"
                    value={selectedActionFilter}
                    onChange={(e) => {
                      setSelectedActionFilter(e.target.value);
                      setCurrentTagIndex(0); // Reset to first clip when filter changes
                    }}
                  >
                    <option value="all">All Actions ({tags.length})</option>
                    {uniqueActionTypes.map((actionType) => {
                      const count = tags.filter((t) => t.actionType === actionType).length;
                      return (
                        <option key={actionType} value={actionType}>
                          {actionType} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {filteredTags.length === 0 ? (
                <div className="card text-center py-16">
                  <p className="text-gray-400 text-lg">
                    No clips found with the selected filter
                  </p>
                </div>
              ) : (
                <>
                  {/* Video Player */}
                  <div className="card">
                    <div className="mb-4">
                      <h2 className="text-2xl font-semibold">
                        {selectedPlayer.name} - Clip {currentTagIndex + 1} of {filteredTags.length}
                      </h2>
                  {currentTag?.video && (
                    <p className="text-gray-400 text-sm mt-1">
                      {currentTag.video.originalName} - {formatTime(currentTag.timestamp)}
                    </p>
                  )}
                </div>
                <div className="aspect-video bg-black rounded-lg overflow-hidden">
                  {videoUrl ? (
                    <ReactPlayer
                      ref={playerRef}
                      url={videoUrl}
                      controls
                      width="100%"
                      height="100%"
                      playing={false}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      Video not found
                    </div>
                  )}
                </div>

                {/* Tag Details */}
                {currentTag && (
                  <div className="mt-4 p-4 bg-dark-bg rounded border border-dark-border">
                    {currentTag.actionType && (
                      <div className="mb-2">
                        <span className="font-semibold">Action: </span>
                        <span className="text-accent">{currentTag.actionType}</span>
                      </div>
                    )}
                    {currentTag.notes && (
                      <div>
                        <span className="font-semibold">Notes: </span>
                        <span className="text-gray-300">{currentTag.notes}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation */}
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => setCurrentTagIndex(Math.max(0, currentTagIndex - 1))}
                    disabled={currentTagIndex === 0}
                    className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous Clip
                  </button>
                  <button
                    onClick={() =>
                      setCurrentTagIndex(Math.min(filteredTags.length - 1, currentTagIndex + 1))
                    }
                    disabled={currentTagIndex === filteredTags.length - 1}
                    className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next Clip
                  </button>
                </div>
              </div>

              {/* All Tags List */}
              <div className="card">
                <h3 className="text-xl font-semibold mb-4">All Clips ({filteredTags.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {filteredTags.map((tag, index) => (
                    <button
                      key={tag.id}
                      onClick={() => handleTagClick(index)}
                      className={`text-left p-3 rounded border transition-colors ${
                        currentTagIndex === index
                          ? 'border-accent bg-accent bg-opacity-20'
                          : 'border-dark-border hover:border-accent'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-accent">{formatTime(tag.timestamp)}</span>
                        {tag.actionType && (
                          <span className="text-sm text-gray-400">- {tag.actionType}</span>
                        )}
                      </div>
                      {tag.video && (
                        <p className="text-sm text-gray-400 truncate">{tag.video.originalName}</p>
                      )}
                      {tag.notes && (
                        <p className="text-sm text-gray-300 mt-1 truncate">{tag.notes}</p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
